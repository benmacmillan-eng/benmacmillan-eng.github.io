// Each screen is a photograph from the same session on December 16.
const reader = document.querySelector('.reader figure');
const screens = [
  [reader.querySelector('img').alt, reader.querySelector('figcaption').textContent],
  ['Temperature chart on the touchscreen at 4:01 p.m.', 'At 4:01 p.m. the probe read 64.2°F. The six-hour view shows a gap near the four-hour mark, which I need to account for when comparing runs.'],
  ['Pea-shoot grow cycle showing Day 1, sown December 16', 'The sowing date starts the clock. On day one, I check the coir, look for leaks and keep the tray covered.'],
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

// Locations in the closed-door photograph.
const locations = [[74,27],[49,17],[59,49],[33,43]];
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
document.querySelectorAll('.photo, .notebook .read, [data-film]').forEach(link => {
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
      if (link.closest('#schematic')) media.className = 'diagram';
      media.alt = link.dataset.alt || link.querySelector('img')?.alt || 'Handwritten measurements from the pump trials';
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

// The two overlays distinguish the intended air path from a proposed probe test.
const views = document.querySelector('.air-views');
const viewButtons = views.querySelectorAll('button');
const airCaption = document.getElementById('air-caption');
const captions = {
  route: airCaption.textContent,
  sample: 'Proposed test. A, B and C are reference positions at canopy height. The white circle marks the installed DHT22.'
};
function showView(view) {
  viewButtons.forEach(button => {
    const visible = button.dataset.view === view;
    button.setAttribute('aria-pressed', String(visible));
    document.getElementById(button.dataset.view).toggleAttribute('hidden', !visible);
  });
  airCaption.textContent = captions[view];
}
views.hidden = false;
viewButtons.forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
