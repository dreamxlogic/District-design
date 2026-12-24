# District Design

An original, iPad-first browser decorating game. This is checkpoint 0.2.0: the Riverside Apartment **interaction and rendering prototype**, not the final V1 release.

## Run

```sh
npm ci
npm run dev
```

The production build is `npm run build` and can be served by a static web host from `dist`.

## What's in this checkpoint

- Actual three-dimensional room and furniture geometry rendered with Three.js, with directional and ambient lighting and shadows.
- Original procedural furniture catalog, including furniture, building components, lights and decor. Thumbnails show the same 3D models.
- Click or tap a catalog item to place it; select and drag objects in the room. Preset colors, move controls, rotation, duplication and deletion.
- A visible optional 25 cm grid (enabled by default for new projects), 15° rotation snapping, consistent drag/nudge snapping, and rotated model-footprint collision checks. Wall constraints stay enabled even if furniture overlap is allowed; plant foliage can overhang, but pots stay within the room.
- Walkthrough (eye-level perspective), isometric, overhead and cutaway views; zoom and pan. Desktop WASD navigation in walkthrough.
- Paint, wallpaper, flooring, tile and trim previews; apply selected finish, with simulated cost.
- Light/daylight preview, project total, local saving, undo/redo for committed object and finish changes, and a sample client brief.
- Separate top-level Furnish, Build, Finishes, Lighting and Decor modes. Plants are under Decor. A native item-type dropdown (including All types) and searchable catalog. Collapsible catalog and detail panels.

## Current limitations

This checkpoint uses original **procedural development-quality assets** to test placement and interface integration. They do not yet match the approved photorealistic visual target. We need a substantial asset upgrade using original or appropriately licensed high-detail GLB/glTF models and refined lighting/textures, plus performance tuning on physical iPads. No Sims assets are included.

Only the Riverside living room is built. Doors and windows snap to the three existing perimeter walls and create real rectangular cutouts; interior partition creation remains a standalone component. Openings in added interior partitions, dynamic room topology, structural wall editing and multi-room floorplans remain future work. Cutaway/overhead are early camera presets, not final intelligent wall cutaways. Collision checking uses conservative oriented model bounds. Surface accessories attach to tables and desks and follow their transforms; advanced room topology, shelving and individual wall finish UV continuity remain preliminary. Career, assignment selection, client rewards and additional properties are not fully implemented; the demo brief is illustrative. Daylight and individual fixture behavior are preliminary. Save data is browser-local; exported projects are JSON backups and do not yet have an import interface.

## Development checkpoints

1. Interaction and UI foundations (this version).
2. High-fidelity environment, curated asset library, touch interaction and real iPad rendering test.
3. Full architecture/finishes, multi-room properties and project management.
4. Clients, scoring, fees, reputation, unlocks and content.
5. Expanded commercial spaces, renovation/resale and unrestricted construction sandbox.

## License / asset provenance

The procedural furniture and room geometry are original to this project. Third-party renderer tooling is installed with the corresponding package licenses. Do not add downloaded custom content without confirming the right to use it in a separate browser game.

## Checkpoint verification

- Production Vite build: passed.
- Chromium software-rendered desktop smoke test: loaded 3D scene, added a chair, saved/reloaded 11 items, switched camera, applied wall finish, adjusted daylight.
- Tablet-size Chromium touch emulation: rotation, color presets, undo, collapsing/reopening a panel and overhead camera passed.
- Physical iPad / Safari performance and gesture testing: still required.

## Hosted browser preview

The checked-in `docs/` folder contains the production preview for this checkpoint. It is suitable for a static host (including GitHub Pages), and the source remains in `src/`. When changing the source, rebuild and refresh the deployed folder before publishing a new preview. The preview is not the final game.

The bundled three.js library is distributed under the MIT license; its copyright and license notice is included with the preview.

## 0.1.1 interaction update

- Slower orbit, pan, wheel/pinch zoom, zoom buttons and walkthrough keyboard speed.
- Grid overlay and shared placement rules enforce snapping and wall contact during movement; interior building components are also physical blockers.
- Placement regression tests: run `npm test`. Physical iPad validation remains outstanding.

## 0.2.0 — architecture and visual foundation

- Three perimeter walls are dynamically meshed around openings. Windows, doors, art, mirrors, curtains and sconces align to a wall and can change position, wall and height where appropriate.
- Select a window/door to swap styles. The initial panoramic window and sheers are property-included, selectable and removable. Removing or moving an opening restores its previous wall area.
- Table lamps, books, bowls and vases snap to suitable furniture surfaces, and move/rotate with the support. Deleting a support detaches its accessories to the floor.
- Improved procedural fabric/wood textures, curtain folds, furniture details, window/door geometry, reflection environment, local light fixtures and contact shadows. Overhead camera fits the whole room.
- No downloaded or third-party 3D assets. This is the first visual checkpoint, not the final photorealistic asset pass.
- 13 regression tests cover wall geometry, collision, mounted items and surface anchors. Physical iPad testing remains outstanding.

## 0.3.0 alpha 1 — Blender asset collection

- Ten original, locally authored Blender models with sculpted cushion panels, upholstery seams, lounger frames, curved barrel upholstery, fluted cabinetry, wool rugs and branched foliage.
- The source generators are in `tools/`. Shared color-neutral base and normal textures are authored with NumPy and Pillow; no paid assets or third-party model files were used.
- Compressed GLB files load asynchronously from static hosting with the previous procedural models as fallback. Texture and geometry downloads are reused across placements. Models retain existing bounding dimensions, mount points, selection, color presets and user save data.
- Regression coverage decodes all ten compressed GLBs and checks floor alignment and placement bounds. This is an intermediate asset checkpoint, not a claim of photorealism.

## 0.3.0 alpha 2 — Riverside lighting and room benchmark

- Original HDR sky radiance for physically based reflections, glass-facing sunny directional illumination with real ceiling occlusion, and warmer local lighting. The city view has instanced facades, glazing, balcony railing and varied foliage.
- Shared high-detail wood and stone normal textures extend to room finishes. The snap grid shows during active dragging rather than obscuring the resting room.
- New furnished starters use a more composed layout, added warm lamp and accessories, and a new larger rug option. Existing projects retain the prior rug dimensions and their saved layout.
- Still requires visual validation on a real iPad; this is real-time WebGL lighting, not an offline path-traced render.

## 0.3.0 — graphics presets and photo mode

- Graphics & photo toolbar opens Performance, High and Ultra settings, saved separately from the design. Ultra adds optional screen-space ambient occlusion with a direct-render fallback on unsupported devices.
- Photo capture preserves the current camera framing, temporarily hides placement/selection overlays and renders a downloadable PNG with a 2048-pixel longest edge and finer shadows. Restores the editor settings after capture.
- No commercial software, model subscriptions, cloud GPU service or paid hosting was added. All geometry and textures are original and reproducible locally.
- 17 automated tests (including all Blender model loading and bounds, camera limits, existing placement rules, quality presets and photo dimensions); production build verified. Actual GPU shader output, physical iPad performance and Safari photo export still need user-device validation.

## 0.3.1 — visual review polish

- Live desktop browser test of 0.3.0 confirmed the editor, quality selection and captured-photo preview. The review revealed a cropped armchair, overly noisy walls and excessive fabric wrinkles.
- Smoother original upholstered shapes, refined leather and wool shading, subdued wood grain, warm painted walls, a clearer window view, a recentered walkthrough camera and new tabletop hydrangea arrangement.
- The placement envelope now includes both the procedural fallback and Blender-model bounds; regression tests check rotated high-detail meshes at the room edges.
- Existing saved layouts are not overwritten. The redesigned furnished starter is available from Project menu → Furnished starter after exporting any existing design.

## 0.4 alpha — photographic graphics development
- Checkpoint 1 imports eight CC0 Poly Haven scanned PBR material sets (color, roughness and normals), plus four detailed glTF models (armchair, stone coffee table, ceramic vessel and potted plant). Optimized local textures and compressed models are hosted with the game; procedural fallbacks keep the catalog usable if downloads fail. The asset source URLs, original checksums and licenses are tracked in `public/scans/*provenance.json`.
- Checkpoint 2 adds an authentic HDR photograph for material reflections and environmental illumination and a 2560×1280 sunny city rooftop panorama. The outdoor photograph is a background; the room, windows, furniture, balcony and placement remain navigable 3D.
- Checkpoint 3 repositions the initial walkthrough camera to a diagonal view, refines the furnished starter arrangement without touching existing saves, corrects material loading placeholders, refines fabric scale and local lighting. Automated placement/mesh tests pass. Physical iPad performance and comparisons against reference-quality offline renders remain to be validated.
- The new assets and tools are free, with no required paid software or cloud-rendering subscription.

### Experimental ray-traced stills
- Added on-demand WebGL GPU path tracing (MIT-licensed three-gpu-pathtracer and three-mesh-bvh; dependency notices in `public/licenses/`). Available via Graphics & photo → Render with ray tracing. It uses the current visible room, furnishings, finishes and camera; performs multi-bounce lighting; supports progress, cancellation, downloadable PNG output and falls back to the standard capture option on unsupported devices.
- The high-quality still renderer is separate from the interactive editor, loaded only when requested, capped at 24 light samples and 880 pixels (640 on touch-first devices) to limit memory. GPU compatibility and real iPad speed remain experimental; this is not a claim of production-quality offline path tracing.

## 0.5 graphics benchmark — checkpoint 1
- Exclusive pointer ownership replaces competing orbit and furniture drag listeners. One-finger/object drags, empty-space orbit, pinch zoom and pan are routed explicitly; canceling or losing a pointer restores the scene without camera inertia.
- Optical magnification up to 4.6× in walkthrough and 6× in plan/cutaway, focused inspection of the selected object, and reset view. Solid furniture, lamp bases, plant pots and decor remain collision protected, including attached accessories. The former overlap toggle now applies only to optional rug layering; furniture is allowed atop rugs.
- Exposure, glazing and scan-loading refinements. All 23 tests pass, including camera gesture lock, collision, and asset decoding.

## 0.5 alpha 2 — detail and material contact
- Original Blender upholstery, individually tailored pillows, stitched welt, seat compression and folded throw; geometric vertex ambient occlusion.
- Pillow attachment uses seat height and local coordinates, separate from tabletop accessories. Rugs provide a physical render height for furniture and attached decor.
- Floor placeholders and detailed models share physical envelopes. Existing saved projects are preserved.
- Rebuild original upholstery using `blender -b -t 8 -P tools/build_soft_furnishings.py`.

## 0.5 alpha 3 — spatial lighting and fabric
- Dual-scale, depth-aware ambient occlusion with half-resolution sampling and bilateral reconstruction. Enabled in High and Ultra; Performance remains a lighter option.
- Every installed window acts as a broad daylight source with separate directional sunlight/shadowing; fixture positions track manipulation.
- Fixed-size scanned texture support, visible textile weave, individually draped curtain geometry and revised walkthrough composition.
- The optional ray-traced still renderer uses the same window sources. Interactive raster lighting is not a full multi-bounce cloth/lighting simulation.

## 0.5 alpha 4 — true mesh contacts and photo reliability
- Mesh-accelerated ray picking for detailed furnishings and contact heights read from the parent surface.
- Adjusted loose cushions, separately sculpted shade interiors and rims, ceramic lamp forms and layered book covers/page edges.
- Optional detailed ray-traced stills (up to 96 samples on supported GPUs); opaque output, edge-aware still filtering, and early empty-image detection. Unsupported GPUs automatically use the labeled high-quality editor capture.
- 26 automated regression tests cover camera, model decoding, room boundaries, placement, real mesh contact, texture provenance and quality settings.

## 0.5 alpha 5 — final graphics checkpoint
- Ultra samples the angular extent of sunlight with separate shadow maps, producing a softer penumbra without losing individual contact details.
- Edge-aware antialiasing preserves the fine material textures while improving silhouettes at viewport resolution.
- Dragging only updates affected objects and their supported accessories unless a rug moves.

### Final validation and adjustments
- Shader name conflict uncovered in the deployed browser was corrected and shader failures now automatically restore direct rendering rather than leaving a blank viewport.
- Close inspection identified an overly pointed pillow silhouette; the cloth was re-shaped to have a fuller profile and lower compressed base.
- Tested in the live browser: selecting and focusing furniture, drag placement without camera panning, adding a pillow to the sectional and undoing changes.
- Ray tracing is gated on GPU capabilities before the second renderer is created. A verified editor photo is saved before any advanced render; context loss and blank-capture checks protect the working design.
