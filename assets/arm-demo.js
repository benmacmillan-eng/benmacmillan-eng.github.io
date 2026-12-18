(() => {
'use strict';
const D=Math.PI/180, up=[0,0,1], links=[160,160,130];
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,k)=>a.map(x=>x*k);
const presets={bench:[-12,22,-54,24],reach:[-4,8,-8,0],fold:[60,64,-112,-22]};
const labels=['Base swivel','Shoulder','Elbow','Wrist'];
function pose(angles){
 const [yaw,...tilt]=angles.map(a=>a*D);
 const f=[-Math.cos(yaw),Math.sin(yaw),0], l=[Math.sin(yaw),Math.cos(yaw),0];
 const joints=[[0,0,172]]; let pitch=0, outer=f;
 for(let i=0;i<3;i++){
  pitch+=tilt[i]; outer=add(mul(f,Math.cos(pitch)),mul(up,Math.sin(pitch)));
  joints.push(add(joints[i],mul(outer,links[i])));
 }
 const end=joints[3], rim=add(end,[0,0,4]), foot=add(rim,[0,0,-119]);
 return {joints,f,l,outer,end,rim,foot};
}
function draw(angles){
 const g=pose(angles), cy=-20*D, ce=19*D;
 const view=([x,y,z])=>[x*Math.cos(cy)+y*Math.sin(cy),x*Math.sin(cy)*Math.sin(ce)-y*Math.cos(cy)*Math.sin(ce)-z*Math.cos(ce)];
 const ps=[[0,0,0],[0,0,-110],...g.joints,g.foot].map(view);
 const x0=Math.min(-450,...ps.map(p=>p[0]-83)),x1=Math.max(190,...ps.map(p=>p[0]+83));
 const y0=Math.min(-335,...ps.map(p=>p[1]-70)),y1=Math.max(142,...ps.map(p=>p[1]+55));
 const s=Math.min(1.08,750/(x1-x0),455/(y1-y0));
 const ox=(820-(x1-x0)*s)/2-x0*s, oy=(520-(y1-y0)*s)/2-y0*s;
 const to=a=>{const [x,y]=view(a);return [ox+x*s,oy+y*s];};
 const coord=a=>to(a).map(x=>x.toFixed(2)).join(',');
 const path=(vs,color,w,cls='')=>'<path class="'+cls+'" d="M'+vs.map(coord).join(' L')+'" fill="none" stroke="'+color+'" stroke-width="'+(w*s).toFixed(2)+'" stroke-linecap="round" stroke-linejoin="round"/>';
 const poly=(vs,color)=>'<polygon points="'+vs.map(coord).join(' ')+'" fill="'+color+'" stroke="#191d19" stroke-linejoin="round"/>';
 function ring(c,a,b,r,color,w,teeth=false){
  return path(Array.from({length:61},(_,i)=>{
   const t=Math.PI*i/30, d=r-(teeth&&i%5<2?3:0);
   return add(c,add(mul(a,d*Math.cos(t)),mul(b,d*Math.sin(t))));
  }),color,w);
 }
 function block(x,y,z,w,d,h,colors){
  const a=[x,y,z],b=[x+w,y,z],c=[x+w,y+d,z],e=[x,y+d,z];
  const drop=p=>add(p,[0,0,-h]);
  return poly([a,b,c,e],colors[0])+poly([a,b,drop(b),drop(a)],colors[1])+poly([b,c,drop(c),drop(b)],colors[2]);
 }
 const edge='#161b17', bright='#fff0a1', amber='#ffc94d', shadow='#c4861d', X=[1,0,0], Y=[0,1,0];
 let svg='';
 for(let i=-190;i<=190;i+=63) svg+=path([[-444,i,-25],[398,i,-25]],'#68776d',.8,'ar-grid');
 for(let i=-420;i<=400;i+=75) svg+=path([[i,-198,-25],[i,198,-25]],'#68776d',.8,'ar-grid');
 svg+=block(-6,-42,-31,129,125,15,['#505852','#333a34','#292f2b']);
 svg+=block(-28,-32,-4,65,63,25,['#e7ac2d','#bc8123','#95651a']);
 svg+=block(-27,-32,-28,17,63,48,['#dd9e25','#bc8123','#95651a']);
 svg+=block(-27,-32,-69,62,63,15,['#ffce51','#bc8123','#95651a']);
 svg+=path([[11,0,-65],[11,0,-97]],amber,8)+ring([11,0,-99],X,Y,12,bright,4)+ring([0,0,0],X,Y,23,shadow,9);
 const swivel=(q,r)=>[r*Math.cos(q),r*Math.sin(q),19];
 svg+=path(Array.from({length:37},(_,i)=>swivel(.73+4.8*i/36,43)),'#b6dace',2,'ar-swivel');
 svg+=path([swivel(5.29,35),swivel(5.53,43),swivel(5.29,51)],'#b6dace',2);
 svg+=path([[0,0,0],g.joints[0]],edge,25)+path([[0,0,0],g.joints[0]],shadow,20)+path([[-4,0,1],[-4,0,170]],amber,11);
 for(let i=0;i<3;i++){
  const a=g.joints[i],b=g.joints[i+1], raised=d=>[add(a,[0,0,d]),add(b,[0,0,d])];
  svg+=path([a,b],edge,25)+path([a,b],shadow,20)+path(raised(3),amber,12)+path(raised(7),bright,2);
 }
 for (const p of g.joints.slice(0,3)){
  svg+=ring(p,g.f,up,16,edge,9,true)+ring(p,g.f,up,15,amber,6,true)+ring(p,g.f,up,8,shadow,8)+ring(p,g.f,up,4,bright,5);
 }
 const [rx,ry]=to(g.rim), [fx,fy]=to(g.foot), r=33*s, cap=r*Math.sin(ce);
 svg+=path([add(g.rim,[0,0,35]),add(g.foot,[0,0,-21])],'#b6dace',1,'ar-plumb');
 svg+='<path d="M'+[rx-r,ry]+' A'+[r,cap]+' 0 0 0 '+[rx+r,ry]+' L'+[fx+r,fy]+' A'+[r,cap]+' 0 0 1 '+[fx-r,fy]+' Z" fill="#b22e23" stroke="#261f19" stroke-width="2"/>';
 svg+='<path d="M'+[rx-.61*r,ry+cap*.74]+' L'+[fx-.61*r,fy+cap*.74]+'" stroke="#e36056" opacity=".65" stroke-width="'+r*.27+'"/>';
 svg+='<ellipse cx="'+rx+'" cy="'+ry+'" rx="'+r+'" ry="'+cap+'" fill="#e3e0d5" stroke="#747166" stroke-width="2"/>';
 svg+='<ellipse cx="'+(rx+3*s)+'" cy="'+ry+'" rx="'+r*.24+'" ry="'+cap*.3+'" fill="none" stroke="#696f68" stroke-width="2"/>';
 svg+=ring(g.end,g.f,g.l,33,bright,4)+ring(g.end,g.f,g.l,46.25,shadow,8)+ring(g.end,g.f,g.l,46.25,amber,4);
 svg+=ring(g.end,g.outer,g.l,59.5,edge,10)+ring(g.end,g.outer,g.l,59.5,amber,7)+ring(g.end,g.outer,g.l,59.5,bright,1.6);
 g.joints.slice(0,3).forEach((p,i)=>{
  const [x,y]=to(p), dx=i===0?21:-23,dy=i%2?24:-23;
  svg+='<path d="M'+[x,y]+' L'+[x+dx,y+dy]+'" stroke="#c5dbcf" stroke-width="1.4"/><circle cx="'+(x+dx)+'" cy="'+(y+dy)+'" r="12" fill="#20302a" stroke="#c5dbcf"/><text x="'+(x+dx)+'" y="'+(y+dy+4.4)+'" text-anchor="middle" font-size="13" fill="#f7f3e6">'+(i+1)+'</text>';
 });
 return svg;
}
function init(root){
 if(root.hasAttribute('data-arm-ready')) return;
 root.setAttribute('data-arm-ready',''); root.classList.add('arm-demo');
 const fields=labels.map((label,i)=>'<label><span class="arm-demo-label"><b aria-hidden="true">'+(i||'B')+'</b>'+label+'<output class="arm-demo-angle"></output></span><input aria-label="'+label+'" type="range" min="'+(i?-150:-180)+'" max="'+(i?150:180)+'" step="1"></label>').join('');
 root.innerHTML='<div class="arm-demo-layout"><div class="arm-demo-stage"><div class="arm-demo-caption"><span>GYROREACH / MOTION STUDY</span><span><i aria-hidden="true"></i> LIVE MODEL</span></div><svg viewBox="0 0 820 520" class="arm-demo-svg" role="img" aria-label="GyroReach schematic with three hinged arm links, a swiveling desk clamp, and an upright can inside gimbal rings"></svg><div class="arm-demo-caption arm-demo-caption-bottom"><span>SWIVEL + THREE HIRTH JOINTS</span><span><strong id="live-load"></strong></span></div></div><div class="arm-demo-controls"><h3>Move the arm.</h3><p>Swivel the base and turn each joint. The outer ring tilts; the can stays upright.</p><div class="arm-demo-fields">'+fields+'</div><div class="arm-demo-poses" aria-label="Example poses"><button type="button" data-pose="reach">Reach out</button><button type="button" data-pose="fold">Fold in</button><button type="button" data-pose="bench">Reset</button></div></div></div><p class="arm-demo-note">Schematic based on the SolidWorks assembly. The real Hirth joints lock in indexed positions; these sliders are continuous. This model does not check interference, physical stops, or load limits.</p>';
 const inputs=[...root.querySelectorAll('input')], outputs=[...root.querySelectorAll('output')], art=root.querySelector('svg');
 let angles=[...presets.bench], frame=0;
 document.getElementById('arm-mass').addEventListener('input',()=>render());
 function render(sync=false){
  art.innerHTML=draw(angles);
  const p=pose(angles).end;
  const reach=Math.hypot(p[0],p[1]), mass=Number(document.getElementById('arm-mass').value);
  document.getElementById('arm-reach').textContent=reach.toFixed(0)+' mm';
  document.getElementById('arm-weight').textContent=mass+' g';
  document.getElementById('arm-moment').textContent=(mass*9.81*reach/1e6).toFixed(2)+' N·m';
  document.getElementById('arm-force').textContent=(mass*9.81/1000).toFixed(2)+' N';
  // Elevation of the equivalent mass on the holder axis, independent of yaw.
  document.getElementById('live-load').textContent=reach.toFixed(0)+' mm · '+(mass*9.81*reach/1e6).toFixed(2)+' N·m';
  const xp=44+reach*.62;
  const force=document.getElementById('load-vector');
  force.setAttribute('transform','translate('+xp+' 0)');
  document.getElementById('load-offset').setAttribute('x2',xp);
  inputs.forEach((input,i)=>{
   if(sync)input.value=String(Math.round(angles[i]));
   const n=Number(input.value),value=(n<0?'−':'')+Math.abs(n)+'°';
   outputs[i].value=value; input.setAttribute('aria-valuetext',value);
  });
 }
 inputs.forEach((input,i)=>input.addEventListener('input',()=>{
  cancelAnimationFrame(frame); angles[i]=Number(input.value); render();
 }));
 root.querySelectorAll('[data-pose]').forEach(button=>button.addEventListener('click',()=>{
  cancelAnimationFrame(frame);
  const end=presets[button.dataset.pose];
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){angles=[...end];render(true);return;}
  const from=[...angles],start=performance.now();
  function tick(now){
   if(!root.isConnected)return;
   const t=Math.min(1,(now-start)/570),e=1-Math.pow(1-t,3);
   angles=from.map((v,i)=>v+(end[i]-v)*e);render(true);
   if(t<1)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }));
 render(true);
}
const start=()=>document.querySelectorAll('[data-arm-demo]').forEach(init);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
document.addEventListener('portfolio:render',start);
})();
