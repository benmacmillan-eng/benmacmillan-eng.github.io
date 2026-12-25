/* Direct browser port of finalforprogramming.mlapp. Vehicle constants are from cardata.xlsx. */
(() => {
  'use strict';
  const CAR = { mass:1876, torque:403, redline:5500, idle:800, ratio:[0,2.84,1.55,1,0.7], final:3.27,
    radius:17*0.0254/2+0.235*0.55, area:0.85*1.989*1.481, cd:0.3, cylinders:8 };
  const DT=0.05, FINISH=26.82, MPH=2.236936, HISTORY_KEY='ben-p71-appdesigner-runs-v3';
  const ORIGINAL_RUNS=[[5.753318662635302,1],[6.010251736020102,1],[7.272106973668731,1],[8.284112422088414,1],[8.462836858788494,3],[8.493540760364741,1],[8.829846502271021,1],[9.067228798404733,1],[9.290496320460052,1],[9.50775572415246,1],[10.14196129685478,1],[11.29766123663629,1],[11.640597094797318,1],[11.808520675519311,1],[11.88280254915671,1],[12.202397096404473,1],[12.972106447258726,1],[13.852174506723188,2],[14.011081711403184,1],[14.274253487703525,3],[14.529052166152463,0],[16.501563240625007,1],[17.626102260155577,2],[18.55913980360604,1],[22.412211693155395,1],[30.435426792660767,1]];
  const gearText=n=>n===0?'N':String(n);
  const within=(n,min,max)=>Math.min(max,Math.max(min,n));
  const fresh=()=>({engineOn:false,gear:0,throttle:0,speed:0,rpm:0,needleRPM:0,trip:0,brake:false,timingRun:false,
    runTime:0,shifts:0,lastGear:0,shownTime:null,shownShifts:0,runs:ORIGINAL_RUNS.slice(),roadPosition:0});

  function getRPM(s,gear){
    if(gear===0) return CAR.idle+s.throttle*(CAR.redline-CAR.idle);
    const wheelRPM=s.speed/CAR.radius*60/(2*Math.PI);
    return Math.max(CAR.idle,wheelRPM*CAR.ratio[gear]*CAR.final);
  }
  function changeGear(s,gear){
    if(gear>0&&getRPM(s,gear)>CAR.redline) return false;
    if(s.timingRun&&gear>0&&gear!==s.lastGear){
      if(s.lastGear>0) s.shifts++;
      s.lastGear=gear;
    }
    s.gear=gear;
    return true;
  }
  function ignite(s){
    if(s.engineOn){
      s.engineOn=false;s.timingRun=false;s.speed=0;s.rpm=0;s.needleRPM=0;
    }else{
      s.engineOn=true;s.rpm=CAR.idle;s.needleRPM=CAR.idle;
    }
  }
  function updateDashboard(s){
    const delta=3800*DT;
    s.needleRPM=s.needleRPM<s.rpm?Math.min(s.needleRPM+delta,s.rpm):Math.max(s.needleRPM-delta,s.rpm);
  }
  function updateRun(s,prev){
    if(!s.timingRun) return false;
    let completed=false;
    if(s.speed>=FINISH){
      s.runTime+=(FINISH-prev)/(s.speed-prev)*DT;
      const at=s.runs.findIndex(row=>row[0]>s.runTime);
      if(!s.modified)s.runs.splice(at<0?s.runs.length:at,0,[s.runTime,s.shifts]);
      s.timingRun=false;completed=true;s.launch.sixty=s.runTime;
    }else if(s.speed===0&&s.throttle===0){
      s.timingRun=false;s.runTime=0;s.shifts=0;s.shownTime=null;s.shownShifts=0;
      return false;
    }else{
      s.runTime+=DT;
    }
    s.shownTime=s.runTime;s.shownShifts=s.shifts;
    return completed;
  }
  function step(s, road){
    if(!s.engineOn) return false;
    const old=s.speed;
    s.rpm=getRPM(s,s.gear);
    const drive=s.gear>0&&s.rpm<CAR.redline?s.throttle*CAR.torque*CAR.ratio[s.gear]*CAR.final/CAR.radius:0;
    const drag=0.5*1.2*CAR.cd*CAR.area*old**2;
    const rolling=0.012*CAR.mass*9.81;
    const brake=s.brake?0.8*CAR.mass*9.81:0;
    s.speed=Math.max(0,old+(drive-drag-rolling-brake)/CAR.mass*DT);
    s.acceleration=(s.speed-old)/DT;
    s.trip+=s.speed*DT;
    // A throttle input in neutral or against the brakes is not a launch.
    if(old===0 && s.speed>0){
      s.timingRun=true;s.runTime=0;s.shifts=0;s.lastGear=s.gear;
      s.launch={elapsed:0, distance:0, samples:[0], quarter:null, sixty:null};
    }
    s.forces=[drive,drag,rolling,brake];
    const lap=s.launch;
    if(lap && lap.quarter===null){
      const dx=(old+s.speed)*DT/2;
      if(lap.distance+dx>=402.336)lap.quarter=lap.elapsed+DT*(402.336-lap.distance)/dx;
      lap.distance+=dx;
      lap.elapsed+=DT;
      if(lap.samples.length<1201)lap.samples.push(s.speed*MPH);
      if(s.speed===0 && lap.sixty===null){s.launch=null;s.timingRun=false;s.shownTime=null;s.shownShifts=0}
    }
    s.rpm=getRPM(s,s.gear);
    updateDashboard(s);
    const complete=updateRun(s,old);
    if(road&&s.speed!==0){
      s.roadPosition=(s.roadPosition+s.speed*DT/12)%3;
      s.roadBlur=Math.min(1,s.speed/30+Math.max(0,(s.speed-old)/DT)/8);
    }
    return complete;
  }

  function gauge(tach){
    const top=tach?6000:140,tick=tach?250:5,mark=tach?1000:20;
    const angle=v=>225-270*v/top;
    const p=(a,r)=>{
      const t=a*Math.PI/180;return [130+r*Math.cos(t),130-r*Math.sin(t)].map(x=>x.toFixed(2));
    };
    const arc=(from,to,r,cls)=>'<path class="'+cls+'" d="M '+p(from,r).join(' ')+' A '+r+' '+r+' 0 '+(from-to>180?1:0)+' 1 '+p(to,r).join(' ')+'"/>';
    const label=(a,r,value,cls)=>{
      const [x,y]=p(a,r);return '<text class="'+cls+'" x="'+x+'" y="'+y+'">'+value+'</text>';
    };
    let marks='',numbers='';
    for(let v=0;v<=top;v+=tick){
      const a=angle(v),major=v%mark===0,medium=!tach&&v%10===0;
      const inner=major?82:medium?87:tach?91:93;
      marks+='<path class="p71-mark p71-mark-'+(major?'major':medium?'medium':'minor')+'" d="M '+p(a,inner).join(' ')+' L '+p(a,100).join(' ')+'"/>';
      if(major) numbers+=label(a,68,tach?v/1000:v,'p71-gauge-number');
    }
    let sub='';
    if(!tach) for(let km=40;km<=200;km+=40) sub+=label(angle(km/1.609344),48,km,'p71-km');
    return '<svg viewBox="0 0 260 260" aria-hidden="true" focusable="false"><circle class="p71-gauge-face" cx="130" cy="130" r="114.5"/>'+
      arc(225,-45,100,'p71-scale')+(tach?arc(angle(CAR.redline),-45,100,'p71-redline'):'')+marks+numbers+sub+
      label(-90,30,tach?'RPM':'MPH','p71-unit')+label(-90,47,tach?'x1000':'km/h',tach?'p71-tach-sub':'p71-km')+
      (tach?'':label(-90,67,'CERTIFIED CALIBRATION','p71-certified'))+
      '<path class="p71-needle" data-needle="'+(tach?'rpm':'speed')+'" d="M130 130 H210" transform="rotate(-225 130 130)"/>'+
      '<circle class="p71-hub" cx="130" cy="130" r="7"/></svg>';
  }

  function gaussian(){
    return Math.sqrt(-2*Math.log(Math.max(Number.MIN_VALUE,Math.random())))*Math.cos(2*Math.PI*Math.random());
  }
  function makeClips(){
    const fs=8000,n=80,levels=16;
    let peak=1;
    const raw=Array.from({length:levels},(_,k)=>{
      const rpm=CAR.idle+(CAR.redline-CAR.idle)*k/(levels-1);
      const f=rpm*CAR.cylinders/120, amplitude=0.2+0.8*rpm/CAR.redline;
      return Float32Array.from({length:fs},(_,i)=>{
        const w=2*Math.PI*f*i/fs, sample=amplitude*(Math.sin(w)+0.5*Math.sin(2*w)+0.3*Math.sin(3*w)+0.05*gaussian());
        peak=Math.max(peak,Math.abs(sample));return sample;
      });
    });
    return raw.map(clip=>{
      const out=new Float32Array((fs-n)*6);
      for(let i=0;i<fs-2*n;i++) out.fill(clip[i+n]/peak,i*6,i*6+6);
      for(let i=0;i<n;i++){
        const a=i/(n-1), sample=((1-a)*clip[fs-n+i]+a*clip[i])/peak;
        const j=(fs-2*n+i)*6;out.fill(sample,j,j+6);
      }
      return out;
    });
  }
  function closestClip(rpm){
    let best=0,diff=Math.abs(rpm-CAR.idle);
    for(let i=1;i<16;i++){
      const delta=Math.abs(rpm-(CAR.idle+(CAR.redline-CAR.idle)*i/15));
      if(delta<diff){diff=delta;best=i}
    }
    return best;
  }
  function audioPort(notify){
    let ac=null,clips=null,volume=null,enabled=false,active=false,where=0,level=0,target=0,next=0,limiter=false;
    let beep=null;const nodes=new Set();
    const stop=()=>{
      nodes.forEach(node=>{try{node.stop()}catch(_){}});
      nodes.clear();where=0;next=0;active=false;limiter=false;
    };
    function play(buffer,at){
      const node=ac.createBufferSource();node.buffer=buffer;node.connect(volume);nodes.add(node);
      node.onended=()=>{nodes.delete(node);node.disconnect()};node.start(at);
    }
    function engineBeep(){
      if(!beep){
        beep=ac.createBuffer(2,4800,48000);
        const left=beep.getChannelData(0),right=beep.getChannelData(1);
        for(let i=0;i<800;i++){
          const val=0.16*Math.sin(2*Math.PI*900*i/8000)*Math.sin(Math.PI*i/799)**2;
          left.fill(val,i*6,i*6+6);right.fill(val,i*6,i*6+6);
        }
      }
      play(beep,ac.currentTime);
    }
    return {
      on(rpm){
        enabled=true;
        try{
          if(!ac){
            const Audio=window.AudioContext||window.webkitAudioContext;
            if(!Audio) throw Error('Audio not supported');
            ac=new Audio();
            volume=ac.createGain();volume.gain.value=0.24;volume.connect(ac.destination);
            clips=makeClips();
          }
          if(ac.state==='suspended') ac.resume().catch(()=>notify('Sound could not start in this browser.'));
          this.update(rpm);
        }catch(_){enabled=false;notify('Sound is not available in this browser. The simulator still runs.')}
        return enabled;
      },
      off(){enabled=false;stop()},
      dispose(){enabled=false;stop();if(ac) ac.close().catch(()=>{})},
      update(rpm){
        if(!enabled||!ac||!rpm){if(active)stop();return}
        target=closestClip(rpm);
        if(ac.state!=='running')return;
        if(!active){active=true;level=target;next=ac.currentTime+0.015}
        if(next<ac.currentTime) next=ac.currentTime+0.01;
        if(rpm>=CAR.redline&&!limiter){engineBeep();limiter=true}
        else if(rpm<0.95*CAR.redline) limiter=false;
        while(next<ac.currentTime+0.085){
          const buffer=ac.createBuffer(1,2400,48000),out=buffer.getChannelData(0),clip=clips[target],old=clips[level];
          for(let i=0;i<2400;i++){
            const at=(where+i)%clip.length;
            if(target!==level&&i<480){const mix=i/479;out[i]=(1-mix)*old[at]+mix*clip[at]}
            else out[i]=clip[at];
          }
          play(buffer,next);next+=DT;where=(where+2400)%clip.length;level=target;
        }
      }
    };
  }

  function zoomStack(frame){
    const W=frame.width||frame.naturalWidth,H=frame.height||frame.naturalHeight;
    const blur=Object.assign(document.createElement('canvas'),{width:W,height:H}),ctx=blur.getContext('2d');
    for(let i=0;i<16;i++){
      const zoom=1+0.9*i/15;ctx.globalAlpha=1/(i+1);
      ctx.drawImage(frame,0.54*W*(1-zoom),0.33*H*(1-zoom),W*zoom,H*zoom);
    }
    return blur;
  }
  function makeRoadFrames(canvas){
    const W=canvas.width,H=canvas.height,sharp=[],blurred=[];
    const newCanvas=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
    function shape(ctx,color,points){
      ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    for(let i=0;i<3;i++){
      const frame=newCanvas(),ctx=frame.getContext('2d'),v=4*Math.sin(i*2*Math.PI/3);
      const sky=ctx.createLinearGradient(0,0,0,H*0.62);sky.addColorStop(0,'#89aec1');sky.addColorStop(1,'#e0d9bc');
      ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
      shape(ctx,'#627869',[[0,45],[41,33],[91,51],[146,29],[225,51],[272,30],[344,53],[402,36],[W,43],[W,85],[0,85]]);
      shape(ctx,'#66764b',[[0,60],[W,60],[W,H],[0,H]]);
      const vp=W*0.54+v,horizon=H*0.33;
      shape(ctx,'#4a4c48',[[vp-11,horizon],[vp+12,horizon],[W*1.11,H],[-W*0.03,H]]);
      const line=(a,b,c,d,col,width)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke()};
      line(vp-11,horizon,-12,H,'#b5ae90',3);line(vp+12,horizon,W*1.11,H,'#b5ae90',3);
      for(let j=0;j<6;j++){
        const phase=i/3,jitter=((j+phase)/6)**2;
        const y=horizon+jitter*(H-horizon),len=1+12*jitter;
        line(vp+jitter*2,y,vp+jitter*2,y+len,'#e6d995',0.5+2.5*jitter);
      }
      for(let j=1;j<12;j++){
        const phase=(j-0.5+i*0.22)/12,scale=phase**2, y=horizon+scale*(H-horizon);
        for(const side of [-1,1]){
          const x=vp+side*scale*(W/2.1+((j*43)%42)),height=6+65*scale;
          line(x,y,x,y-height*0.39,'#574838',0.7+3*scale);
          shape(ctx,j%2?'#405136':'#4c5c3b',[[x-height*0.23,y-height*0.22],[x,y-height],[x+height*0.23,y-height*0.22]]);
        }
      }
      sharp.push(frame);
      blurred.push(zoomStack(frame));
    }
    return {sharp,blurred};
  }
  function drawRoad(canvas,frames,s){
    const ctx=canvas.getContext('2d'), first=Math.floor(s.roadPosition), next=(first+1)%3;
    const blend=s.roadPosition-first,blur=s.roadBlur||0;
    const items=[frames.sharp[first],frames.sharp[next],frames.blurred[first],frames.blurred[next]];
    const weights=[(1-blur)*(1-blend),(1-blur)*blend,blur*(1-blend),blur*blend];
    let accumulated=0;
    items.forEach((frame,i)=>{
      accumulated+=weights[i];
      if(weights[i]===0) return;
      const w=frame.width||frame.naturalWidth,h=frame.height||frame.naturalHeight;
      const crop=Math.min(h,w*107/355), top=Math.max(0,Math.min(h-crop,0.42*h-crop/2));
      ctx.globalAlpha=weights[i]/accumulated;
      ctx.drawImage(frame,0,top,w,crop,0,0,canvas.width,canvas.height);
    });
    ctx.globalAlpha=1;
  }

  const slot=(cls,x,y,w,h,inner)=>'<div class="p71-slot '+cls+'" style="--x:'+x+';--y:'+y+';--w:'+w+';--h:'+h+'">'+inner+'</div>';
  function template(){
    const selector=[0,1,2,3,4].map(gear=>{
      const rad=(-135+gear*67.5)*Math.PI/180;
      const x=(50+43*Math.sin(rad)).toFixed(1),y=(50-43*Math.cos(rad)).toFixed(1);
      return '<button type="button" style="--gx:'+x+'%;--gy:'+y+'%" data-gear="'+gear+'" aria-label="'+(gear===0?'Neutral':'Gear '+gear)+'" aria-pressed="'+(gear===0)+'">'+gearText(gear)+'</button>';
    }).join('');
    return '<div class="p71-console">'+
      slot('p71-tach',30,14,220,220,gauge(true))+
      slot('p71-mph',269,14,220,220,gauge(false))+
      slot('p71-sound',500,20,124,58,'<label><span>Off</span><input type="checkbox" data-control="sound" role="switch" aria-label="Sound"><span>On</span></label><span class="p71-under">Sound</span>')+
      slot('p71-engine',502,83,123,96,'<button type="button" data-control="ignition">Start Engine</button><p data-text="engine">Engine off</p>')+
      slot('p71-speed-readout',24,247,124,37,'<p data-text="kmh">Speed km/h: 0.0</p><p data-text="mph">Speed mph: 0.0</p>')+
      slot('p71-trip',140,252,146,28,'<p data-text="trip">Trip distance: 0.00 km</p>')+
      slot('p71-current-gear',271,253,135,26,'<p data-text="gear">Current gear: N</p>')+
      slot('p71-shift',509,230,98,32,'<span>SHIFT</span><i data-lamp="off" role="img" aria-label="Shift light off"></i>')+
      slot('p71-time',24,294,156,25,'<p data-text="zero">0-60: ready</p>')+
      slot('p71-shifts',179,302,126,25,'<p data-text="shifts">Run shifts: 0</p>')+
      slot('p71-reset',29,345,89,30,'<button type="button" data-control="reset">Reset trip</button>')+
      slot('p71-road-toggle',311,298,100,29,'<button type="button" data-control="road" aria-pressed="false">Road View</button>')+
      slot('p71-table',1,380,354,99,'<div class="p71-history" tabindex="0" aria-label="Saved simulated run history"><table><thead><tr><th scope="col">Time (s)</th><th scope="col">Shifts</th></tr></thead><tbody></tbody></table></div><canvas width="480" height="132" hidden aria-label="Illustrated moving road"></canvas>')+
      slot('p71-throttle',411,267,86,185,'<label><span class="p71-throttle-body"><input title="Throttle" aria-label="Throttle percentage" type="range" value="0" step="1" min="0" max="100" data-control="throttle"><span class="p71-intervals" aria-hidden="true"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></span></span><span class="p71-under" data-text="throttle">Throttle: 0%</span></label>')+
      slot('p71-gear',508,274,105,104,'<div class="p71-knob" role="group" aria-label="Gear selector"><span class="p71-knob-face"><i></i></span>'+selector+'</div><span class="p71-under">gear select:</span>')+
      slot('p71-brake',502,400,101,31,'<button type="button" data-control="brake" aria-pressed="false">BRAKE</button>')+
      '</div><div class="p71-help"><p><strong>Quick start:</strong> Start Engine → select 1 → move the throttle up. At the yellow shift light, select 2. BRAKE toggles on and off.</p><p role="status" data-text="status"></p></div>';
  }

  function init(root){
    if(root.dataset.dashboardReady)return;
    root.dataset.dashboardReady='true';root.classList.add('p71-demo');root.innerHTML=template();
    const s=fresh(), get=(key)=>root.querySelector('[data-text="'+key+'"]');
    const control=(name)=>root.querySelector('[data-control="'+name+'"]');
    const controls={sound:control('sound'),ignition:control('ignition'),brake:control('brake'),road:control('road'),reset:control('reset'),throttle:control('throttle')};
    const gearButtons=[...root.querySelectorAll('[data-gear]')], knob=root.querySelector('.p71-knob-face');
    const tach=root.querySelector('[data-needle="rpm"]'),speedo=root.querySelector('[data-needle="speed"]');
    const lamp=root.querySelector('[data-lamp]'),canvas=root.querySelector('canvas'),history=root.querySelector('.p71-history');
    const results=root.querySelector('tbody');
    const screen=(key,text)=>{const el=get(key);if(el.textContent!==text)el.textContent=text};
    const setStatus=(text)=>screen('status',text);
    const audio=audioPort(setStatus);
    let frames=null,timer=null,roadOn=false;
    try{
      const saved=JSON.parse(localStorage.getItem(HISTORY_KEY)||'null');
      if(Array.isArray(saved)&&saved.length&&saved.every(row=>Array.isArray(row)&&row.length===2&&row.every(v=>Number.isFinite(v)&&v>=0))) s.runs=saved;
    }catch(_){}
    function populateRuns(){
      // In the desktop app these persist to runs.xlsx; the original rows seed browser storage.
      results.innerHTML=s.runs.map(([seconds, shifts])=>'<tr><td>'+seconds.toFixed(2)+'</td><td>'+shifts+'</td></tr>').join('');
    }
    function sync(){
      const mph=s.speed*MPH;
      tach.setAttribute('transform','rotate('+(-225+270*Math.min(s.needleRPM/6000,1)).toFixed(3)+' 130 130)');
      speedo.setAttribute('transform','rotate('+(-225+270*Math.min(mph/140,1)).toFixed(3)+' 130 130)');
      screen('kmh','Speed km/h: '+(s.speed*3.6).toFixed(1));
      screen('mph','Speed mph: '+mph.toFixed(1));
      screen('trip','Trip distance: '+(s.trip/1000).toFixed(2)+' km');
      screen('gear','Current gear: '+gearText(s.gear));
      screen('engine',s.engineOn?'Engine running':'Engine off');
      screen('zero',s.shownTime===null?'0-60: ready':'0-60: '+s.shownTime.toFixed(2)+' s');
      screen('shifts','Run shifts: '+s.shownShifts);
      screen('throttle','Throttle: '+Math.round(100*s.throttle)+'%');
      controls.ignition.textContent=s.engineOn?'Stop Engine':'Start Engine';
      const light=s.rpm>=CAR.redline?'red':s.rpm>CAR.redline*0.85?'yellow':'off';
      lamp.dataset.lamp=light;lamp.setAttribute('aria-label',light==='red'?'Red shift light: redline':light==='yellow'?'Yellow shift light: shift soon':'Shift light off');
      knob.style.setProperty('--ga',(-135+s.gear*67.5)+'deg');
      gearButtons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===s.gear))});
    }
    const renderRoad=()=>{
      if(!roadOn) return;
      if(!frames) frames=makeRoadFrames(canvas);
      drawRoad(canvas,frames,s);
    };
    function clearLoop(){if(timer!==null){clearInterval(timer);timer=null}}
    const panel=root.closest('.drive-box'),expand=panel.querySelector('.drive-max');
    function full(active){
      panel.classList.toggle('zoomed',active);
      document.documentElement.classList.toggle('drive-open',active);
      expand.textContent=active?'Exit fullscreen':'Fullscreen';
      if(active)panel.scrollTop=0;
    }
    expand.addEventListener('click',async()=>{
      if(document.fullscreenElement===panel){await document.exitFullscreen();return}
      if(panel.classList.contains('zoomed')){full(false);return}
      if(document.fullscreenEnabled){
        try{await panel.requestFullscreen();return}catch(_){}
      }
      full(true);
    });
    document.addEventListener('fullscreenchange',()=>full(document.fullscreenElement===panel));
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&panel.classList.contains('zoomed')&&!document.fullscreenElement)full(false);
    });
    const points=[],line=panel.querySelector('#acc-trace'),acc=panel.querySelector('#drive-acc');
    function trace(value){
      points.push(value);
      if(points.length>201)points.shift();
      line.setAttribute('points',points.map((a,i)=>
        (534-(points.length-1-i)*494/200).toFixed(2)+','+(44-5*within(a,-12,6)).toFixed(2)
      ).join(' '));
      acc.textContent=value.toFixed(2)+' m/s²';
    }
    const lab=panel.querySelector('.dynamics'), inputs=Array.from(lab.querySelectorAll('input'));
    const original={...CAR,ratio:CAR.ratio.slice()};
    let saved=null;
    const format=t=>t==null?'—':t.toFixed(2)+' s';
    function curve(samples){
      if(!samples)return '';
      return samples.map((mph,i)=>(i*DT*10).toFixed(1)+','+(140-Math.min(140,mph)).toFixed(1)).join(' ');
    }
    function instruments(){
      const lap=s.launch;
      lab.querySelector('.run-now').setAttribute('points',curve(lap?.samples));
      lab.querySelector('.quarter').textContent=format(lap?.quarter);
      lab.querySelector('.sixty').textContent=format(lap?.sixty);
      lab.querySelector('.remember').disabled=!lap || lap.samples.length<2;
      lab.querySelectorAll('.force').forEach((el,i)=>el.textContent=Math.round(s.forces?.[i]||0)+' N');
      lab.querySelector('.msp').textContent=lap?.sixty!=null?
        (Math.abs(lap.sixty-9.01).toFixed(2)+' s '+(lap.sixty<9.01?'quicker':'slower')+' than the reference run average.'):'Complete a 0–60 run to compare times.';
    }
    function settings(){
      inputs.forEach(el=>{
        el.previousElementSibling.value=el.value;
        if(el.dataset.key==='ratio')CAR.ratio[+el.dataset.gear]=+el.value;
        else CAR[el.dataset.key]=+el.value;
      });
    }
    inputs.forEach(el=>el.addEventListener('input',settings));
    const defaults=lab.querySelector('.factory');
    defaults.addEventListener('click',()=>{
      for(const el of inputs)el.value=el.dataset.key==='ratio'?original.ratio[el.dataset.gear]:original[el.dataset.key];
      settings();
    });
    lab.querySelector('.remember').onclick=()=>{
      if(!s.launch)return;
      saved=s.launch.samples.slice();
      lab.querySelector('.run-saved').setAttribute('points',curve(saved));
      lab.querySelector('.previous').textContent='Saved · '+s.tune+' · 0–60 '+format(s.launch.sixty)+' · ¼ mile '+format(s.launch.quarter);
    };
    lab.querySelector('.forget').onclick=()=>{
      saved=null;lab.querySelector('.run-saved').setAttribute('points','');
      lab.querySelector('.previous').textContent='No saved run.';
    };
    const resetHistory=lab.querySelector('.reset-history');
    if(resetHistory)resetHistory.onclick=()=>{
      s.runs=ORIGINAL_RUNS.slice();
      try{localStorage.removeItem(HISTORY_KEY)}catch(_){}
      populateRuns();
      setStatus('Run history reset to the original 26 simulated runs.');
    };
    settings();instruments();
    function tick(){
      if(!root.isConnected){clearLoop();audio.dispose();views.delete(root);return}
      if(step(s,roadOn)){
        populateRuns();
        try{localStorage.setItem(HISTORY_KEY,JSON.stringify(s.runs))}catch(_){}
        setStatus('0–60: '+s.shownTime.toFixed(2)+' s, '+s.shownShifts+(s.shownShifts===1?' shift.':' shifts.'));
      }
      instruments();trace(s.acceleration);sync();renderRoad();audio.update(s.rpm);
    }
    const dispose=()=>{clearLoop();audio.dispose()};
    views.set(root,dispose);
    controls.ignition.addEventListener('click',()=>{
      ignite(s);setStatus('');
      inputs.forEach(el=>el.disabled=s.engineOn);defaults.disabled=s.engineOn;
      if(s.engineOn){
        s.launch=null;s.shownTime=null;s.shownShifts=0;s.forces=null;
        s.throttle=0;controls.throttle.value=0;s.gear=0;s.brake=false;
        controls.brake.textContent='BRAKE';controls.brake.setAttribute('aria-pressed','false');
        s.modified=inputs.some(el=>+el.value!==+el.defaultValue);
        s.tune=CAR.mass+' kg, '+CAR.torque+' N·m, Cd '+CAR.cd+', final '+CAR.final+', gears '+CAR.ratio.slice(1).join(' / ');
      }else{s.forces=null}
      instruments();points.length=0;trace(0);
      if(s.engineOn){
        if(controls.sound.checked){controls.sound.checked=audio.on(s.rpm)}
        timer=setInterval(tick,DT*1000);
      }else{clearLoop();audio.update(0)}
      sync();
    });
    controls.sound.addEventListener('change',()=>{if(controls.sound.checked)controls.sound.checked=audio.on(s.rpm);else audio.off()});
    controls.throttle.addEventListener('input',()=>{s.throttle=Number(controls.throttle.value)/100;screen('throttle','Throttle: '+Math.round(100*s.throttle)+'%')});
    function select(newGear){
      if(!changeGear(s,newGear)){setStatus('Shift refused: that gear would exceed redline.');return}
      setStatus('');sync();
    }
    gearButtons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
    root.querySelector('.p71-knob').addEventListener('keydown',event=>{
      const direction=['ArrowRight','ArrowUp'].includes(event.key)?1:['ArrowLeft','ArrowDown'].includes(event.key)?-1:0;
      if(direction){event.preventDefault();select(within(s.gear+direction,0,4));gearButtons[s.gear].focus()}
    });
    controls.brake.addEventListener('click',()=>{s.brake=!s.brake;controls.brake.setAttribute('aria-pressed',String(s.brake));controls.brake.textContent=s.brake?'Brake on':'BRAKE'});
    controls.reset.addEventListener('click',()=>{s.trip=0;screen('trip','Trip distance: 0.00 km')});
    controls.road.addEventListener('click',()=>{roadOn=!roadOn;controls.road.setAttribute('aria-pressed',String(roadOn));history.hidden=roadOn;canvas.hidden=!roadOn;renderRoad()});
    populateRuns();sync();
  }

  const views=new Map();
  function initAll(){
    for(const [root,dispose] of views){if(!root.isConnected){dispose();views.delete(root)}}
    document.querySelectorAll('[data-dashboard-demo]').forEach(init);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAll,{once:true});else initAll();
  document.addEventListener('portfolio:render',initAll);
})();
