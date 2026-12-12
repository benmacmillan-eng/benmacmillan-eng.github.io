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
      s.runs.splice(at<0?s.runs.length:at,0,[s.runTime,s.shifts]);
      s.timingRun=false;completed=true;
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
    if(old===0&&s.throttle>0&&!s.timingRun){
      s.timingRun=true;s.runTime=0;s.shifts=0;s.lastGear=s.gear;
    }
    s.rpm=getRPM(s,s.gear);
    const drive=s.gear>0&&s.rpm<CAR.redline?s.throttle*CAR.torque*CAR.ratio[s.gear]*CAR.final/CAR.radius:0;
    const drag=0.5*1.2*CAR.cd*CAR.area*old**2;
    const rolling=0.012*CAR.mass*9.81;
    const brake=s.brake?0.8*CAR.mass*9.81:0;
    s.speed=Math.max(0,old+(drive-drag-rolling-brake)/CAR.mass*DT);
    s.trip+=s.speed*DT;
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

  // Private portfolio review only: the three user-supplied game frames from the submitted MATLAB app.
  // Before placing this port on a public site, remove these frames (set PRIVATE_ROAD to []) unless rights to redistribute them are confirmed.
  const PRIVATE_ROAD=["data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,UklGRsImAABXRUJQVlA4ILYmAAAwSAGdASpeAvYBPolCm0qlKqwppVNqMYARCWdL0ncj73SMPdnXQNde7FgwQnvTb7Kxzg02MyW31OctF6f5LvnOfl5znj/Acg9els6zqi+k6O7DNuUqqoGQJJQfnIO29RG+vWHjZKyYQ7DqLfZlLveUa6xTWgb1KQl86tWZJ2wXnvn6gHh8tQRag2Td/vjeGSJCy5Bo23wKEBZYxGbQ63Nj9uagHtu8VFHDBxKcA6nSWD1RYFBY0rOqKU7bYaoXAX4P1cmypXA546kINpv4Xb68SZtWa6RUMAfBnjnwLJRJGPpyPwSW5EmNrfDQZvWfCMyGWfqNDuiLjbCxN9Sv9hkESVtHEKZxzMxgt9Jqbh5ODo7ZPBQeZGOeuckPs+VMAJvdfqeGwpTeA0rViLXbKST6xP1zOOkk80HWB0svyvAnpBxdrI/qlbtUmh3ZVj3N4pHjwAESmvH8FU8+YbkhOkMVecHDK2g7jQ3ZDC7SNV8U5c4O9DIlR2NwwzJq4alVaXG9l50DVTwCbqbwybCR7BhLQB7OhP9cQIX+0pISv+Foj/vS21CqIwZZDnDL0laxs/YgFtnNhhNaNzMCU28fJQTkoG4cdw+8l5a7a9iZwDmnvl2OqTYieVCRzV+O3zm50jwHjRHjFVQzikyJRzekjIDvc0kKm5+MB7ayrygN2HhcnHIpDblNx/c107jL88ytC8D/KFF6VjDgMPNwjk3eBdOZZ6+hrYEb4WrfONFjtQ8iJXjqTLAsa5HAfrZnX4MLbaCgL2IFzdh0RhxgTzEm8ebe1p29NfezHqSazO3JoGVUipHYPOQyOiXQ/+Dqud0dMfzfkAUv4eGCUQoDjVhp40zszCjtO6GKcWC1fmzKv/yfLs8TC/RfR7Wi5Ht6h9EYS0utCMZIKZ1iRIp/y6J5hEOgkYYJ28OOGjNN4MzmkMKwDCB2NJjIItr3BDD1jvzGkrGhKzJH6UwOgWWXKHgks2QtYFAVOqp13584OoTu6KP579v4BNWc8j7RsHHyKwklx05Pgc3nnWq1QbUbPEh391sfq9MAnBGE0SLsEHIkE8LhggjtechqVV29VQVzgpk1/D6mbcTQsuayZtpLCXCrjgP0/Zcc2rGQ4P5aLOzLk0gvYoIEQFU5PJbsE3ZMfTfQEaF/dK8xyNuCCbQElMNUI3fs1sw1+rtRMuDfdebL1KUSJ0b6PA1gR0B9HXa+FOzV01QKX2gXQgyTfmsh8yRmbxnHZ2D409/yA0VwE0rpIn39xskTqjn9W+a/kg6gMYJ+7yzSGN6B8NyNCAh2uAWAj+N7hHnV1R9Ey1R2LCB85fkw3ziRvfa8pceFG/mlTLKF4gjMtuVz71X9c7SXg+1LWJOJEvgWfn80MBCy3xD+spuQVvSfOiZmroslF26T764g0H60eCZMgDmZdoH96JTU9/WhNe3IIqedKrnhGXwMhGFiX7m+RDsKcHvKulGWggv8YTOftqBAPxtaHgAmlokrm5eVGX2Qkq2HbKZxOUSD/G0HbcJNf4GGGPTskf1FZs8ZWIpR4YVFEfAaVztxQjW3kvTVakRo//Ln544acLOrS3CA5YQi0MBf2W6854le5Qi8q53C24lvd/ez9euWPX8XFnYJZNsDt9b+U7v74n8LAUeA7uiro1MF/fDZfe0YPt723Uf0hhgmPAV0iG0Robky9NiS2yGKdG4Z1BhCoCbkecw5+y0RyRFm+1B/XAaQ+Kgqp2PNCIgQXLaUlYjGKCI/oyrwO66NF0yJVGsxVc/3/pZ2Ni1tEmwrfmjGhVMJTcMN2FqZHD/pHINIUwqkwvYuMNhV+V4uv12/o6b7lT4ixWBrgXQ9V8HrVejuqcNlmjBXUykbuhs2/AJloOi2gKHFHTJEynhmP//ZTUKgCmvxrg02P9hgFrOpow+vQwHEIXHGRnTKV3ttMeIi8QPBSmCjY0GEcrPnlEdQcac/NFsz7VWBViMl4K9UeiKAUpcB7BxvO74sLA6i36lU9vLbw0tklT5J7KfyEjdsi56V3YeIXCSJPm+vSfu1fyov0N/l4g1prramKavr5dO+gXG+MG/xQGGMZxmucpcG/PkI01zQnK305oWvfkaaw59deSt4AZqEwHAk2/iXpKtFjgaYdi6wq6QMaVWFH1R+jCw32IcJSRs750XOsowmfXdovJFatb9fQYou5MGTDizPvxlHA55wZiW2hrC8mD8RhpUSD1S3UzRoawZ6gzid7Mf2vQpxwvwX1+s5yZsG534+RnraRBacwzquNujmogpdxts9qrEFeOyWWY7oZRm7NVhWE3Glz8CVA3lNxTD0DCkZ+NYoyHuMINxRECY4PijLbE6nBbVcFyh1IR8fxBsNHedj7Y3H/X4W1QQYLKzvC3WzfxAeld1KLKBTdQmwgVxPnoVpESqjEdkbKkpPzx/8qx3KvMZKfQ3HKGTgTog6nxKO/z9B1UjIPbOISp4tJG6wqk5ryrYwQsNLsK62rdIt7y/XgNCFQEvD1v77+5ySXq6NaDqIS++bF2zHgOCz2b9AUfRit/NczuTVKTjq1U92G8SZ2G4L3U7INYvvf/DnNVA3CsY5cGAFOq97VVHf657K4F3PSgIG9qxAAhja6RDS5CI7ToJIWmDbAo+XE4/Rm8K1xsextnO68knuHqJjIkdhlHqBoHLWCq1VdH7LeCRNRPnHLCBIRKuvwESx89nFzD2MIK+k3kegEX4FYUIu4Y8Olz1eTCG8qUH5FEjiwC1dBJ4dTLwNjLr/GDkbtALs47gcl/eKHBWG4JT4xLJqvVYih0zkZU7VaIAiNWC6RPj+nGaCsAw688cSquFUZqaetem0HxrgkH8wmuWjID+TyDU7c8cbHt6Yi62B8vj1+bOg1hkbZCzFjnN76+TRmarSDHn0Lg/n1JfF0i3aayepYzTLyctWO0hqm2fA3DWIylIAwwVR9kLQ9j6EuZw2tXs/pDSntukmSJOo8vqpHhzbo0cFTf/msTU99WfTArDK967GhOjhwUnt20/Icg2ayd7GlJw1PexMo5uXrIsm4l0AvB2e4LtrpOk4X5zFPovBojN9jsi1L1CVw/cYTkfCKQpQLQ+lBDobx+hbP5aymI0FxmEhYuGLs2UqrB0B3lUQG+rUE6ecg0XYy/khQvT7RlfmX8z56JYPcSEj12OUICB/4/8E2XxiLKApPDSSHU2YJjn1S5w9AKjs0kmNZiA2s29JPU/ASNlDwVJJVO1z5MG1ynKWOrnU9mldRdYRjA9WY08U4Hf1XrKQ+M/q8hrzhWSSZm1ZckUqzSj+evsNTcDEJnjfgl6O2zGmvo2imN0MVNZRZorf8zTyvwsx9ZpB5MxhH00KyjSCr/eXvuPw2X9/9lkhEeH8jP2PYyjNVfgZEFcbL3ERoOGYrUtCm5Win8JnQo1IKqIKzltvcWpetyvAB0wHSSCZkMBXIJiTbBQQOP5TGUe+9CDUqxbyR69Ge15/vscTxRVrcETu3FikEp6lJdqUo2jHMP7ag1D8mwB8ovlbVpunSgAA/uyr15sxlTW5uZbe39jIOXyqofNcEwZ6wVmwoYJKFcSlO6kJeuARFCp3ojMtAsRNxB8E5Hp0eS/xfHpDNhy964gW6LmqT5r73h3g5drblrj8lcGjWo/9pipuKvtHGxm9fzsH8QudOkshNbG85vzkgauy27vib5Ct1HcSfFHE6QTZ8XKUsQi6C1ch3mPLrdmuxDEYcD8lpYAjHIWIVvVwvE2/TdvqmTe5T0sN7qz2ZZXAE/tus3KgIic4j+gRVOyhl/li3lmHhtB44zbg5gUa+OEQGekMpDq4ELVFJb7uIgqHl0J7O326wwXelzyyXLI6/HLYAviA+x0JJHnvPJJmn9uEbjE7JFNZYvYziOT6vZFlM3KTpBNt7TAUpMtpc03fV2Bw/mnGgZnM1BMROrMwQzpYPCg7JO6yQ7ypLjYzm/+iHCrnn6ekaCjIJY4Ks4MFDUFNFGHDz1wJtwK6JekXxMp/FJ4AEZXbtfrPPKVw2sef/xfomqD2wGSoPVTC9oElk/QWIVtcFENcxTV25aD/ezACvqUdfwoLP5aeryfZPOQhPYFAv7WNTeAt3+a4HC9F7qYQL32DftuI3Qto5VkRB+uAJ6MZzMQtMbPwqvIZ3Uho7p6yrQIE7SytrSuSc7ARTwg6B1aQhI1Ze9Tr+7HP3wkW7oqh3Sk4s4rGkq2t5R79CBK4LP0U9Fjn1N3+LgLZQ7pRrRpTrSMUXc6JUBqzqO+zlB5PLoAcL67xLvPmRWwyilyN2TNZ55KapEYwcF8YBXB3ybHUcEIKoim9PzZtKXsXWwmmA98b9jHOxrJs1a3CcmLwq681hX6uw1TJ+m9ttS/PUHSKkhYzN3knFCFw4A36nnr9DcrX1IpGKOAma9baolKfxDn3pEhNeHkxlg9AqoVa1GJi7vSK15nzhUvjk3LAGb/NPyY6SMf6nOXXlflUuIumCKYhYT5ziPnzyWmKUUHtIbssDcC3tC/XyZEeF7eM/voGWPEIjhKJn+hTcATd2UvsWGjsgcy0QT5prXBIEuXrmBzAyhFCHplXdCuUeQjlJ7WhaSAiPhLB5o0NC9Q1REvg006a8EMac5RbiN7zS511UDVr2bFPDbI37Fmu/646BWCjYDGUZUUvIkH7QAdQ+7kcDzvWZAkv07N3b0qnfpw4tpqy54AB3L+d4qhtnkYq4qkq/fLDbPwB/c6CpHI5rpo/v6rxDo6DdcwdjzjJFF8TSuFAd5wMRuCbtF9PqGwo7mQbBikNi8x8dH2PtH+GhlQVCVDgPc1WmO7ryLiDzA8Hilj/7XGmfNp9azkDmOwiO6zYRRT8UeclNmKOVEw7/2w341lW9sBiJMf5F0JC/XpLFw5y3sMPDJGyq5GvsDR+SPrh73nT7V5t8nHNVVugxMlNr5fMwfV2itQDOHCq8Zn23eaM/ASdIvNSD3/nV6JYFQP1KeyoiZf3dywmLsTBN8sY8UDCCXE+EtpNOPQDNsdXOZ/28JzmLg93x4WfmO7vziEKpsOHhB7FKvCsRlEBi86z9sktZJuChkO52n91d7HjQtJb/lrg4TUDRaHXojxV0ed60bpDMY62YPstVyg1oDIxVZzXiZkKS6i9fiJPVJRufN6bZyovChT1JTdUCOTx4FxOQD8iODMMHK+GU09w3AAAgBknW4wm5IZIt+Mu3sI8gsZRMLFK2SY1B1em3AIrTf8XIfiJAc6bjTQWXJw5sfkz0rfYmfEp4fueEQPwE3ulQrnb+GQAgCk2fkrzhkg9cZcaEYBwXAix67kYoomLiQjnNzI1JYM+VqpG5akWeq+Wy7GzCrx3tVUidE0takDZ4AZ9kfWxydpq6nUHZ/2wXNvzud5+X8peRBhOLgwvwXldDeto1tJPSQsaT/mhmWnNos+FxACYOEGICPztJrgrieHvjN8EWStLVZ0RtGJShgi0ppvifwcP2Qi9Dbh6ZrstFT2oI8p/7HECrZ+RABpyMkYft+zVqgNG6F96kUHEVm39K73tr0DDjC8FUCYe9GfqAhAlDJkPL7/RMnX1rXvSS+7+SE7qLQWdkkggoHhBppL00ux+VDy2qYXOhuJWPYhMPbt1O34PaQOpqWUVDQb6/nS9Y6fRvN80GMy/fYpsKSJWJakkiYsNsuS9kttIXlBrcL3r9SDgFga3kv+aIHp7nqAbD4WtBHnQUUodn62uT9reF9DGMAKQ7mtGmZVOz0M1GSTo5OrOplmA1Y2p42qm80hS47w3sEtUj80jQ15NgqhM8HNEEkVCaJsmsFFcnl9ExdzC7G43ELJEYdBMLwsKiEmQzoAjlwFnIp9w6A3h82EgGgzwM34dotu5oLJBG75oX/LibX+Zf04moP6xVfi6HhEBNzjzClKMaS+rVsM+G/a8/nRJUeHzE6Ys4wRvNVCyatR6ymK7tbNyj/q4yNvKyxoGQrsTZXfYWm0ZBoSKwr4SCX9jEH181IuY09Bu4TyEJpBexgh4SB3HW6nvWBHmPKjra3dU1aFskI7Z9BaU91ptOJJqk6J5rO6lY9Oub5P5JjMq8SW52WmufZpp5qj3zE+426GU+HQZN7Y7FIF9ZH43NWwt1dEa7P9P25RVpY29eQ9S+FlmUCtwL3dYHCLP56FDnOx7mCVTD9gNU1CqYASz7XYJsrARJJYzJm7kExhZ4ituk66+6FC/RTI/15jmG0D8Lr+TUP5Q4wdZ8pc/pAc4yRZdMMgViJGWhAc/0rcmoQEMFQWJRbgF3ObwWHp3UiKbb+05Pi70ytZ1v1hRKdaXXV/sVHZsjYqwj+PqxlyFJSVB2IxOw5OQ/Z79VNa57CHC5K+8h2FUGQ8cJD8YeHazzDC1+QqvKJBZfAzVKWupsJGVuvn9Ch/++toyIqUUmu+yGKlh2dN882uZyXfWWQIWzGtLhDGTMN3WXXyXWL4gUcI4g+0XO8ECOZ4ci4M6CuawgnvuYFJmuNtB+FANLNZTMCkbVXZiSpf3Z6HwENgC6PDrLHSbXu4GImIffvokq/nTApdmPMmJzkPs7OQbQI8VAwiKEjXeQCHwSLBlM4va4fBfxNV9iu6Xn/JmRwm9knoOKPOXes9I1V4aogA7tdIur81VHVGeUmtRYvFUI75SmYKC513sMWrF44CsiaK73W1lUgoJADY9QAB04M5bQvLkimk3sIUcIMg2LQyF/XUv/We3ySps9Z09VUklYqhmw3nJMKr/LK7VA8AWIK8JppVPzGyJsvCpAtI8dCm/i6d8bVzTaBNdNHUGjwAMhw7CBmd7nB264qy7aHJ3+K9sUYz3HiNzIzlTNN8MIwOMQkLtNbyxAZf8U1p1qPTPOSo9e5oA4aV3rDEy7QgO+iIRtLc6EQU/Y6ea0VAo5bpoxhBZdpe5kSjADYU/8sY4sN1ffP11Y5nz6kzeDdrlhlvn+fPLzlQAAB+hy4BJkzN8abyIiibl0BO19mtkdt4Bw5O9DLqxs6fGbwN4yMw1lu1dvJeQp2sixtRmXazYn4f+EyRjMkszmtUFLaHf36mAVj4oJ9LUCZ/ED1b+SCkYNJPJOcWckUI3ZhOpLAqrkypw2oFN/dZUpqC7s8O0FXCKa02X9d+CT4QVNimxkBBimshMDE9+ANWLvCaWcveVwSS7aN68NDRFtJNeUlEOlK/4YHgrwqjUg1ev9hlzAQzNaSaIVFf8+Og4WTZez+AG3ppazjHi5ctaSu13RswmcIcKur7cUP2Q4PPtkRSJhUOUhuwKY9IQv99zZ2EzZKR7bPNRQsUAaf+zVrSqToHqwBVZsUTSomWPT8gmFkAc6QeaoxNwGk/RPFybIZBUZdQ3FM3ooZwpitW1pSMMTyXCva2pUa884lJFDakXROXgR5BMLlJ+I8r3/03M391mli6DbhKOCTmuEAWouPR6bvG87gzXP79haHw7MT28i8Jn5iTNPvH6iucUYbgQzs6vX0pJBOxE6RhpM4O+cuGIt3qcmkcOd+ODm+ZmM4ZqLGE3g/W2SFwIk6LqoteegRTA8FSHEshkCMJsMjlRONyGXLoHAsxQ64vmR+bj+F/QdWOqkPX8BvlVUjQXfn3LMIBcrIxRm4o8uToRb4NpdrRzabDsmzrAT/ntMNRcwuTd7Bwc/sAmmVntm1nLfnaM64jcyRkTVaQTlxU3AEd/YJ4DRev83qHY6ay1tzlMR8SqDQCR2WWvfV6HdERN2DQFKzB7XlpHsh1YCNnfoT0Sprlke7zle9YoWiWGCBlvxA0UQ9fKYF8lUlQ/61tyv4SRWSn/niWBWwRc+QHHprOB8qFUDJk+M13B/LfruOv8zBlKLR/TTYNNj+1opu7KwQEUUBNtcdugtoxsUt5MOnzEhmDrZjvLrmIO7CASI7F91sjeRcyObsymhlgkE40BAqaq3bX7I+nVnK24xiRlAhA/DgoyfeAIqIRoaGPdFuDxDJFXSyFsfyz9sK4CiEzwngpkqHAlJ7ilGPmsXy0lV9W46mGqxA1qnsVaXrhnqj8j4dON0n3nH5p/jCXKuuWjUohY1T1cvAhQJ+zQQRNtO38as+b2y8ZjvY/IoGCyl8Xv6o3gwV24jIuF9Xl2dK4wTrczlWeZDh8o5HSbdcjbxUKJBaCB7DKUJeO441x9Av71D3hmlAuHAit1iBuCXKx6+P982seW/I8Olh4Gg4JjBSQgLsCWeqBeKc7dhJ8HMNn8SMeMmrGsod65K6ULTgyM+j4TPKMmu0rrE7b/i2sJwU2vkqe/D8WJK5qMOqH5twHr3Ikm7JH1PhB2e7/PODON+SlyXAva/GyTtu1PDnwxapfByVLYW4XGFxyLLHFUlyh0DTcNFAxaZ1LONuoJLOek4kd5z+MzIEbYu0iHlvdvb6+XnhuFQMOa17r0N7Cot8TbSeuTXfbWRNV1PIAkeiVcuR44sMW/b8BGlII/zg6Df+oClwvsM6Kgfa3BTtS9p/FH9TY70abj3vEo4iwXduB9h178SKKkZxX2zdsN40mJRobnQvVw9EUHjCpGjzGJ3Ii/6u60JduiQJoLFvqs4Tdcg2IrJq/KF+/xTv97j2bya5FGV/ovsWZr4CQq8TLXB2SC8MJfaEHHYD7FtSKCHjoRED0qCi6ZXwlmgbYqoDZYhEhHe4/Ar9Zpyjiru0VTfRxg4Hlzedu0XnQRB2bJhHR8Tu1AsB1Gl3rNq6uY/tatc9ZGFP3smg3bu5kAFxtOWlw41pqHXDicuv9MtCSb5Elyfg6iRBOoBIKDVDIDpRxvBq0OYx+GsDEAqxsM7HqIKFMa36YBvFvD6rXNbbP1jsRvHejIUlzC044rw2DseSZugIUt1NllfPc+sfFH2CkSI5/qr+ZNdfAkohmeJgutuo1+RcawePrzpZR2C9N+tdCpnizDnkxqT1sMGwRkyy2Djq9ccv9AdaOYvv+4DsswNNQ/0/2fzGsK6tP8zzH3dcpV+oCl2fq21PXcCV81lTrISY6P3PONzx4za6ig5mqkw9NnMViVMkEYslOsf1R/lHAbvwsfBRTEF6lvOa+Puq0p9QIrX84K+oarCAZD0ieN7X0KZeImy6GUc5SnwpDWCu16PdlS4ZvsiO4jwZ5PDgxLfQ7OgUJ14+8WcjeSe+MOL8fdhvQPgNVI1RQKj+GvfnwYZ+6Efr9dnIfXIbicI1sfaX5rJifUkeXrAp28ubIHZ5PLz+yMWxe6FU05ej+1O07a19e/t6aLXIjZMk4ubLgyqRpwXnUXOboNBAiHh6j3cZwsxfYzBZBgADtWZC8vSO3jlGvNlFGUknLnYkTZtX5k6q0yZluukUxjdpScn1i06nyReZ0dWwb/wG2mC52m2Z7bNnNvEYMmWuS3ZSgvAr3P9ivucNrlAi/DBWEWXgGz1yqBC7Lxb8R99P7xPJ9la1PTVpD6A3fYCOJSLA6c/jgPXS+DXNivZfnOvKh4Dd3al7wUm71zWOIRCshkPxKw4cA2JSunmnAZK2qIFAC5AU7/kWJzu1zjSLtlzSrYNIAKByOLsLItc3xfrv2Gq6ytJ2jQLbz7dwdLiItVGsNNjs+F6tOEW5IAelZIuijSyzUsZ0CmXEWgR52Ru/mFOZKodxwqqWqwxcK/ocOsXYUC8TvdDanVQZimtrjdxQRQh5HVHTF1DcwScbgal0TKii9Kupe3dmxsMpKbrM0F/Yd20MWWJxBF6wigWwkJntzvzP/2pFrxaS3v9GgPCCPdVooalDdF0ALkqO/yT/YwWA/7XvD4/yR1O5+vSGV1ybuX9Q/c9blAx68NwR4/LF/usemlfAYBKYND+7J200qcoWST+OAC6xGoCBH7gjldSVSTe47E3kUST9bskqW6w3WBbR20ecc9esEHlUHHeUbsNaNtB8kf2j+sStj4VC6jr/e1dORl+ayd/Wmy9ul6M75ggBoatvUcq3dPG/b0hj1s9x2jiKNHTdewBdFLveiLtZKgpsygDQ8y6s4W5EzWIhJP1Qzj/S3Z25dlGNdgIpN8421nBRB1VbdevzI1jel2M8snv5+qZn+RWjfMohWWQcbl6arFEqgVkL0GRx3NIk7txPqb71F/PAm+t6ELafDexthKeKrReRnh9z1j8yb8E2jy9HcyOS43P8xRAnObMq8cxGpgzN/2jHG7zU8+Iy6DhyUjmjajWfCt02ulTrYlGOy096c0kgE3IiqJtsDeCfizbo6gesUEtpJVoHk900IzCyw1M6/3sUsoA24jYlXNkKB/vX5jA0GpmBseSIT12TtsgHSqfVsU0W+UPoAAcYLvJuT6fK2pl7+6bfz++mwHoFWtEXlLVy5dafkx94XZx19D1ymhLqDPzv2bXjz82oJ8kWMAZM7FaQr59+Bv3BmQCI6HcV+jeCnzjbfPi9QBvx9hrV7nRbJydI+FDdFEiLcs5okgqrtBvh8QRnkEAA8oJs4AVk9B4HJVAiWA9e9aTpirLFg1faEEnBUAskRfBDdERAJ/7z82FpafHmSYPdsDbvz1X/hRfjdwTzOT4yo6H70KC2BdO/pr0GaM5flM5Tip2I2UIzate9+KnuB1Sr6JF8RccEgfT11KnZJLi8M4FYNEM8lpNjX1SG43yaH82FIERbwn+zzJffljc0ZyTcLKisoycAfjJdeqW5/yNf6ZzuzFlHEz1b0HLBkuZcp2k8gOVkiSEy7UHqwBxyVVab8pSKBGJNa5AZx4C3stKSVnjZi45SNIpZHorbwc2dofCT9Q4rQoV8GfprT/ExPyUp7kgKBoSBPix4nuBiTK7OxJFWMNQ4puWEIqcC1pcGHO0aNPEwjHg4vV4YTlYUWtw7glRc4lyVUMVKAzAszmMqwrjn7/Gl8GZdUNjXSGpSLEE89ickQ/NBOGf0GcaGa/kKI5GrdyNJHUq2e5GDpS6kpkmRHrzPIIQaJ/YbBmoM6I5++f6izhkI8gQ23CLvMktLE7vwwwRjdX8+4g709xuCEM4f1aAIEyQPNalyFu8a4Y/XpBH+GCK0hbFALQfkdG2TsoZ+z3sKeMawGJvAiNksxtaYpXoYJKrqxVJzwh/RDK6RI95drv2s2r69guQ8CPJRAkLA1nUrapq1osHmLQYOue1sTqb3WzrOd2Ldu+Ng7W91JR0W33Vbzy1rOTX4YOiKLdhIjwiSnU+KLKXG0MgrIxBomDBGV9OEIjDslWRB8510IXW6/T4MwBJqQsxBcFDYH7WBYXsK5JESM3wOdZW/WV38gTo6cQWkbgiM6ynCkxSJKJy+hJ17gdI32wvJYBMdOrfBPyxRB00+WTOS4gjILrJoFn7d4Ge85OAj/PTTkuP+uzqoErGxRyEAH5N1S3I1lIucjrSdVmPltF4TWTkYu5sPZ0dg5Xl3+Ja/qdVur1SNtmlhNMCw9qoIATfiA5MIVftDvCQ6KcbZqHxP28bRlk8tqXAcXESeutZgkfs60kWgQP7j+0ZzoTu9SqaM55U38/KHV+sztnjnNnqXDw+aWLO4glHA2bduenmskHfDiJuioYu2f/ZGxCbNv149egnoHjk/LaN3QBUXrgr0oaxijn5upsooX5EjkGlh1TkrmgonzHilhnBcSX1YrSxb805NV677WJEx7ifugnkSEnATtzXWtoqn/cUOCBDTddPHU+FwLR4G/qY/FdtC6gDFgowPE2soa7HaFiRAGntOZJIrpBXu1GV0weNSb7wlOVg7oGuZFpnyN5jVEgPHMHgyTZp1WiaPhycaGNybEYNFeo8BsRrDiaetJLwN06Xpzgrqd9G426vsOZcu5omA0iVRZ7FhTKgOxNEL/TV4sXAeu2ox5bl1TkKgKtC3PrMJuL8U6G2R98N9Th57cTe14yaTLRjxFICwPUELW/1Ant65K6wntRrWMGIwxnYW2eIQQPMANKtB0ZT5QRj5GldAN/P8bbLMIQJmEOorzG8HUs9U3/rMt7T0nCC4WaySWTD1mLTAr6jIlbKC+ns2pcegj4N3yxGI7+3iUgIDQNWffjrIOCk7o2uKVw5rnz4jCE1Lgp4mYYevNvT2uE8zcVzHPSX8FzhG/zc4gYf9iMXH3mXtpFDpalnb4UYW2DBC8sb6nP7Oc7CA1QAbbq3n1HBc0N2ehITprTavWTlqXQPxvZrLGbt/rfpRNj6dyPL9K4EDynPYykIFOW37PgKG4bOkiXNEudO1reJ3Ub7J1ikCPHksWb1CYLGIIGHBZGLZbgrfWrRmorwETJS2TYIHqp943E4RkReGRBCE1kNsfsir7/y5eC+WZ54VGhT0+Bkt3fV7tlXNMFPAYwRWLXcpxU5nr3iKmjqIgmDsMl0Lr2c4ZhyH/4lRGqyDHPr47/EEnjOEsmQ0DeXaUdpHVEI4zrmeCSsIcUFCYQ92Gg6tGOxJ7NmmBtqcd7O7EIBLHv5Wv+Z7GP1AAgDhRdt7e2K9pbqeaDDS3rNoZrkQMTNviFSOfbRXC3+KfGgFWi5d+vPcAG4lPEqrpyJq+kKUs+qOdBHsaGm34qpIOval6/PIDUdwNVNLd3lvBPUmMkYvKuSsZaBYATflY18fF7kUNjkoT1o642IS1nh3rUcLR5RFk8dKP4OyBhqHB9lwJoHWdY2HLkHCpORF1Cxi2Ad22BWE/Ov3tdywMlU4STlrDqbV1BUBYoCd++uK+BwZ63qGVpifhq3r2HF5sMnAp6TH5qpwkDJ+j4WD1VoYSI0jDcnCUYEq/kHPyi90yM4jdLZqQRRbZAnFTS+WvzoolKvw6bHwutM13P93DLEXQAdbTZrDfo/J3CYB/bF7wt8vyTccTTpGsjzOeZooUlO1tIWQyRt/joQttirubPFKCrsXWNsN+XkbUH4vY8p82+M4FXY1kaKKHS2EXwBXoueXsNox6iVALQgX1zV+v7HHuXY5ezzM5phyrj52eXI2dKTrg5nOBl7llb1l+rlR20sqQOxzikj1m/FW2zl3UL/CRNVNxyOh/7LnU9Bq6eTgT/JWIhv8lzkdD96DNzpa5AylBkswoXrAKEnsRYvj0PhS+KLX36sxtsj3auFSGRe9pQZooxce560p8B7dFSHOMdNk2gurgexE2AdWAF2QWUEUvo72e3XRjDtD2QAsvuSgqA/LdI87StnuxWh/zB6iL5OppTYUw7Yh3JyCc6kWxGf2Yjs7/rGcfeaynbCxsCOZWh7AdQK3VahVkR//urA8FPe1H1zrdV0HsYYl1OQTMK87FXAdtHYfuwuxFUoamJ5N6wDgAA+T7zsQl8iQrq7CYShRlm8igh+6tIV9XbMeQ6jnkHihPFg1EGTdCQH23Xz+SQAAAA"];
  function zoomStack(frame){
    const W=frame.width||frame.naturalWidth,H=frame.height||frame.naturalHeight;
    const blur=Object.assign(document.createElement('canvas'),{width:W,height:H}),ctx=blur.getContext('2d');
    for(let i=0;i<16;i++){
      const zoom=1+0.9*i/15;ctx.globalAlpha=1/(i+1);
      ctx.drawImage(frame,0.54*W*(1-zoom),0.33*H*(1-zoom),W*zoom,H*zoom);
    }
    return blur;
  }
  async function loadPrivateFrames(){
    if(PRIVATE_ROAD.length!==3) return null;
    const sharp=await Promise.all(PRIVATE_ROAD.map(src=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src;
    })));
    return {sharp,blurred:sharp.map(zoomStack)};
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
    let frames=null,timer=null,roadOn=false,framesRequested=false;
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
      if(!framesRequested){
        framesRequested=true;
        loadPrivateFrames().then(source=>{
          if(source&&root.isConnected){frames=source;if(roadOn) drawRoad(canvas,frames,s)}
        }).catch(()=>{});
      }
      drawRoad(canvas,frames,s);
    };
    function clearLoop(){if(timer!==null){clearInterval(timer);timer=null}}
    function tick(){
      if(!root.isConnected){clearLoop();audio.dispose();views.delete(root);return}
      if(step(s,roadOn)){
        populateRuns();
        try{localStorage.setItem(HISTORY_KEY,JSON.stringify(s.runs))}catch(_){}
        setStatus('0–60: '+s.shownTime.toFixed(2)+' s, '+s.shownShifts+(s.shownShifts===1?' shift.':' shifts.'));
      }
      sync();renderRoad();audio.update(s.rpm);
    }
    const dispose=()=>{clearLoop();audio.dispose()};
    views.set(root,dispose);
    controls.ignition.addEventListener('click',()=>{
      ignite(s);setStatus('');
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
