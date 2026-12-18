(() => {
  'use strict';
  const video = document.querySelector('.robot-demo video');
  const cues = [...document.querySelectorAll('[data-cue]')];
  for (const link of cues) {
    link.addEventListener('click', async event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      const status = document.querySelector('.clip-message');
      status.textContent = '';
      video.currentTime = Number(link.dataset.cue);
      video.scrollIntoView({block:'nearest'});
      try { await video.play(); }
      catch (error) {
        if (error.name !== 'AbortError') status.textContent = 'Press play on the video to continue.';
      }
    });
  }
  video.addEventListener('timeupdate', () => {
    cues.forEach((link,i) => {
      if (video.currentTime >= +link.dataset.cue && (!cues[i+1] || video.currentTime < +cues[i+1].dataset.cue))
        link.setAttribute('aria-current','time');
      else link.removeAttribute('aria-current');
    });
  });

  // Reproduce the manualControl function documented in the lab submission.
  const box = document.querySelector('.mixer');
  const [steer, throttle] = box.querySelectorAll('input');
  const pad = box.querySelector('.pad');
  const wheels = box.querySelectorAll('.wheel');
  const center = value => Math.abs(value - 512) < 50 ? 0 : value - 512;
  function render() {
    const X = +steer.value, Y = +throttle.value;
    const x = center(X), y = center(Y);
    for (const input of [steer, throttle]) input.previousElementSibling.value = input.value;
    pad.style.setProperty('--x', (100*X/1023)+'%');
    pad.style.setProperty('--y', (100-100*Y/1023)+'%');
    [y+x, y-x].forEach((mix,i) => {
      const cmd = Math.max(-512, Math.min(512, mix));
      const pwm = Math.trunc(Math.abs(cmd) * 255 / 512);
      const bar = wheels[i].querySelector('i');
      bar.style.width = (50 * pwm / 255)+'%';
      bar.classList.toggle('reverse', cmd < 0);
      wheels[i].querySelector('strong').textContent = pwm === 0 ? 'Stopped · 0' :
        (cmd < 0 ? 'Reverse' : 'Forward') + ' · ' + pwm;
    });
    box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.xy === X+','+Y));
  }
  function set(x,y) {
    steer.value = Math.round(x);
    throttle.value = Math.round(y);
    render();
  }
  function move(event) {
    const r = pad.getBoundingClientRect();
    set((event.clientX-r.left)*1023/r.width, (r.bottom-event.clientY)*1023/r.height);
  }
  pad.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button !== 0) return;
    pad.setPointerCapture(event.pointerId);
    move(event);
  });
  pad.addEventListener('pointermove',event=>{
    if (pad.hasPointerCapture(event.pointerId)) move(event);
  });
  for (const button of box.querySelectorAll('button'))
    button.addEventListener('click',()=>set(...button.dataset.xy.split(',')));
  box.addEventListener('input',render);
  render();
  box.hidden = false;
})();
