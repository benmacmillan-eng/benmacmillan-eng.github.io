// Local engineering demonstrations. Inputs only affect the current browser page.
(()=>{
'use strict';
const $=s=>document.querySelector(s);
function calc(id,fn){
 const lab=document.getElementById(id);
 if(!lab)return;
 const fields=Array.from(lab.querySelectorAll('input'));
 const refresh=()=>{
   const data=fields.map(input=>{input.previousElementSibling.textContent=input.value;return +input.value});
   const values=fn(...data);
   lab.querySelectorAll('[data-result]').forEach((node,i)=>node.textContent=values[i]);
 };
 lab.addEventListener('input',refresh);
 lab.querySelector('button').onclick=()=>{fields.forEach(i=>i.value=i.defaultValue);refresh()};
 refresh();
}
calc('climate',(watts,rise,f,rh)=>{
 const t=(f-32)*5/9,es=.6108*Math.exp(17.27*t/(237.3+t)),e=es*rh/100,L=Math.log(e/.6108);
 return [(watts*3.412/1.08/rise).toFixed(1)+' cfm',(es-e).toFixed(2)+' kPa',(237.3*L/(17.27-L)*1.8+32).toFixed(1)+' °F'];
});
calc('section-check',(b,h)=>{
 const m=parseFloat($('#arm-moment').textContent)||0;
 return [(b*h*h/6).toFixed(1)+' mm³',(6000*m/(b*h*h)).toFixed(2)+' MPa'];
});
if($('#section-check')){
 new MutationObserver(()=>$('#section-check').dispatchEvent(new Event('input'))).observe($('#arm-moment'),{childList:true});
}
calc('gearing',(rpm,driver,driven,tire)=>{
 const ratio=driven/driver,wheel=rpm/ratio;
 return [ratio.toFixed(2)+' ∶ 1',wheel.toFixed(0)+' rpm',(wheel*Math.PI*tire/1056).toFixed(1)+' mph'];
});
calc('fits',(allowance,shaft,hole)=>{
 const gap=allowance+hole-shaft;
 $('#fit-shaft').setAttribute('width',150+shaft*100);
 $('#fit-shaft').setAttribute('x',200-(150+shaft*100)/2);
 const offset=(150+100*(allowance+hole))/2;
 $('#fit-left').setAttribute('width',180-offset);
 $('#fit-right').setAttribute('x',200+offset);
 $('#fit-right').setAttribute('width',180-offset);
 $('#fit-shaft').setAttribute('fill',gap<-.00001?'#ab4124':'#21583f');
 return [(10+shaft).toFixed(2)+' mm',(10+allowance+hole).toFixed(2)+' mm',Math.abs(gap).toFixed(2)+' mm '+(Math.abs(gap)<.00001?'line fit':gap<0?'interference':'clearance')];
});
const paths=$('#branches');
if(paths){
 const choices=Array.from(paths.querySelectorAll('button'));
 function choose(i){
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  paths.querySelectorAll('[data-branch]').forEach(g=>g.hidden=+g.dataset.branch!==i);
  paths.querySelectorAll('svg [data-line]').forEach(g=>g.style.display=+g.dataset.line===i?'':'none');
 }
 choices.forEach((b,i)=>b.onclick=()=>choose(i));
 paths.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>choose(+el.dataset.pick));
 choose(0);
}
if($('#steer')){
 function steer(){
  const get=i=>{const v=+$(i).value-512;return Math.abs(v)<50?0:v};
  const x=get('#steer'),y=get('#throttle');
  const mix=n=>Math.sign(n)*Math.floor(Math.min(512,Math.abs(n))*255/512)/255;
  const l=mix(y+x),r=mix(y-x);
  let X=150,Y=92,a=0,path='M150 92';
  for(let i=0;i<72;i++){
   a+=(l-r)*.036;X+=Math.sin(a)*(l+r)*.54;Y-=Math.cos(a)*(l+r)*.54;
   path+=' L'+X.toFixed(2)+' '+Y.toFixed(2);
  }
  $('#pathline').setAttribute('d',path);
  $('#axle').setAttribute('transform','translate('+X+' '+Y+') rotate('+a*180/Math.PI+')');
  $('#maneuver').textContent=l===r?(l===0?'Stopped':l>0?'Straight ahead':'Straight back'):l===-r?'Pivot in place':l>r?'Right turn':'Left turn';
 }
 new MutationObserver(steer).observe($('.wheel strong'),{childList:true});
 $('.mixer').addEventListener('click',()=>requestAnimationFrame(steer));
 $('.pad').addEventListener('pointermove',()=>requestAnimationFrame(steer));
 $('.pad').addEventListener('pointerdown',()=>requestAnimationFrame(steer));steer();
}
})();
