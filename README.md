# District Design

An original, iPad-first browser decorating game. This is checkpoint 0.1.0: the Riverside Apartment **interaction and rendering prototype**, not the final V1 release.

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
- Optional grid snapping and preliminary bounding-box overlap checks for major furniture.
- Walkthrough (eye-level perspective), isometric, overhead and cutaway views; zoom and pan. Desktop WASD navigation in walkthrough.
- Paint, wallpaper, flooring, tile and trim previews; apply selected finish, with simulated cost.
- Light/daylight preview, project total, local saving, undo/redo for committed object and finish changes, and a sample client brief.
- Separate top-level Furnish, Build, Finishes, Lighting and Decor modes. Plants are under Decor. Collapsible catalog and detail panels.

## Current limitations

This checkpoint uses original **procedural placeholder-quality assets** to test placement and interface integration. They do not yet match the approved photorealistic visual target. We need a substantial asset upgrade using original or appropriately licensed high-detail GLB/glTF models and refined lighting/textures, plus performance tuning on physical iPads. No Sims assets are included.

Only the Riverside living room is built. Build components are scene objects; full editable architecture with dynamic room topology, actual door/window openings, structural wall editing and floorplan persistence is a later implementation. Cutaway/overhead are early camera presets, not final intelligent wall cutaways. Collision checking is approximate, and countertop placement is preliminary. Career, assignment selection, client rewards and additional properties are not fully implemented; the demo brief is illustrative. Daylight and individual fixture behavior are preliminary. Save data is browser-local; exported projects are JSON backups and do not yet have an import interface.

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
