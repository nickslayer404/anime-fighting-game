// Coordinates are in the 1672 x 941 landscape plate.
(() => {
  const root = document.querySelector('#main-menu');
  const scene = root.querySelector('.voyage');
  const canvas = scene.querySelector('canvas'), ctx = canvas.getContext('2d');
  const ship = scene.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const falls = [[1544,492,9,227],[1569,485,11,220],[1051,472,19,121],
    [992,474,8,117],[1090,351,13,87],[1439,180,11,98],[1359,349,9,57]];
  let dx=0,dy=0,x=0,y=0,frame,last=0,time=0;
  root.addEventListener('pointermove', e=>{
    dx=12*(.5-e.clientX/innerWidth);
    dy=8*(.5-e.clientY/innerHeight);
  });
  root.addEventListener('pointerleave',()=>{dx=dy=0});
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last<32)return;
    time+=Math.min(now-last,65)/1000;
    last=now;
    const t=time;
    x+=(dx-x)*.09;
    y+=(dy-y)*.09;
    scene.style.transform='translate('+x+'px,'+y+'px)';
    ctx.clearRect(0,0,1672,941);
    ctx.fillStyle='#fff';
    // Thin wind streaks over the clear western sky.
    for(let i=0;i<5;i++){
      const u=(i*173+t*5)%770-140;
      const v=58+i*69;
      ctx.globalAlpha=.24*Math.min(1,(630-u)/115);
      for(let j=0;j<14;j++){
        ctx.fillRect(u+j*8,v-Math.floor(j/3)*2,18,2+Math.floor(4+4*Math.sin(j*1.12+i)));
      }
    }
    for(const [a,b,w,h] of falls){
      for(let i=0;i<w*2;i++){
        const d=(i*41+t*(135+i%6*18))%h;
        ctx.globalAlpha=.55*Math.sin(Math.PI*d/h);
        ctx.fillRect(a+i*7.31%w,b+d,2,Math.min(14,h-d));
      }
      for(let i=0;i<24;i++){
        const p=(i*.373+t*1.6)%1;
        ctx.globalAlpha=.8*(1-p);
        ctx.fillRect(a+w/2+(i%2?1:-1)*p*30,b+h-42*p*(1-p),3,3);
      }
    }
    // Sun glints confined to open water.
    if(!root.classList.contains('flash-off')){
      for(let i=0;i<150;i++){
        const u=295+i*123.45%760+12*Math.sin(i+t);
        const v=687+i*47%106;
        ctx.globalAlpha=.8*Math.max(0,Math.sin(t*2.7+i*19))**6;
        ctx.fillRect(u,v,4+i%12,2);
        if(i%8===0)ctx.fillRect(u+3,v-4,2,10);
      }
    }
    const phase=t*.093-.5;
    const sx=865+173*Math.sin(phase)+x*1.7, sy=769+18*Math.cos(phase)+3*Math.sin(t*2.3);
    const turn=Math.cos(phase),dir=turn>0?1:-1;
    ship.style.opacity=Math.min(1,Math.abs(turn)*7);
    ship.style.left=sx/16.72+'%';
    ship.style.top=sy/9.41+'%';
    ship.style.transform='translate(-50%,-95%) scaleX('+dir+') rotate('+1.6*Math.sin(t*2)+'deg)';
    for(let i=0;i<90;i++){
      const p=(i*.317+t*.58)%1;
      ctx.globalAlpha=.85*(1-p)*Math.min(1,Math.abs(turn)*7);
      ctx.fillRect(sx+dir*(51-p*195),sy+(i%2?1:-1)*p*(i%20)+Math.sin(i+t*4)*2,9,2);
    }
  }
  function sync(){
    cancelAnimationFrame(frame);
    const stop=reduced.matches||root.matches('[hidden],.motion-off,.effects-off')||document.hidden;
    if(stop){
      scene.style.transform='';
      ship.removeAttribute('style');
      ctx.clearRect(0,0,1672,941);
    }else frame=requestAnimationFrame(draw);
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class','hidden']});
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
})();