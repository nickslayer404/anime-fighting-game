(function(global){
  "use strict";
  const RANDOM='@random';
  class ArenaSelection{
    constructor(root,registry,{onConfirm,onCancel,preferences,onEffects,onSound=()=>{},rng=Math.random}){
      this.root=root;this.registry=registry;this.onConfirm=onConfirm;this.onCancel=onCancel;this.preferences=preferences;this.rng=rng;this.sound=onSound;this.$=id=>document.getElementById(id);this.tiles=new Map();this.generation=0;this.choice=registry.ids[0];this.preview=this.choice;this.pending=false;
      for(const id of [...registry.ids,RANDOM]){
        const btn=document.createElement('button');btn.type='button';btn.className='arena-tile';btn.dataset.arena=id;
        const config=registry.get(id);
        if(config){const img=document.createElement('img');img.src=config.thumbnail;img.alt='';img.loading='lazy';btn.append(img);}else{const mark=document.createElement('strong');mark.textContent='?';btn.append(mark);}
        const name=document.createElement('span');name.textContent=config?.name||'Random Arena';btn.append(name);btn.setAttribute('aria-label',name.textContent);btn.addEventListener('click',()=>this.choose(id));this.$('arena-roster').append(btn);this.tiles.set(id,btn);
      }
      this.$('arena-confirm').addEventListener('click',()=>this.confirm());this.$('arena-cancel').addEventListener('click',()=>this.cancel());
      this.$('arena-effects').addEventListener('change',e=>{onEffects(e.target.checked);this.sound('confirm');});
    }
    open(id){this.generation++;this.pending=false;this.choice=this.registry.get(id)?id:this.registry.ids[0];this.preview=this.choice;this.root.hidden=false;this.sync();this.$('arena-confirm').focus({preventScroll:true});}
    choose(id){if(this.pending||!this.tiles.has(id))return false;if(id!==this.choice)this.sound('navigation');this.choice=id;if(id!==RANDOM)this.preview=id;this.sync();return true;}
    sync(){const c=this.registry.get(this.preview);this.root.classList.toggle('reduce-motion',this.preferences().reducedMotion);this.$('arena-effects').checked=this.preferences().environment;this.$('arena-name').textContent=this.choice===RANDOM?'Random Arena':c.name;this.$('arena-description').textContent=this.choice===RANDOM?'Η αρένα θα επιλεγεί τυχαία μετά την επιβεβαίωση.':c.description;if(this.previewShown!==c.id){this.$('arena-preview').src=c.background;this.$('arena-preview').style.aspectRatio=c.dimensions.join(' / ');this.previewShown=c.id;}this.$('arena-preview').alt=c.name;this.$('arena-confirm').disabled=this.pending;this.$('arena-status').textContent=this.pending?'Φόρτωση αρένας…':'';for(const [id,b] of this.tiles){b.disabled=this.pending;b.classList.toggle('picked',id===this.choice);b.setAttribute('aria-pressed',String(id===this.choice));}}
    async confirm(){if(this.pending||this.root.hidden)return false;const token=++this.generation,id=this.choice===RANDOM?this.registry.random(this.rng):this.choice;this.pending=true;this.sound('confirm');this.sync();
      try{const asset=await this.registry.load(id);if(token!==this.generation)return false;this.pending=false;this.root.hidden=true;this.onConfirm(asset);return true;}
      catch(error){if(token===this.generation){this.pending=false;this.sync();this.$('arena-status').textContent=error.message;}return false;}
    }
    cancel(){if(this.root.hidden)return;this.sound('back');this.generation++;this.pending=false;this.root.hidden=true;this.onCancel();}
    key(e){if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select'))return;const key=e.key.toLowerCase(),opts=[...this.registry.ids,RANDOM];if(['arrowleft','arrowup','a','arrowright','arrowdown','d','enter','escape'].includes(key)){e.preventDefault();if(e.repeat)return;if(key==='escape')this.cancel();else if(key==='enter')this.confirm();else this.choose(opts[(opts.indexOf(this.choice)+(['arrowleft','arrowup','a'].includes(key)?-1:1)+opts.length)%opts.length]);}}
    snapshot(){return {choice:this.choice,preview:this.preview,pending:this.pending};}
  }
  global.ArenaSelection=ArenaSelection;
})(window);
