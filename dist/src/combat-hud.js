(function(global){
  "use strict";
  const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
  const palette={luffy:'#ff6856',enel:'#62cbff','nick-slayer':'#63ef81',mitsos:'#ff7543'};
  const names={enel:'Amaru'};
  const stats=()=>({dealt:0,received:0,highest:0,punches:0,kicks:0,specials:0,ultimates:0});
  const fresh=()=>({hp:null,trail:1,hold:0,impact:0,full:false,comboCount:0,comboDamage:0,comboHold:0,comboPulse:0,announcement:null,portraitKey:'',stats:stats()});
  const formatTime=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
  // Presentation clocks are independent of combat clocks and never write fighter state.
  class CombatHUD{
    constructor(doc,sound=()=>{}){this.doc=doc;this.sound=sound;this.reset();}
    el(id){return this.doc.getElementById(id);}
    setText(id,value){const e=this.el(id);if(e.textContent!==String(value))e.textContent=String(value);}
    setAttr(id,k,v){const e=this.el(id);if(e.getAttribute?.(k)!==String(v))e.setAttribute(k,String(v));}
    reset(){this.players=[fresh(),fresh()];this.arena=null;this.round=null;this.readySounds=0;this.lastReport=null;}
    ensure(arena){if(this.arena!==arena||this.round!==arena.round){this.reset();this.arena=arena;this.round=arena.round;}}
    ready(i){const p=this.players[i];if(!p.full){p.full=true;this.readySounds++;this.sound({kind:'awakeningReady',player:i});}}
    event(e,arena){
      this.ensure(arena);
      if(e.kind==='ko'){for(const p of this.players){p.announcement=null;p.comboHold=0;}return;}
      if(e.kind==='ability'&&e.slot==='ultimate'){
        const p=this.players[e.player];p.full=false;p.stats.ultimates++;
        p.announcement={name:names[arena.fighters[e.player].body.character.id]||e.name,age:0};
        return;
      }
      if(e.kind!=='hit'&&e.kind!=='block')return;
      const a=this.players[e.attacker],d=this.players[e.defender],damage=Math.max(0,e.actualDamage??e.damage);
      a.stats.dealt+=damage;d.stats.received+=damage;
      if(e.kind==='hit'){
        const k=e.attackKey;if(k==='light'||k==='airLight')a.stats.punches++;
        else if(k==='heavy'||k==='airHeavy')a.stats.kicks++;
        else if(k==='special')a.stats.specials++;
        a.stats.highest=Math.max(a.stats.highest,e.combo||1);
        a.comboDamage=e.combo>1?a.comboDamage+damage:damage;a.comboCount=e.combo||1;a.comboHold=Math.max(.25,(arena.fighters[e.attacker].combo.expires??arena.time)-arena.time+.25);a.comboPulse=.23;
      }else{a.comboHold=Math.min(a.comboHold,.22);}
      if(damage>0){d.hold=.24;d.impact=.12;}
      if(e.gaugeReady&&arena.matchState==='FIGHTING')this.ready(e.attacker);
    }
    portrait(i,character,active){
      const p=this.players[i],form=active?character.abilities?.ultimate?.form:null;
      const key=character.id+':'+(active?'active':'normal');if(p.portraitKey===key)return;p.portraitKey=key;
      const cv=this.el('portrait-'+(i+1));if(!cv.getContext)return;
      const ctx=cv.getContext('2d'),a=new global.Animator(character);
      const hasForm=form&&a.has('idle',form);
      a.play('idle',{form:hasForm?form:null,restart:true});const f=a.frame;if(!f)return;
      // Use approved idle sprite pixels, not a generated likeness. Crop top body
      // around the normalized pivot, with per-character framing for authored art.
      const [x,y,w,h]=f.alphaBounds||[0,0,f.bitmap.width,f.bitmap.height];
      const size=Math.max(1,Math.min(w,h*.55)),center=Math.max(x+size/2,Math.min(x+w-size/2,f.pivot[0]));
      const scale=cv.width/size,top=y+h*.02;
      ctx.clearRect(0,0,cv.width,cv.height);ctx.imageSmoothingEnabled=false;
      a.draw(ctx,((i===0?1:-1)*(f.pivot[0]-center))*scale+cv.width/2,(f.pivot[1]-top)*scale,i===0?1:-1,scale/(a.scaleMultiplier||1));
      cv.setAttribute('aria-label',character.name+(active?' · '+character.abilities.ultimate.name:'')+' portrait');
      cv.setAttribute('data-form',active?(hasForm?form:'original-awakened'):'normal');
    }
    update(arena,dt,{paused=false,reducedMotion=false,reducedFlash=false}={}){
      this.ensure(arena);dt=paused?0:Math.min(.1,Math.max(0,dt));
      const fighting=arena.matchState==='FIGHTING',ended=arena.matchState==='KO'||arena.matchState==='RESULTS';
      for(const [i,f] of arena.fighters.entries()){
        const n=i+1,p=this.players[i],character=f.body.character,a=f.ability?.snapshot(arena.time),ratio=clamp(f.hp/f.config.maxHealth);
        if(p.hp===null){p.hp=f.hp;p.trail=ratio;}
        if(f.hp<p.hp){p.trail=Math.max(p.trail,p.hp/f.config.maxHealth);p.hold=.24;p.impact=.12;}
        if(f.hp>p.hp){p.trail=ratio;p.hold=0;p.impact=0;}
        p.hp=f.hp;p.hold=Math.max(0,p.hold-dt);p.impact=Math.max(0,p.impact-dt);
        if(!p.hold)p.trail=Math.max(ratio,p.trail-dt*.72);
        if(reducedMotion)p.trail=ratio;
        const hp=this.el('hp-'+n);hp.classList.toggle('low',ratio>0&&ratio<.2);hp.classList.toggle('impact',p.impact>0&&!reducedFlash&&!reducedMotion);
        if(p.ratio!==ratio){this.el('hp-fill-'+n).style.width=ratio*100+'%';p.ratio=ratio;}
        if(p.shownTrail!==p.trail){this.el('hp-trail-'+n).style.width=p.trail*100+'%';p.shownTrail=p.trail;}
        this.setAttr('hp-'+n,'aria-valuenow',f.hp);this.setAttr('hp-'+n,'aria-valuemax',f.config.maxHealth);
        this.setText('hp-text-'+n,f.hp+' / '+f.config.maxHealth);
        const active=!!a?.transform,casting=!!a?.cast,energy=clamp((a?.energy||0)/(a?.maxEnergy||100)),charged=energy>=1&&!active&&!casting;
        if(!charged)p.full=false;else if(fighting)this.ready(i);
        const visual=active?clamp(a.transform.remaining/a.transform.duration):energy;
        const gauge=this.el('energy-'+n);gauge.classList.toggle('charged',charged&&fighting);gauge.classList.toggle('awakened',active);
        if(p.colorId!==character.id){
          p.colorId=character.id;
          this.el('portrait-'+n).style.setProperty?.('--awaken-color',palette[character.id]||'#ffcc77');
          gauge.style.setProperty?.('--awaken-color',palette[character.id]||'#ffcc77');
        }
        if(p.visual!==visual){
          for(let j=0;j<10;j++){
            const fraction=clamp(visual*10-j);
            if(p.visual===undefined||fraction!==clamp(p.visual*10-j))
              this.el('energy-segment-'+n+'-'+j).style.backgroundSize=fraction*100+'% 100%';
          }
          this.el('energy-fill-'+n).style.width=visual*100+'%';
          p.visual=visual;
        }
        this.setAttr('energy-'+n,'aria-valuenow',active?Math.ceil(visual*100):Math.floor(energy*100+1e-8));this.setAttr('energy-'+n,'aria-valuetext',active?Math.ceil(a.transform.remaining*10)/10+' seconds remaining':Math.floor(energy*100+1e-8)+'%');
        this.setText('energy-text-'+n,active?'AWAKENING '+(Math.ceil(a.transform.remaining*10)/10).toFixed(1)+'s':'ULTIMATE '+Math.floor(energy*100+1e-8)+'%');
        const ready=this.el('ready-ultimate-'+n);ready.classList.toggle('awakening-ready',charged&&fighting);
        if(charged&&fighting)this.setText('ready-ultimate-'+n,'AWAKENING READY!');
        else if(active)this.setText('ready-ultimate-'+n,'AWAKENED');
        this.portrait(i,character,active);
        const portrait=this.el('portrait-'+n);portrait.classList?.toggle('awakened',active);
        p.comboHold=Math.max(0,p.comboHold-dt);p.comboPulse=Math.max(0,p.comboPulse-dt);
        const combo=this.el('combo-'+n);const hideCombo=ended||p.comboCount<2||p.comboHold<=0;if(combo.hidden!==hideCombo)combo.hidden=hideCombo;
        if(!combo.hidden){this.setText('combo-count-'+n,p.comboCount+' HIT');this.setText('combo-damage-'+n,p.comboDamage+' DMG');combo.style.opacity=String(Math.min(1,p.comboHold/.25));combo.style.transform=reducedMotion?'none':'scale('+(1+.14*p.comboPulse/.23)+')';}
        if(p.announcement){p.announcement.age+=dt;if(p.announcement.age>=1.05||ended)p.announcement=null;}
        const call=this.el('awakening-call-'+n);if(call.hidden!==!p.announcement)call.hidden=!p.announcement;
        if(p.announcement){const t=p.announcement.age;this.setText('awakening-name-'+n,p.announcement.name);call.style.setProperty?.('--awaken-color',palette[character.id]||'#ffcc77');call.style.opacity=String(reducedMotion?1:Math.min(1,t/.12,(1.05-t)/.18));call.style.transform=reducedMotion?'none':'translateY('+Math.round(-10*Math.max(0,1-t/.15))+'px) scale('+(1+.12*Math.max(0,1-t/.2))+')';}
      }
      const calls=this.el('awakening-announcements');const hideCalls=!this.players.some(p=>p.announcement);if(calls.hidden!==hideCalls)calls.hidden=hideCalls;
      calls.classList.toggle('simultaneous',this.players.every(p=>p.announcement));
      const label=this.el('match-announcement');
      const progress=arena.matchState==='COUNTDOWN'?Math.max(0,arena.stateTime-(3-arena.countdown)):arena.stateTime;
      if(!label.hidden)label.style.animationDelay='-'+progress+'s';
      if(arena.matchState==='RESULTS'&&this.lastReport!==arena.round){this.lastReport=arena.round;
        for(const [i,f] of arena.fighters.entries()){const n=i+1;this.setText('report-player-'+n,'P'+n+' · '+(f.body.character.selection?.shortName||f.body.character.name));for(const [k,v] of Object.entries(this.players[i].stats))this.setText('report-'+k+'-'+n,v);}
        this.setText('report-duration',formatTime(arena.time));
      }
    }
    snapshot(){return {readySounds:this.readySounds,players:this.players.map(({stats,trail,comboCount,comboDamage,portraitKey,announcement})=>({stats:{...stats},trail,comboCount,comboDamage,portraitKey,announcement:announcement?{...announcement}:null}))};}
  }
  global.CombatHUD=CombatHUD;
})(window);
