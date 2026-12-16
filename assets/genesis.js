// Each screen is a photograph from the same session on December 16.
const reader = document.querySelector('.reader figure');
const screens = [
  [reader.querySelector('img').alt, reader.querySelector('figcaption').textContent],
  ['Temperature chart on the touchscreen at 4:01 p.m.', 'At 4:01 p.m. the probe read 64.2°F. The six-hour view shows a gap near the four-hour mark, which I need to account for when comparing runs.'],
  ['Relative humidity chart for the same six-hour window', 'Relative humidity fell over the afternoon, then rose to 59.5% by 4:01 p.m. I’ll need repeat runs to isolate the effect of the fans.'],
  ['Daily tray check, germination reminder and sensor calibration notice', 'I put the tray checks and calibration reminders together. The bottom note flags both the tank and soil percentages as estimates.']
];
const choices = document.querySelectorAll('.switches a');
choices.forEach((link, index) => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    choices.forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'true');
    reader.querySelector('a').href = link.href;
    const image = reader.querySelector('img');
    image.src = link.href;
    image.alt = screens[index][0];
    reader.querySelector('figcaption').textContent = screens[index][1];
  });
});

// Locations in the uncropped, open-door photograph.
const locations = [[73,45],[55,28],[68,63],[37,57]];
const parts = [...document.querySelectorAll('.parts details')];
const pins = document.querySelector('.pins');
function selectPart(index) {
  parts.forEach((part, i) => {
    part.open = index === i;
    pins.children[i].setAttribute('aria-pressed', String(part.open));
  });
}
parts.forEach((part, i) => {
  const summary = part.querySelector('summary');
  const pin = document.createElement('button');
  const [x, y] = locations[i];
  part.id = 'part-' + i;
  summary.dataset.index = pin.textContent = String(i + 1);
  pin.style.left = x + '%';
  pin.style.top = y + '%';
  pin.setAttribute('aria-label', pin.textContent + '. ' + summary.textContent);
  pin.setAttribute('aria-controls', part.id);
  pins.append(pin);
  pin.addEventListener('click', () => selectPart(i));
  summary.addEventListener('click', event => {
    event.preventDefault();
    selectPart(part.open ? -1 : i);
  });
});
selectPart(0);
pins.hidden = false;
document.querySelector('#hint').hidden = false;

const viewer = document.querySelector('dialog');
const stage = viewer.querySelector('div');
const pump = document.querySelector('.experiment video');
document.querySelectorAll('.photo, .read, [data-film]').forEach(link => {
  link.addEventListener('click', event => {
    if (!viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    pump.pause();
    const film = link.hasAttribute('data-film');
    const media = document.createElement(film ? 'video' : 'img');
    if (film) {
      media.playsInline = true;
      media.controls = true;
      media.poster = link.dataset.poster;
      media.setAttribute('aria-label', link.dataset.film);
    } else {
      media.alt = link.querySelector('img')?.alt || 'Handwritten measurements from the pump trials';
    }
    media.src = link.href;
    stage.replaceChildren(media);
    viewer.showModal();
    if (film) media.play().catch(() => {}); // Native controls remain available.
  });
});
viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target.closest('button')) viewer.close();
});
viewer.addEventListener('close', () => {
  stage.querySelector('video')?.pause();
  stage.replaceChildren();
});
