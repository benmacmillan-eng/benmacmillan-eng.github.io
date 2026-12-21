'use strict';
const $ = id => document.getElementById(id);
const preview = location.protocol === 'file:';
// The portfolio path is public before the separate telemetry origin is ready.
const pending = ['benmacmillan.net','www.benmacmillan.net'].includes(location.hostname);
const api = 'https://api.benmacmillan.net/v1/';
const metrics = {temp:['Temperature','°F'],rh:['Humidity','%'],soil:['Soil moisture','%'],tank:['Water tank','%'],height:['Plant height',' cm']};
const stages = ['No tray','Germination','Growing','Harvested'];
const icon = name => `<img src="art/${name}-150.png" alt="">`;
const fmt = (k,v) => v == null ? '—' : Number(v).toFixed(['soil','tank'].includes(k)?0:1)+metrics[k][1];
const date = t => new Date(t*1000).toLocaleString();
const now = () => Math.floor(Date.now()/1000);
let range = '24h', rows = [], ticket = 0, busy = false;
$('demo').hidden = !preview;
function sample(t){
  const wave = Math.sin(t/13751);
  return {t,temp:73+wave*4,rh:58-wave*7,soil:71-(t%43200)/2500,tank:86-(t%86400)/3000,
    height:Math.max(0,8+(t-now())/86400),stage:2,days:8,light:true,fans:wave>0,pump:false,fault:0};
}
async function read(path){
  const response = await fetch(api+path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw Error();
  return response.json();
}
const colors={temp:'#bb5507',rh:'#007ba7',soil:'#438509',tank:'#146ac0',height:'#23845a'};
async function trends(){
  const end=now();
  try{
    const series=preview?Array.from({length:288},(_,i)=>sample(end-(287-i)*300)):await read('24h');
    for(const svg of document.querySelectorAll('#cards svg')){
      const k=svg.parentElement.dataset.key;
      const values=series.map(p=>p[k]).filter(Number.isFinite);
      if(!values.length) continue;
      const lo=Math.min(...values), hi=Math.max(...values);
      let path='',last=0;
      for(const p of series){
        if(!Number.isFinite(p[k])){last=0;continue}
        const x=148*(1-(end-p.t)/86400), y=hi===lo?12:22-19*(p[k]-lo)/(hi-lo);
        path+=(p.t-last>450?'M':'L')+x+' '+y;
        last=p.t;
      }
      svg.innerHTML=`<path d="${path}" stroke="${colors[k]}" fill="none" stroke-width="2"/>`;
    }
  }catch{/* Current values remain useful without historical samples. */}
}
function render(data){
  const stale = data && (now()-data.t>90 || data.t>now()+10);
  const s = stale ? null : data;
  const state = stale?'Stale reading':!s?'Offline':s.fault===1?'Air sensor fault':s.fault===2?'Heat lockout':'Connected';
  $('status').textContent = (preview?'Preview · ':'')+state;
  $('message').textContent = state+' · '+(!s?'Current values are hidden until a fresh sample arrives.':
    s.fault?'Check the local touchscreen for details.':Object.keys(metrics).filter(k=>s[k]==null).map(k=>metrics[k][0]+' unavailable.').join(' ')||'All five measurements are available.');
  $('status').className = s&&!s.fault?'good':'';
  if(s && !preview && !s.fault) $('status').textContent='Live · Connected';
  $('stamp').textContent = data?'Sampled '+date(data.t):'No current readings';
  const stage = s?.stage != null ? stages[s.stage]+(s.stage?' · '+s.days+' days elapsed':'') : 'Unavailable';
  $('stage').textContent = stage;
  $('progress').innerHTML = icon('calendar')+'<strong></strong><br>'+stages.slice(1).map((x,i)=>i+1===s?.stage?'<b>● '+x+'</b>':x).join(' → ');
  $('progress').querySelector('strong').textContent = stage;
  $('cards').innerHTML = Object.keys(metrics).slice(0,4).map(k=>
    `<button data-key="${k}" style="background-image:url(art/plot-${k}-150.png)">${icon('big-'+k)} ${metrics[k][0]}<b>${fmt(k,s?.[k])}</b><svg viewBox="0 0 148 25" aria-label="24 hour trend"></svg><small>${s?.[k]==null?'Unavailable':k==='soil'||k==='tank'?'Estimated':'Cabinet air'}</small></button>`).join('');
  if(s)trends();
  $('height').innerHTML = 'Plant height <b>'+fmt('height',s?.height)+'</b><small>View history ›</small>';
  $('devices').innerHTML = ['light','fans','pump'].map(k=>
    `<article>${icon(k==='light'&&s?.light===0?'big-unlit':'big-'+k)}<div>${k==='light'?'Grow light':k==='fans'?'Fans':'Pump'}<b>${!s?'—':s[k]==null?'Disabled':s[k]?'On':'Off'}</b></div></article>`).join('');
}
async function refresh(){
  if(pending){
    render(null);
    $('stamp').textContent='Pi not connected · Readings will appear after setup.';
    return;
  }
  if(busy)return;
  busy=true;
  try{
    const i = $('scenario').selectedIndex;
    const data = preview ? [sample(now()),null,{...sample(now()),temp:null,rh:null,fault:1},sample(now()-180)][i] : await read('latest');
    render(data);
  }catch{render(null)}
  busy=false;
  if(!$('history').hidden) loadHistory();
}
const periods = {'1h':[3600,30],'24h':[86400,300],'7d':[604800,3600],'90d':[7776000,86400]};
for(const [k,[label]] of Object.entries(metrics)) $('metric').add(new Option(label,k));
$('ranges').innerHTML = Object.keys(periods).map(r=>`<button data-range="${r}">${r}</button>`).join('');
async function loadHistory(){
  const id = ++ticket, [span,step] = periods[range];
  for(const b of $('ranges').children)b.classList.toggle('active',b.dataset.range===range);
  if(pending){
    draw();
    $('summary').textContent='History will appear once the Pi starts collecting readings.';
    return;
  }
  try{
    const end=now();
    if(preview && $('scenario').selectedIndex===1)throw Error();
    const data=preview?Array.from({length:Math.min(span,8*86400)/step},(_,i)=>sample(end-i*step)).reverse():await read(range);
    if(id!==ticket)return;
    rows=data;
    draw();
  }catch{if(id===ticket){rows=[]; draw(); $('summary').textContent='History unavailable while the API is offline.'}}
}
function inspect(){
  const p=rows[+$('cursor').value], k=$('metric').value;
  $('detail').textContent=p?date(p.t)+' · '+fmt(k,p[k]):'';
}
function draw(){
  const svg=$('plot'), k=$('metric').value, values=rows.map(p=>p[k]).filter(Number.isFinite);
  svg.innerHTML='';
  $('cursor').disabled=!values.length;
  $('cursor').max=Math.max(0,rows.length-1);
  $('cursor').value=$('cursor').max;
  inspect();
  if(!values.length){$('summary').textContent='No readings in this period.';return}
  const lo=Math.min(...values), hi=Math.max(...values), w=svg.clientWidth;
  const [span,step]=periods[range], end=now();
  $('summary').textContent=fmt(k,lo)+' – '+fmt(k,hi)+(preview||range==='1h'?' · Samples':' · Bucket averages');
  let marks='',line='',last=0;
  for(let j=0;j<=4;j++){
    if(hi===lo && j!==2) continue;
    const y=20+j*50;
    marks+=`<path stroke="#93becd" d="M58 ${y}H${w}"/><text y="${y+5}">${fmt(k,hi-j*(hi-lo)/4)}</text>`;
  }
  rows.forEach((p,i)=>{
    if(!Number.isFinite(p[k])){last=0;return}
    const x=58+(w-70)*(1-(end-p.t)/span), y=hi===lo?120:20+200*(hi-p[k])/(hi-lo);
    line+=(p.t-last>step*1.5?'M':'L')+x+' '+y;
    last=p.t;
    marks+=`<circle cx="${x}" cy="${y}" r="2.5"><title>${date(p.t)} · ${fmt(k,p[k])}</title></circle>`;
  });
  svg.innerHTML=`<g font-size="12" fill="#005189">${marks}<path d="${line}" fill="none" stroke="${colors[k]}" stroke-width="2"/><text x="58" y="248">${range} ago</text><text x="${w-33}" y="248">Now</text></g>`;
}
document.onclick=e=>{
  const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.range){range=b.dataset.range;loadHistory();return}
  if(b.dataset.key)$('metric').value=b.dataset.key;
  const view=b.dataset.view||'history';
  document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==view);
  document.querySelectorAll('nav button').forEach(t=>t.classList.toggle('active',t.dataset.view===view));
  if(view==='history')loadHistory();
};
$('scenario').onchange=refresh;
$('cursor').oninput=inspect;
$('metric').onchange=draw;
window.onresize=()=>{if(!$('history').hidden)draw()};
refresh();
if(!pending)setInterval(refresh,30000);
