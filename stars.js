/* Constellation web: random points + connecting lines near the mouse and
   along both sides. Click creates a new random line pattern / burst.
   Respects prefers-reduced-motion. */
(function(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const canvas=document.createElement('canvas');canvas.id='stars';canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1';
 document.body.appendChild(canvas);
 const ctx=canvas.getContext('2d');
 const COLORS=['56,189,248','129,140,248','245,197,66','45,212,191','255,255,255'];
 const LINK=150, MOUSE_LINK=190;
 let W=0,H=0,points=[],bursts=[];
 const mouse={x:-9999,y:-9999,active:false};
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const pick=()=>COLORS[Math.random()*COLORS.length|0];

 function makePoint(x,y,side){
  return {x:x,y:y,ox:x,oy:y,vx:rnd(-.28,.28),vy:rnd(-.28,.28),
          r:rnd(1,2.6),c:pick(),side:side||0,tw:rnd(0,Math.PI*2)};
 }
 function seed(){
  points=[];
  /* ambient web points concentrated along the left and right sides */
  const sideCount=Math.max(26,Math.round(H/26));
  for(let i=0;i<sideCount;i++){
   points.push(makePoint(rnd(4,150),rnd(0,H),-1));
   points.push(makePoint(W-rnd(4,150),rnd(0,H),1));
  }
  /* sparse points across the middle so the web can bridge the page */
  const mid=Math.max(18,Math.round(W*H/52000));
  for(let i=0;i<mid;i++)points.push(makePoint(rnd(0,W),rnd(0,H),0));
 }
 function resize(){W=canvas.width=innerWidth;H=canvas.height=innerHeight;seed();}
 resize();addEventListener('resize',resize);

 addEventListener('mousemove',e=>{
  mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true;
  /* occasionally drop a fresh random point near the cursor so the
     constellation keeps re-forming around the mouse */
  if(Math.random()<.16){
   const a=rnd(0,Math.PI*2),d=rnd(20,130);
   const p=makePoint(e.clientX+Math.cos(a)*d,e.clientY+Math.sin(a)*d,0);
   p.life=260;p.maxLife=260;points.push(p);
   /* matching fresh points down both sides at the mouse height */
   const l=makePoint(rnd(6,130),e.clientY+rnd(-90,90),-1);l.life=260;l.maxLife=260;points.push(l);
   const r=makePoint(W-rnd(6,130),e.clientY+rnd(-90,90),1);r.life=260;r.maxLife=260;points.push(r);
   if(points.length>260)points.splice(0,points.length-260);
  }
 },{passive:true});
 addEventListener('mouseleave',()=>{mouse.active=false;mouse.x=-9999;mouse.y=-9999;});

 addEventListener('click',e=>{
  /* click creates a brand-new random line pattern: a burst of points
     thrown outward that link to each other and to nearby web points,
     plus a random polygon web drawn around the click */
  const nodes=[];
  const n=22;
  for(let i=0;i<n;i++){
   const a=(i/n)*Math.PI*2+rnd(-.3,.3),sp=rnd(1.2,4.2);
   nodes.push({x:e.clientX,y:e.clientY,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,
               r:rnd(1.4,3.2),c:pick(),life:rnd(80,130),max:130});
  }
  /* random ring nodes at uneven radii for an irregular web pattern */
  const ring=[];
  const rn=9+(Math.random()*5|0);
  for(let i=0;i<rn;i++){
   const a=(i/rn)*Math.PI*2+rnd(-.2,.2),d=rnd(46,118);
   ring.push({x:e.clientX+Math.cos(a)*d,y:e.clientY+Math.sin(a)*d,
              vx:Math.cos(a)*rnd(.2,.7),vy:Math.sin(a)*rnd(.2,.7),
              r:rnd(1.2,2.6),c:pick(),life:110,max:110});
  }
  bursts.push({nodes:nodes,ring:ring,cx:e.clientX,cy:e.clientY,life:130});
  if(bursts.length>6)bursts.shift();
 },{passive:true});

 function line(a,b,dist,maxDist,color,boost){
  const alpha=Math.max(0,1-dist/maxDist)*(boost||.55);
  if(alpha<=.01)return;
  ctx.strokeStyle='rgba('+color+','+alpha.toFixed(3)+')';
  ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 }
 function dot(p,alpha){
  ctx.save();ctx.globalAlpha=alpha;
  ctx.fillStyle='rgba('+p.c+',1)';ctx.shadowColor='rgba('+p.c+',.9)';ctx.shadowBlur=8;
  ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();ctx.restore();
 }

 (function loop(t){
  ctx.clearRect(0,0,W,H);
  /* move points: gentle drift, side points stay near their side,
     points near the mouse are lightly attracted so lines gather there */
  points=points.filter(p=>p.life===undefined||p.life>0);
  for(const p of points){
   if(p.life!==undefined)p.life--;
   p.x+=p.vx;p.y+=p.vy;
   if(p.side===-1&&p.x>190)p.vx-=.01;
   if(p.side===1&&p.x<W-190)p.vx+=.01;
   if(p.x<2||p.x>W-2)p.vx*=-1;
   if(p.y<2||p.y>H-2)p.vy*=-1;
   p.vx*=.995;p.vy*=.995;
   if(Math.abs(p.vx)<.06)p.vx+=rnd(-.02,.02);
   if(Math.abs(p.vy)<.06)p.vy+=rnd(-.02,.02);
   if(mouse.active){
    const dx=mouse.x-p.x,dy=mouse.y-p.y,d=Math.hypot(dx,dy);
    if(d>40&&d<MOUSE_LINK){p.x+=dx/d*.35;p.y+=dy/d*.35;}
   }
  }
  /* constellation lines between nearby points */
  for(let i=0;i<points.length;i++){
   const a=points[i];
   for(let j=i+1;j<points.length;j++){
    const b=points[j],dx=a.x-b.x,dy=a.y-b.y;
    if(Math.abs(dx)>LINK||Math.abs(dy)>LINK)continue;
    const d=Math.hypot(dx,dy);
    if(d<LINK)line(a,b,d,LINK,a.c,.5);
   }
   /* lines from the mouse to nearby points */
   if(mouse.active){
    const d=Math.hypot(mouse.x-a.x,mouse.y-a.y);
    if(d<MOUSE_LINK)line(mouse,a,d,MOUSE_LINK,'56,189,248',.85);
   }
  }
  for(const p of points){
   const fade=p.life===undefined?1:Math.min(1,p.life/60);
   dot(p,(.55+.35*Math.sin(t/650+p.tw))*fade);
  }
  if(mouse.active)dot({x:mouse.x,y:mouse.y,r:2.6,c:'255,255,255'},.95);

  /* click bursts: random web patterns that expand and fade */
  bursts=bursts.filter(b=>b.life>0);
  for(const b of bursts){
   b.life--;
   const all=b.nodes.concat(b.ring);
   for(const nd of all){
    nd.x+=nd.vx;nd.y+=nd.vy;nd.vx*=.965;nd.vy*=.965;nd.life--;
   }
   /* lines inside the burst (random-looking web) */
   for(let i=0;i<all.length;i++){
    for(let j=i+1;j<all.length;j++){
     const d=Math.hypot(all[i].x-all[j].x,all[i].y-all[j].y);
     if(d<130)line(all[i],all[j],d,130,all[i].c,.9);
    }
    /* spokes back to the click point */
    const dc=Math.hypot(all[i].x-b.cx,all[i].y-b.cy);
    if(dc<170)line({x:b.cx,y:b.cy},all[i],dc,170,all[i].c,.55);
    /* connect burst nodes into the ambient constellation */
    for(const p of points){
     const d=Math.hypot(all[i].x-p.x,all[i].y-p.y);
     if(d<110)line(all[i],p,d,110,all[i].c,.6);
    }
   }
   /* polygon outline through the ring nodes, in order */
   ctx.save();
   ctx.strokeStyle='rgba(255,255,255,'+(.35*Math.min(1,b.life/60)).toFixed(3)+')';
   ctx.lineWidth=1;ctx.beginPath();
   b.ring.forEach((nd,i)=>ctx[i?'lineTo':'moveTo'](nd.x,nd.y));
   ctx.closePath();ctx.stroke();ctx.restore();
   for(const nd of all)if(nd.life>0)dot(nd,Math.min(1,nd.life/50));
   dot({x:b.cx,y:b.cy,r:3,c:'255,255,255'},Math.min(1,b.life/60));
  }
  requestAnimationFrame(loop);
 })(0);

 /* scroll reveal (used by the static pages) */
 const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}
 }),{threshold:.1});
 document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
})();

;(function(){var s=document.createElement('script');s.src='chat.js?v=1';s.defer=true;document.body.appendChild(s);})();
