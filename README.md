# Benjamin MacMillan · Engineering portfolio

Static GitHub Pages site. No framework, package install, or build step.

## Preview locally

Open `index.html` from this folder, or run `python3 -m http.server 8000` here and open `http://localhost:8000/`. The homepage links to each project case study. Site videos are local H.264 MP4s with controls and no autoplay.

## Finish the grow-box case study

Open `projects/grow-box.html`. The enclosure, controls, and early tests are written. Find **Final validation** (the section with `id="results"`) and add:

1. The final cabinet photo and a caption.
2. The installed watering volume, measured at the tray; keep the bench number labeled separately.
3. What happened to manual settings after a serial reconnect, and the first full grow result.
4. Optionally, a short finished demo clip alongside the current development clip.

Then replace **Build log · in progress** in the page heading and home card, and move the grow box into the first project slot if desired. The current case study separates bench observations, design goals, and results still to be verified.

## Media and contact

Only the curated photos, drawing exports, and short clips are in `assets/media/`. Keep raw archives, private links, and camera metadata out of the public repository. The original résumé PDF has not been included. If adding a résumé link later, use a current, web-safe version.

## Interactive demos

GyroReach is a simplified kinematic view, not a force or collision simulation. Its joint controls are in `assets/arm-demo.js`. The Crown Vic demo is a JavaScript browser adaptation of the MATLAB App Designer project, not the original MATLAB runtime. Both work on static hosting and without external dependencies.

## Future photos and CAD

Add the grow-box CAD render in `projects/grow-box.html` at `id="cad"`. Add verified printer photographs to the corresponding sections of `projects/3d-printing.html`; there are no generic placeholders on the page.
