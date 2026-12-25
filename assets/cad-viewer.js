// Orthographic viewer. STEP solids are indexed meshes in inches. A software
// depth buffer also supplies picking on devices where WebGL is unavailable.
(async()=>{
'use strict';
const host=document.querySelector('#model');
if(!host)return;
const isArm=host.hasAttribute('data-gyro');
const find=q=>host.querySelector(q),all=q=>Array.from(host.querySelectorAll(q));
if(isArm && 'IntersectionObserver' in window && location.hash!=='#model'){
 find('.cad-name').textContent='Loading when visible…';
 await new Promise(resolve=>{
  const done=()=>{io.disconnect();host.removeEventListener('pointerenter',done);host.removeEventListener('focusin',done);resolve()};
  const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))done()},{rootMargin:'450px'});
  io.observe(host);host.addEventListener('pointerenter',done,{once:true});host.addEventListener('focusin',done,{once:true});
 });
}
const canvas=find('canvas'),ctx=canvas.getContext('2d');
if(!ctx)return;
const tau=2*Math.PI,rad=Math.PI/180, clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
let details,records,solids;
const colors=[[222,161,42],[65,82,79],[235,195,92]];
if(isArm){
 try{
  if(!window.DecompressionStream)throw Error('No gzip reader');
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='../assets/gyro-parts.js';script.onload=resolve;script.onerror=reject;document.head.append(script)
  });
  const [rows,packed]=window.gyroParts;
  const gzip=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
  const data=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  let offset=0;
  records=rows;
  details=[['Desk arm','Print geometry','Pick a part or separate the assembly. The original clamp is installed. Inspect the two-screw revision separately.']];
  solids=rows.map(([name,note,delta,color,origin,n,m],i)=>{
   const p=new Uint16Array(data,offset,n*3);offset+=n*6;
   const f=new Uint16Array(data,offset,m);offset+=m*2;
   details.push([name,i===rows.length-1?'Revision 2':'Part '+(i+1)+' of '+(rows.length-1),note]);
   return [Float32Array.from(p,(v,k)=>v/200+origin[k%3]),f]
  });
 }catch(e){find('.cad-source').prepend('3D view unavailable. See the drawings below. ');return}
}else{
details=[
 ['Cabinet assembly','6 components','I sized the cabinet around a single 1020 tray. The reservoir sits below the removable shelf, leaving the right bay open for the controls.'],
 ['Wood frame','23.5 × 15 × 23.995 in','The original model has a 22 in opening and ¾ in posts. I built the finished cabinet with 1¼ in stock. Its outside dimensions are 25 × 16 × 23½ in.'],
 ['1020 tray','21 × 10⅝ × 2¾ in','The rim sets the clearance. It leaves 1 in total across the modeled front opening before hinges. The sides taper toward a narrower floor.'],
 ['Reservoir','13½ × 8½ × 4⅝ in','The tank widens toward the rim. The internal geometry gives 5.91 L at the brim and 2.67 L at half depth. The pump and operating clearances reduce usable volume.'],
 ['Grow light','18 × 2⅜ × 1⅛ in','The 18 in fixture runs parallel to the 21 in tray. The end caps leave 17 in between them. The tube faces down toward the crop.'],
 ['Intake fan','140 × 140 × 25 mm','The low left intake draws room air across the growing medium. The Arduino switches it on D7 through a MOSFET module.'],
 ['Exhaust fan','140 × 140 × 25 mm','The high right fan exhausts air near the lamp. The wall sensor sits below this fan. Both fans run together, on separate switch modules.']
];
// A dimensional envelope with schematic rotor and mounts for the two fans.
function fan(sign){
 const p=[],f=[],r=70/25.4,h=12.5/25.4,x=sign*(11.75-h),y=sign===1?7.8:-.9,z=sign===1?-3.35:3.35;
 const at=(d,a,s)=>[x+d,y+s*Math.cos(a),z+s*Math.sin(a)];
 function quad(...pts){let i=p.length/3;p.push(...pts.flat());f.push(i,i+1,i+2,i+2,i+3,i)}
 for(let i=0;i<48;i++){
  const a=i*tau/48,b=(i+1)*tau/48;
  const rim=(d,t)=>at(d,t,r/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t))));
  for(const d of [-h,h])quad(rim(d,a),rim(d,b),at(d,b,r*.91),at(d,a,r*.91));
  quad(rim(h,a),rim(h,b),rim(-h,b),rim(-h,a));
  for(const s of [r*.91,.78])quad(at(-h,a,s),at(-h,b,s),at(h,b,s),at(h,a,s));
  for(const d of [-h,h])quad(at(d,a,.78),at(d,b,.78),[x+d,y,z],[x+d,y,z]);
 }
 for(let i=0;i<7;i++)for(let j=0;j<6;j++){
  const blade=(t,k)=>at((k-.5)*.48,i*tau/7+.7*t+k*(.64-.2*t),.68+t*(r*.88-.68));
  quad(blade(j/6,0),blade(j/6,1),blade((j+1)/6,1),blade((j+1)/6,0));
 }
 return [p,f]
}
const {frame,tray,tank,lamp}=window.genesisSolids;
solids=[frame,tray,tank,lamp,fan(-1),fan(1)];
}
const meshes=solids.map(([v,f],i)=>{
 const delta=isArm?records[i][2]:[[0,0,0],[3,2,20],[-11,-1,17],[0,10,0],[-10,0,0],[10,0,0]][i];
 const rgb=isArm?colors[records[i][3]]:[[186,138,87],[63,82,79],[82,148,161],[236,219,166],[76,93,112],[76,93,112]][i];
 const faces=[];
 for(let j=0;j<f.length;j+=3){
  const a=3*f[j],b=3*f[j+1],c=3*f[j+2];
  const ax=v[b]-v[a],ay=v[b+1]-v[a+1],az=v[b+2]-v[a+2],bx=v[c]-v[a],by=v[c+1]-v[a+1],bz=v[c+2]-v[a+2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz);
  if(l>1e-8)faces.push([a,b,c,nx/l,ny/l,nz/l]);
 }
 return {v,faces,rgb,delta,id:i+1,q:new Float32Array(v.length)}
});
let yaw=-31,pitch=21,zoom=1,spread=0,selected=0,solo=false,dirty=0,anim=0;
let w,h,image,pixels,depth,ids,normal,scale;
const pen=new ArrayBuffer(4);new Uint8Array(pen)[0]=1;
const little=new Uint32Array(pen)[0]===1;
function color(r,g,b){return little?0xff000000|b<<16|g<<8|r: r<<24|g<<16|b<<8|255}
function resize(){
 const rect=canvas.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const ratio=Math.min(2,1620/rect.width,1420/rect.height);
 w=Math.round(rect.width*ratio);h=Math.round(rect.height*ratio);
 if(canvas.width===w&&canvas.height===h&&image)return;
 canvas.width=w;canvas.height=h;
 image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);
 depth=new Float32Array(w*h);ids=new Uint8Array(w*h);normal=new Int16Array(w*h);
 request()
}
function tri(q,a,b,c,ink,id,n){
 const x=q[a],y=q[a+1],z=q[a+2],u=q[b],v=q[b+1],s=q[c],t=q[c+1];
 const det=(u-x)*(t-y)-(v-y)*(s-x);
 if(Math.abs(det)<.001)return;
 const dzx=((q[b+2]-z)*(t-y)-(q[c+2]-z)*(v-y))/det,dzy=((u-x)*(q[c+2]-z)-(s-x)*(q[b+2]-z))/det;
 const y0=Math.max(0,Math.ceil(Math.min(y,v,t))),y1=Math.min(h-1,Math.floor(Math.max(y,v,t)));
 for(let j=y0;j<=y1;j++){
  let lo=Infinity,hi=-Infinity;
  if((y<=j&&v>j)||(v<=j&&y>j))lo=hi=x+(j-y)*(u-x)/(v-y);
  if((v<=j&&t>j)||(t<=j&&v>j)){let m=u+(j-v)*(s-u)/(t-v);lo=Math.min(lo,m);hi=Math.max(hi,m)}
  if((t<=j&&y>j)||(y<=j&&t>j)){let m=s+(j-t)*(x-s)/(y-t);lo=Math.min(lo,m);hi=Math.max(hi,m)}
  const x0=Math.max(0,Math.ceil(lo)),x1=Math.min(w-1,Math.floor(hi));
  let d=z+(x0-x)*dzx+(j-y)*dzy,o=j*w+x0;
  for(let k=x0;k<=x1;k++,o++,d+=dzx){
   if(d<=depth[o])continue;
   depth[o]=d;pixels[o]=ink;ids[o]=id;normal[o]=n
  }
 }
}
function draw(){
 dirty=0;if(!image)return;
 const ca=Math.cos(yaw*rad),sa=Math.sin(yaw*rad),ce=Math.cos(pitch*rad),se=Math.sin(pitch*rad);
 const parts=meshes.filter(m=>solo?m.id===selected:!isArm||m.id!==records.length);
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const {v,q,delta} of parts){
  for(let i=0;i<v.length;i+=3){
   const x=v[i]+spread*delta[0],y=v[i+1]+spread*delta[1],z=v[i+2]+spread*delta[2],d=x*sa+z*ca;
   const X=x*ca-z*sa,Y=d*se-y*ce;
   q[i]=X;q[i+1]=Y;q[i+2]=d*ce+y*se;
   left=Math.min(left,X);right=Math.max(right,X);top=Math.min(top,Y);bottom=Math.max(bottom,Y)
  }
 }
 const cx=(left+right)/2,cy=(top+bottom)/2;
 scale=.89*zoom*Math.min(w/(right-left),h/(bottom-top));
 pixels.fill(0);ids.fill(0);depth.fill(-Infinity);
 for(const {q,faces,rgb,id} of parts){
  for(let k=0;k<q.length;k+=3){q[k]=(q[k]-cx)*scale+w/2;q[k+1]=(q[k+1]-cy)*scale+h/2}
  for(const [a,b,c,nx,ny,nz] of faces){
   const sign=(nx*sa+nz*ca)*ce+ny*se<0?-1:1;
   const light=.72+.38*sign*ny+.19*sign*nz-.12*sign*nx;
   let base=rgb;
   if(!isArm&&id===4&&Math.abs(nx)<.1&&Math.abs(ny)<.999)base=[255,244,215];
   if(selected===id&&!solo)base=[221,99,47];
   const wash=selected&&selected!==id?.53:0;
   const [r,g,bv]=base.map(c=>clamp(Math.round((light*c+9)*(1-wash)+228*wash),0,255));
   const n=Math.round(sign*nx*4)*100+Math.round(sign*ny*4)*10+Math.round(sign*nz*4);
   tri(q,a,b,c,color(r,g,bv),id,n);
  }
 }
 // Accent silhouettes and creases without drawing triangulation diagonals.
 const edge=color(45,50,46);
 for(let j=w+1;j<w*h-w-1;j++){
  if(!ids[j])continue;
  const n=normal[j];
  if(ids[j]!==ids[j-1]||ids[j]!==ids[j-w]||!ids[j+1]||!ids[j+w]||
    (!isArm&&ids[j]<=3&&(normal[j-1]!==n||normal[j-w]!==n||normal[j+1]!==n||normal[j+w]!==n))||
    depth[j]-depth[j-1]>(isArm?18:.5)||depth[j]-depth[j-w]>(isArm?18:.5))pixels[j]=edge
 }
 ctx.putImageData(image,0,0);
 find('.cad-angle').textContent=(solo?details[selected][0]:spread>0?'Exploded':'Assembly')+'  /  '+Math.round(zoom*100)+'%';
}
function request(){if(!dirty)dirty=requestAnimationFrame(draw)}
function inspect(id){
 selected=id;solo=!!id && (solo||isArm&&id===records.length);
 if(isArm)find('select').value=String(id);
 const [title,spec,note]=details[id];
 find('.cad-name').textContent=title;find('.cad-spec').textContent=spec;find('.cad-note').textContent=note;
 all('[data-part]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.part)===id));
 find('.cad-solo').disabled=!id;find('.cad-solo').textContent=solo?'Show assembly':'Isolate part';
 find('.cad-spread').disabled=solo;
 all('[data-spread]').forEach(b=>b.disabled=solo);
 request()
}
function separate(t){
 spread=t;find('.cad-spread').value=Math.round(t*100);
 all('[data-spread]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.spread)===t));
 request()
}
function go(t){
 cancelAnimationFrame(anim);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return separate(t);
 const old=spread,begin=performance.now();
 function step(now){
  const f=clamp((now-begin)/550,0,1);
  separate(old+(t-old)*f*f*(3-2*f));
  if(f<1)anim=requestAnimationFrame(step)
 }
 anim=requestAnimationFrame(step)
}
function turn(a,e){
 yaw=a;pitch=clamp(e,-90,90);
 all('[data-camera]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.camera===yaw+','+pitch));
 request()
}
function reset(){cancelAnimationFrame(anim);zoom=1;turn(-31,21);separate(0);inspect(0)}
function pick(e){
 const r=canvas.getBoundingClientRect();
 const x=Math.floor((e.clientX-r.left)*w/r.width),y=Math.floor((e.clientY-r.top)*h/r.height);
 return x>=0&&x<w&&y>=0&&y<h&&ids?ids[x+y*w]:0
}
let drag=null;
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,a:yaw,p:pitch,id:e.pointerId,moved:false}
});
canvas.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId){canvas.style.cursor=pick(e)?'pointer':'grab';return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<4)return;
 drag.moved=true;canvas.style.cursor='grabbing';turn(drag.a-dx*.43,drag.p+dy*.43)
});
canvas.addEventListener('pointerup',e=>{
 if(drag?.id===e.pointerId&&!drag.moved){
  const id=pick(e);inspect(selected===id&&!solo?0:id)
 }
});
canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.style.cursor='grab'});
function magnify(f){zoom=clamp(zoom*f,.65,2.4);request()}
canvas.addEventListener('keydown',e=>{
 const actions={ArrowLeft:()=>turn(yaw-10,pitch),ArrowRight:()=>turn(yaw+10,pitch),ArrowUp:()=>turn(yaw,pitch+10),ArrowDown:()=>turn(yaw,pitch-10),Home:reset,'+':()=>magnify(1.15),'-':()=>magnify(1/1.15)};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
});
all('[data-part]').forEach(b=>b.onclick=()=>{let id=Number(b.dataset.part);inspect(id===selected?0:id)});
all('[data-spread]').forEach(b=>b.onclick=()=>go(Number(b.dataset.spread)));
find('.cad-spread').oninput=e=>{cancelAnimationFrame(anim);separate(e.target.value/100)};
find('.cad-solo').onclick=()=>{solo=!solo;zoom=1;inspect(isArm&&selected===records.length?0:selected)};
all('[data-camera]').forEach(b=>b.onclick=()=>{zoom=1;turn(...b.dataset.camera.split(',').map(Number))});
all('[data-zoom]').forEach(b=>b.onclick=()=>magnify(+b.dataset.zoom));
find('.cad-reset').onclick=reset;
const shell=find('.cad-shell'),full=find('.cad-expand');
function widen(on){
 shell.classList.toggle('roomy',on);
 full.textContent=on?'Exit fullscreen':'Fullscreen';
 requestAnimationFrame(resize)
}
full.onclick=async()=>{
 const on=!shell.classList.contains('roomy');widen(on);
 if(on&&document.fullscreenEnabled&&shell.requestFullscreen){
  try{await shell.requestFullscreen()}catch{ /* The same panel fills the viewport. */ }
 }else if(!on&&document.fullscreenElement===shell)await document.exitFullscreen();
};
document.addEventListener('fullscreenchange',()=>widen(document.fullscreenElement===shell));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&shell.classList.contains('roomy'))widen(false)});
host.classList.add('cad-ready');
new ResizeObserver(resize).observe(canvas);
reset();resize();
if(isArm){
 const select=find('select');
 details.forEach(([title],i)=>select.add(new Option(title,String(i))));
 select.value='0';
 select.onchange=()=>{zoom=1;inspect(+select.value)};
 find('.revision').onclick=()=>{zoom=1;turn(-30,-32);inspect(records.length)};
}
})();
