/* Presentation only. Move demos use isolated fighters and never step the live match. */
(() => {
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text)a.textContent=text;return a;};
  function button(label,fn,cls){
    const b=el('button',label,cls);b.type='button';b.onclick=fn;return b;
  }
  function commands(f,i){
    const [p,k,b,e,r,t,j,s,d]=i?'JKLOUI↑↓→':'FGHERTWSD';
    const a=f.abilities,u=a.ultimate,m=u.modifiers;
    const bonus=(key,title,inverse=false)=>Math.round((m[key]-1)*(inverse?-100:100))+'% '+title;
    const buffs=['+'+bonus('damage','damage'),'+'+bonus('speed','speed'),'+'+bonus('attackRate','attack speed'),bonus('defense','less damage taken',true)].join(' · ');
    const rows=[
      ['Punch',p,'light','Quick close-range strike.','Basic attacks'],
      ['Kick',k,'heavy','A stronger strike with more reach.'],
      ['Power Strike',e,'powerStrike','A heavy overhead blow. Use it against a crouching guard.'],
      ['Uppercut',s+' + '+p,'uppercut','Launch your opponent into the air.'],
      ['Sweep',s+' + '+k,'sweep','Hit low to beat a standing guard.'],
      [a.special.name,r,'special',a.special.projectile?'Throw a projectile to hit from a distance.':a.special.targeting?'Call down lightning at the target position.':'Strike from a distance with a stretching punch.','Special & ultimate'],
      [u.name,t,'ultimate',buffs+'.'],
      ['Punch → Kick',p+' → '+k,'combo','Press Kick as the punch connects.','Combos'],
      ['Block',b,'block','Hold to guard against mid and overhead attacks.','Defense & movement'],
      ['Low Block',s+' + '+b,'guard','Hold both keys to defend against low attacks.'],
      ['Jump',j,'jump','Jump over a low attack.'],
      ['Dash',d+' '+d,'dash','Double-tap either horizontal direction to dash.'],
      ['Air Punch',j+' → '+p,'airLight','Punch while airborne.','Air attacks'],
      ['Air Kick',j+' → '+k,'airHeavy','Kick while airborne.']
    ];
    return rows.map(([name,keys,id,desc,group])=>({name,keys,id,desc,group,damage:window.combatBaseDamage(f.id,id)}));
  }
  class Demo{
    constructor(canvas,chars,move,stage,prefs){
      this.ctx=canvas.getContext('2d');this.move=move;this.prefs=prefs;
      this.arena=new CombatArena(chars,{presentation:false,spawnPositions:[410,move==='special'||move==='dash'?735:521]});
      this.view=new CombatView(this.ctx,720,375);
      const picture=stage?.image;
      this.view.stage={reset(){},draw:(c,physics)=>{
        c.fillStyle='#10213a';c.fillRect(0,0,720,375);
        if(picture?.naturalWidth){
          const h=picture.naturalHeight,w=picture.naturalWidth;
          c.drawImage(picture,(w-h*1.92)/2,0,h*1.92,h,0,0,720,375);
          c.fillStyle='#04133160';c.fillRect(0,0,720,375);
        }
        const scale=move==='special'?.91:move.startsWith('air')||move==='jump'?.76:1.04;
        return {scale,offsetX:move==='special'? -190:260-410*scale,offsetY:329-physics.world.ground*scale};
      }};
      this.arena.setTraining(true);this.arena.setUnlimitedEnergy(true);this.restart();
    }
    restart(){
      this.view.reset();this.arena.restart();this.elapsed=0;this.next=false;this.followed=false;
      const key=this.move;
      if(['uppercut','sweep','guard'].includes(key))this.tap('crouch',true);
      if(key.startsWith('air')||key==='jump')this.tap('jump');
      if(key==='dash')this.tap('right');
    }
    tap(key,hold=false){this.arena.input(0,key,true);if(!hold)this.arena.input(0,key,false);}
    draw(dt){
      const a=this.arena,k=this.move;
      if(this.elapsed>(k==='ultimate'?3600:k==='special'?2600:1850))this.restart();
      this.elapsed+=dt;
      if(!this.next&&this.elapsed>120){
        this.next=true;
        const action={light:'punch',heavy:'kick',airLight:'punch',airHeavy:'kick',uppercut:'punch',sweep:'kick',special:'heavy',combo:'punch',guard:'block',dash:'right'}[k]||k;
        if(k!=='jump')this.tap(action,action==='block');
      }
      if(k==='combo'&&a.fighters[0].attack?.key==='light'&&a.fighters[0].attack.confirmed&&!this.followed){
        this.tap('kick');this.followed=true;
      }
      
      a.advance(dt);
      this.view.draw(a,null,dt,{...this.prefs,shakeStrength:0,cinematic:false,environment:false});
    }
  }
  window.BattleMenu=class{
    constructor(api){
      this.api=api;
      const dock=this.dock=el('div');dock.id='battle-dock';
      const overlay=this.overlay=el('div');overlay.id='battle-overlay';overlay.hidden=true;
      overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
      this.panel=el('section');overlay.append(this.panel);
      this.dock.append(button(api.online?'☰  MENU':'Ⅱ  PAUSE',()=>this.open('pause')),button('MOVE LIST',()=>this.open('moves')),button('⛶',()=>this.fullscreen()));
      this.dock.lastChild.setAttribute('aria-label','Fullscreen');this.dock.lastChild.title='Fullscreen · F11';
      document.body.append(dock,overlay);
      const wake=()=>this.reveal();
      window.addEventListener('pointermove',wake,{passive:true});
      window.addEventListener('pointerdown',wake,{passive:true});
      window.addEventListener('keydown',e=>this.key(e),true);
      window.addEventListener('keyup',e=>{if(this.page&&!$('audio-dialog').open)e.stopImmediatePropagation();},true);
      if(!api.online){
        for(let i=0;i<2;i++){
          const book=button('MOVE LIST',()=>this.open('moves',i),'fighter-book');
          $('select-panel-'+(i+1)).querySelector('.fighter-profile').append(book);
        }
        const tools=button('← FIGHT VIEW',()=>this.tools(false),'secondary');
        tools.id='fight-view';$('game-workspace').querySelector('.game-nav').prepend(tools);
      }
    }
    sync(active){
      if(!active||!this.active){this.editing=false;document.body.classList.remove('battle-awake');}
      this.active=active;
      document.body.classList.toggle('battle-live',active&&!this.editing);
      document.body.classList.toggle('battle-tools',active&&this.editing);
      if(!active&&!this.selection)this.close(false);
    }
    tools(enabled){
      this.editing=enabled;this.sync(true);this.api.tools(enabled);
      window.scrollTo(0,0);
    }
    reveal(){
      if(!this.active||this.page||this.editing)return;
      document.body.classList.add('battle-awake');
      clearTimeout(this.timer);
      this.timer=setTimeout(()=>document.body.classList.remove('battle-awake'),2000);
    }
    async fullscreen(){
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{this.api.toast('Fullscreen unavailable · Try F11');}
    }
    key(e){
      if(!$('master-volume-panel').hidden||$('audio-dialog').open||$('concept-dialog').open||e.altKey||e.metaKey||e.ctrlKey)return;
      const k=e.key,book=e.code==='KeyM'||k.toLowerCase()==='m';
      if(!this.page){
        if(!this.active||this.editing)return;
        if(k==='F11'){
          if(document.fullscreenEnabled){e.preventDefault();if(!e.repeat)this.fullscreen();}
          return;
        }
        if(k==='Tab'){this.reveal();return;}
        if(k!=='Escape'&&!book)return;
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.repeat)this.open(book?'moves':'pause');
        return;
      }
      e.stopImmediatePropagation();
      if(k==='Escape'||book){
        e.preventDefault();if(e.repeat)return;
        if(book&&this.page!=='moves')this.open('moves');else this.back();
      }else if(this.page==='moves'&&['ArrowLeft','ArrowRight'].includes(k)){
        e.preventDefault();this.who=1-this.who;this.moves();
      }else if(k==='ArrowDown'||k==='ArrowUp'||k==='Tab'){
        const tab=k==='Tab',nodes=[...this.panel.querySelectorAll(tab?'button,input':this.page==='moves'?'.move-row':'button')];
        if(!nodes.length)return;
        e.preventDefault();
        const i=nodes.indexOf(document.activeElement),step=k==='ArrowUp'||e.shiftKey?-1:1;
        const next=nodes[(i+step+nodes.length)%nodes.length];next.focus();
        if(!tab&&this.page==='moves')next.click();
      }
    }
    close(resume=true){
      if(!this.page)return;
      this.overlay.hidden=true;this.page=null;this.demo=null;cancelAnimationFrame(this.raf);
      document.body.classList.remove('battle-open');
      if(resume&&!this.selection)this.api.freeze(false);
      if(resume)(this.selection?this.origin:$('canvas'))?.focus({preventScroll:true});
      this.selection=false;
    }
    back(){
      this.api.sound('back');
      if(this.page==='settings'||(this.page==='moves'&&this.viaPause))this.open('pause');
      else this.close();
    }
    open(page,index){
      if(!this.page){
        this.origin=document.activeElement;this.selection=index!==undefined;
        this.who=index??this.api.side();this.choice=2;
        if(!this.selection)this.api.freeze(true);
        this.overlay.hidden=false;document.body.classList.add('battle-open');
      }
      this.viaPause=this.page==='pause';this.page=page;
      cancelAnimationFrame(this.raf);this.demo=null;this.panel.replaceChildren();
      this.panel.className='battle-'+page;
      this.overlay.setAttribute('aria-label',page==='moves'?'Move List':page);
      if(page==='moves')this.moves();
      else if(page==='pause')this.pause();
      else this.settings();
    }
    pause(){
      const a=this.api,nav=el('nav');
      this.panel.append(el('small',a.online?'ONLINE · MATCH CONTINUES':a.stage()?.config.name||'GRAND AWAKENING'),el('h2',a.online?'MENU':'PAUSED'),nav);
      const item=(text,action,stay=false)=>nav.append(button(text,()=>{
        a.sound('confirm');if(!stay)this.close();action();
      }));
      item('RESUME',()=>{});item('MOVE LIST',()=>this.open('moves'),true);
      if(!a.online){
        item('RESTART',a.restart);item('CHARACTER SELECT',a.characters);item('ARENA SELECT',a.arenas);
        if(a.training())item('TRAINING TOOLS',()=>this.tools(true));
      }
      item('SETTINGS',()=>this.open('settings'),true);
      if(a.online)item('LEAVE ROOM',()=>location.reload());
      item('MAIN MENU',a.home);
      nav.firstChild.focus({preventScroll:true});
    }
    settings(){
      const a=this.api,p=a.prefs();
      this.panel.append(el('h2','SETTINGS'));
      for(const [id,title] of [['cinematic','Cinematic ultimates'],['reducedMotion','Reduced motion'],['reducedFlash','Reduced flash']]){
        const label=el('label',title),check=el('input');check.type='checkbox';check.checked=p[id];
        check.onchange=()=>a.set(id,check.checked);label.append(check);this.panel.append(label);
      }
      const audio=button('AUDIO SETTINGS',a.audio);
      this.panel.append(audio,button('← BACK',()=>this.back()));audio.focus();
    }
    moves(){
      cancelAnimationFrame(this.raf);
      const a=this.api,chars=a.chars(this.selection),i=this.who,c=chars[i],rows=commands(c,a.online?0:i);
      const header=el('header'),tabs=el('div'),grid=el('div',null,'book-grid'),list=el('div',null,'book-list'),article=el('article');
      chars.forEach((f,j)=>tabs.append(button('P'+(j+1)+'　'+(f.selection?.shortName||f.name),()=>{this.who=j;this.moves();},j===i?'chosen':'')));
      header.append(el('h2','MOVE LIST'),tabs,button('← BACK',()=>this.back()));
      const cv=el('canvas'),info=el('div');cv.width=720;cv.height=375;
      article.append(cv,info);grid.append(list,article);this.panel.replaceChildren(header,grid);
      const select=j=>{
        const row=rows[j];this.choice=j;
        for(const [n,b] of [...list.querySelectorAll('button')].entries())b.classList.toggle('chosen',n===j);
        const title=el('h3',row.name);title.append(el('kbd',row.keys));
        const type=row.id==='powerStrike'||row.id.startsWith('air')?'OVERHEAD':row.id==='sweep'?'LOW':row.id==='special'?'SPECIAL':row.damage?'MID':row.id.toUpperCase();
        info.replaceChildren(title,el('p',row.desc),el('small',row.id==='ultimate'?'ENERGY '+c.abilities.ultimate.cost+'%　 ·　 '+c.abilities.ultimate.duration+' s':(row.damage?'BASE DMG　'+row.damage+'　 ·　 ':'')+type));
        this.demo=new Demo(cv,[c,chars[1-i]],row.id,this.selection?null:a.stage(),a.prefs());
      };
      rows.forEach((row,j)=>{
        if(row.group)list.append(el('small',row.group));
        const b=button(row.name,()=>select(j),'move-row');b.append(el('kbd',row.keys));list.append(b);
      });
      select(this.choice);
      if(a.online)article.append(el('small','Online · Match continues'));
      const chosen=list.querySelector('.chosen');chosen.focus({preventScroll:true});chosen.scrollIntoView({block:'nearest'});
      let last=performance.now();
      const loop=now=>{if(!this.demo)return;this.demo.draw(Math.max(0,Math.min(50,now-last)));last=now;this.raf=requestAnimationFrame(loop);};
      this.raf=requestAnimationFrame(loop);
    }
  };
})();
