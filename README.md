# Benjamin MacMillan · Engineering portfolio

Static GitHub Pages site. No framework, package install, or build step.

## Preview locally

Open `index.html` from this folder, or run `python3 -m http.server 8000` here and open `http://localhost:8000/`. The homepage links to each project case study. Site videos are local H.264 MP4s with controls and no autoplay.

## Genesis Grow Box

The home feature links to projects/grow-box.html. Page-specific styles and behavior are in assets/genesis.css and assets/genesis.js. Photos and silent H.264 clips for the first grow are in assets/media/genesis/. The December 16 readings describe a single session. Keep later measurements separate from the bench flow estimate and day-one observations.

## Media and contact

Only the curated photos, drawing exports, and short clips are in `assets/media/`. Keep raw archives, private links, and camera metadata out of the public repository.

## Interactive projects

The Genesis page links to the touchscreen simulation and the report. Open projects/grow-box.html#model to inspect the assembly. The renderer in assets/genesis-cad.js uses canvas and a depth buffer. The four meshes in assets/genesis-mesh.js come from SOLIDWORKS STEP exports. Fan models use simplified geometry. The assembly follows the reference image, and the frame represents the CAD design. Use the separate finished dimensions for the physical cabinet.

GyroReach uses a kinematic schematic and a point-load moment calculation. Base rotation preserves horizontal reach. The model excludes self-weight, mechanical stops, interference and joint load limits. The Crown Vic demo ports the MATLAB simulation to JavaScript. Its acceleration graph uses successive speed samples 50 ms apart. The browser draws the road procedurally.

## Keeping the downloads current

The homepage links to the public résumé, reports and ZIP archives. If a project file changes, refresh the matching archive under project-files and compare its extracted contents against the published originals. GyroReach-CAD contains the assemblies, CADParts, 3mf and README. GyroReach-Drawings contains the drawing folder, project PDF and motion study. Crown-Vic-MATLAB contains the eight files from crown-vic. Preserve relative paths and check the archive contents before publishing.

Test the home navigation, mobile layouts, spin, zoom, exploded views, selection, keyboard controls, fullscreen and report links after changing the project pages.
