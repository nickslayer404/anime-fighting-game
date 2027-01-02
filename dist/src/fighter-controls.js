(() => {
  const options = [
    ['manual','Player','M8 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M4 21q0 -7 8 -7t8 7'],
    ['idle','Idle','M7 5h3v14H7zM14 5h3v14h-3z'],
    ['movement','Movement','M3 12h18m-5 -5 5 5 -5 5M8 7l-5 5 5 5'],
    ['block','Block','M12 2l8 3v6q0 7 -8 11Q4 18 4 11V5z']
  ];
  window.FighterControls = class {
    constructor(view){
      this.view=view;
      const {$,session:s}=view;
      this.firstLevel='normal';
      this.watch=$('select-spectate');
      this.watch.onclick=()=>{
        if(s.phase!=='selection')return;
        s.cancel(0);s.cancel(1);
        s.setMode(s.mode==='training'?'spectate':'training');
        view.sound('navigation');view.sync();
      };
      this.levels=[$('select-difficulty-1'),$('select-difficulty')];
      this.levels.forEach((select,i)=>{
        select.onchange=()=>{
          if(i===0)this.firstLevel=select.value;
          else s.setDifficulty(select.value);
          view.sound('confirm');view.sync();select.blur();
        };
      });
      const d=this.dropdown=$('behavior');
      this.trigger=d.querySelector('summary');
      this.items=options.map(([id,label,path])=>{
        const button=document.createElement('button');
        button.type='button';button.dataset.value=id;
        button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+label;
        button.onclick=()=>{
          if(s.setDummy(id)){view.sound('confirm');view.sync();}
          d.open=false;this.trigger.focus({preventScroll:true});
        };
        d.querySelector('div').append(button);
        return button;
      });
      document.addEventListener('pointerdown',e=>{if(!d.contains(e.target))d.open=false;});
      d.addEventListener('focusout',e=>{if(e.relatedTarget&&!d.contains(e.relatedTarget))d.open=false;});
    }
    reset(){
      this.dropdown.open=false;
      this.view.$('select-ready').hidden=true;
      const s=this.view.session;
      if(s.mode==='training'&&!options.some(([id])=>id===s.dummy))s.setDummy('idle');
    }
    handleKey(e){
      if(!this.dropdown.open)return false;
      if(e.key==='Escape'){
        e.preventDefault();this.dropdown.open=false;this.trigger.focus();
      }else if(['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        const i=this.items.indexOf(document.activeElement);
        this.items[i<0?(e.key==='ArrowDown'?0:3):(i+(e.key==='ArrowDown'?1:3))%4].focus();
      }else if(!['Tab','Enter',' '].includes(e.key)){
        this.dropdown.open=false;return false;
      }
      return true;
    }
    sync(vs){
      const {$,session:s}=this.view;
      const training=s.mode==='training',watching=s.mode==='spectate';
      this.watch.hidden=vs||!(training||watching);
      this.watch.querySelector('span').textContent=watching?'Back to Training':'CPU vs CPU';
      this.levels.forEach((field,i)=>{
        field.parentElement.hidden=vs||!(watching||(s.mode==='cpu'&&i===1));
        field.value=i?s.difficulty:this.firstLevel;
        field.disabled=s.players[i].confirmed;
        $('select-controller-'+(i+1)).textContent=watching?'CPU '+(i+1):
          i===1&&training?'DUMMY':i===1&&s.mode==='cpu'?'CPU':'PLAYER '+(i+1);
      });
      this.dropdown.hidden=vs||!training;
      if(vs||s.players[1].confirmed)this.dropdown.open=false;
      this.trigger.inert=s.players[1].confirmed;
      this.items.forEach(b=>{
        const current=b.dataset.value===s.dummy;
        b.setAttribute('aria-pressed',String(current));
        if(current)this.trigger.querySelector('span').innerHTML=b.innerHTML;
      });
    }
  };
})();
