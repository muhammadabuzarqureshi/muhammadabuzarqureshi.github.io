/* Star trail along the sides + click star bursts. Respects reduced motion. */
(function(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const canvas=document.createElement('canvas');canvas.id='stars';canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1';
 document.body.appendChild(canvas);
 const ctx=canvas.getContext('2d');let W,H,stars=[],ambient=[];
 const colors=['#38bdf8','#818cf8','#f5c542','#ffffff','#2dd4bf'];
 function resize(){W=canvas.width=innerWidth;H=canvas.height=innerHeight;
  ambient=Array.from({length:70},()=>({x:Math.random()<.5?Math.random()*90:W-Math.random()*90,y:Math.random()*H,r:Math.random()*1.8+.4,tw:Math.random()*Math.PI*2,s:.2+Math.random()*.5}));}
 resize();addEventListener('resize',resize);
 function star(x,y,vx,vy,life,size,color){stars.push({x,y,vx,vy,life,max:life,size,color,rot:Math.random()*Math.PI,vr:(Math.random()-.5)*.12});}
 let last=0;
 addEventListener('mousemove',e=>{
  const now=performance.now();if(now-last<24)return;last=now;
  /* trail at the cursor */
  star(e.clientX,e.clientY,(Math.random()-.5)*.7,(Math.random()-.5)*.7-0.25,55+Math.random()*35,3+Math.random()*5,colors[Math.random()*colors.length|0]);
  /* matching star patterns down both sides, following the mouse height */
  const jitter=()=> (Math.random()-.5)*46;
  star(18+Math.random()*54,e.clientY+jitter(),.25+Math.random()*.5,(Math.random()-.5)*.6,70,3+Math.random()*6,colors[Math.random()*colors.length|0]);
  star(W-18-Math.random()*54,e.clientY+jitter(),-.25-Math.random()*.5,(Math.random()-.5)*.6,70,3+Math.random()*6,colors[Math.random()*colors.length|0]);
  if(stars.length>420)stars.splice(0,stars.length-420);
 },{passive:true});
 addEventListener('click',e=>{
  /* click creates a new star burst pattern */
  const n=30;
  for(let i=0;i<n;i++){const a=(i/n)*Math.PI*2+Math.random()*.25,sp=1.4+Math.random()*3.4;
   star(e.clientX,e.clientY,Math.cos(a)*sp,Math.sin(a)*sp,65+Math.random()*45,4+Math.random()*7,colors[i%colors.length]);}
  /* ring pattern */
  for(let i=0;i<16;i++){const a=(i/16)*Math.PI*2;star(e.clientX+Math.cos(a)*34,e.clientY+Math.sin(a)*34,Math.cos(a)*1.1,Math.sin(a)*1.1,55,3.5,'#ffffff');}
 },{passive:true});
 function drawStar(s){
  const a=Math.max(s.life/s.max,0);ctx.save();ctx.globalAlpha=a;ctx.translate(s.x,s.y);ctx.rotate(s.rot);
  ctx.fillStyle=s.color;ctx.shadowColor=s.color;ctx.shadowBlur=9;ctx.beginPath();
  for(let i=0;i<10;i++){const r=i%2?s.size*.45:s.size,ang=i*Math.PI/5-Math.PI/2;ctx[i?'lineTo':'moveTo'](Math.cos(ang)*r,Math.sin(ang)*r);}
  ctx.closePath();ctx.fill();ctx.restore();
 }
 (function loop(t){
  ctx.clearRect(0,0,W,H);
  ambient.forEach(s=>{s.y+=s.s;if(s.y>H+4){s.y=-4;s.x=Math.random()<.5?Math.random()*90:W-Math.random()*90;}
   ctx.save();ctx.globalAlpha=.35+.35*Math.sin(t/700+s.tw);ctx.fillStyle='#cfe9ff';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();ctx.restore();});
  stars=stars.filter(s=>s.life>0);
  stars.forEach(s=>{s.x+=s.vx;s.y+=s.vy;s.vy+=.018;s.vx*=.985;s.vy*=.99;s.rot+=s.vr;s.life--;drawStar(s);});
  requestAnimationFrame(loop);
 })(0);
 /* scroll reveal */
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.1});
 document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
})();
