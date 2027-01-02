(function(global){
  "use strict";
  const ids=['play','versus','training','settings','credits'];
  class MainMenu {
    constructor({onMode,onLab,onAudio,preferences,onPreference,onSound=()=>{}}){
      this.$=id=>document.getElementById(id);this.root=this.$('main-menu');this.active=false;this.panel=null;this.index=0;this.preferences=preferences;this.onPreference=onPreference;this.sound=onSound;
      this.buttons=ids.map(id=>this.$('menu-'+id));
      const modes={play:'cpu',training:'training'};
      // Older standalone pages share this script without the Versus navigation.
      this.versus=this.$('menu-versus-panel');
      if(!this.versus)modes.versus='local';
      this.subButtons=this.versus?['local','online','versus-back'].map(id=>this.$('menu-'+id)):[];
      this.subButtons.forEach((button,i)=>{
        button.addEventListener('focus',()=>this.selectSub(i));
        button.addEventListener('pointerenter',e=>{
          if(e.pointerType==='mouse'&&this.panel==='versus'&&this.subIndex!==i){
            this.sound('navigation');button.focus({preventScroll:true});
          }
        });
        button.addEventListener('click',()=>{
          this.sound(i===2?'back':'confirm');
          if(i===2)return this.openPanel(null);
          if(i===0)return onMode('local');
          global.location.assign('https://nickslayer404.github.io/grand-awakening-online-alpha/');
        });
      });
      this.buttons.forEach((b,i)=>{b.disabled=false;b.addEventListener('focus',()=>this.highlight(i));b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&this.active&&!this.panel&&i!==this.index){this.highlight(i,true);b.focus({preventScroll:true});}});b.addEventListener('click',()=>{this.highlight(i);this.sound('confirm');const id=ids[i];if(modes[id])onMode(modes[id]);else this.openPanel(id);});});
      this.$('menu-loading').hidden=true;
      for(const id of ['settings','credits'])this.$('menu-'+id+'-back').addEventListener('click',()=>{this.sound('back');this.openPanel(null);});
      for(const summary of this.$('menu-settings-panel').querySelectorAll?.('summary')||[])summary.addEventListener('click',()=>this.sound('confirm'));
      this.$('menu-audio').addEventListener('click',onAudio);
      this.$('menu-lab').addEventListener('click',()=>{this.sound('confirm');onLab('testing');});
      this.$('menu-movement').addEventListener('click',()=>{this.sound('confirm');onLab('movement');});
      this.fields={camera:'cameraZoom',shake:'shakeStrength',cinematic:'cinematic',motion:'reducedMotion',flash:'reducedFlash'};
      for(const [id,name] of Object.entries(this.fields)){const range=id==='camera'||id==='shake';this.$('menu-'+id).addEventListener(range?'input':'change',e=>{this.onPreference(name,range?Number(e.target.value):e.target.checked);this.sync();if(!range)this.sound('confirm');});if(range)this.$('menu-'+id).addEventListener('change',()=>this.sound('confirm'));}
    }
    highlight(i,notify=false){if(notify&&i!==this.index)this.sound('navigation');this.index=i;this.buttons.forEach((button,j)=>button.classList.toggle('menu-selected',j===i));}
    show(){this.active=true;this.root.hidden=false;document.body?.classList.toggle('menu-landing',true);this.openPanel(null);this.sync();}
    hide(){this.active=false;this.root.hidden=true;document.body?.classList.toggle('menu-landing',false);}
    selectSub(i){
      this.subIndex=i;
      this.subButtons.forEach((button,j)=>button.classList.toggle('menu-selected',j===i));
    }
    openPanel(panel){
      this.panel=panel;
      this.$('menu-options').hidden=!!panel;
      if(this.versus)this.versus.hidden=panel!=='versus';
      for(const id of ['settings','credits'])this.$('menu-'+id+'-panel').hidden=panel!==id;
      if(panel==='versus'){
        this.selectSub(0);this.subButtons[0].focus({preventScroll:true});
      }else if(panel){
        this.sync();this.$(panel==='settings'?'menu-audio':'menu-credits-back').focus();
      }else{
        this.highlight(this.index);this.buttons[this.index].focus({preventScroll:true});
      }
    }
    sync(){const p=this.preferences();this.root.classList.toggle('motion-off',p.reducedMotion);this.root.classList.toggle('flash-off',p.reducedFlash);for(const [id,name] of Object.entries(this.fields)){const el=this.$('menu-'+id);if(id==='camera'||id==='shake'){el.value=String(p[name]);this.$('menu-'+id+'-value').textContent=Math.round(p[name]*100)+'%';}else el.checked=!!p[name];}}
    key(e){
      if(!this.active||e.ctrlKey||e.altKey||e.metaKey)return false;
      const key=e.key.toLowerCase();
      if(key==='escape'&&this.panel){
        e.preventDefault();
        if(!e.repeat){this.sound('back');this.openPanel(null);}
        return true;
      }
      const sub=this.panel==='versus';
      if(this.panel&&!sub)return false;
      const buttons=sub?this.subButtons:this.buttons,index=sub?this.subIndex:this.index;
      if(key==='arrowup'||key==='arrowdown'){
        e.preventDefault();
        if(e.repeat)return true;
        const next=(index+(key==='arrowup'?-1:1)+buttons.length)%buttons.length;
        if(sub){this.sound('navigation');this.selectSub(next);}
        else this.highlight(next,true);
        buttons[next].focus({preventScroll:true});return true;
      }
      if(key==='enter'&&!e.target.matches('button')&&!e.repeat){
        e.preventDefault();buttons[index].click();return true;
      }
      return false;
    }
  }
  global.MainMenu=MainMenu;
})(window);
