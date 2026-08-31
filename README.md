# Figma Physics

2D rigid-body physics authoring tool for Figma that simulates selected objects and bakes motion into Figma Motion keyframes.

Uses **Box2D (Planck.js)** as the simulation backend — the same family of engine as Newton 3.

## Development

```bash
npm install
npm run build      # Build UI then main thread
npm run watch      # Rebuild on changes
npm run typecheck  # Strict TypeScript checks
npm test           # Unit tests
```

## Load in Figma

1. Run `npm run build`
2. In Figma: Plugins → Development → Import plugin from manifest
3. Select `manifest.json` from this project
4. Select a top-level frame and run the plugin

## Architecture

```
Figma + Motion tracks → figma-scene-adapter → SimulationScene → Planck (Box2D) → bake → Motion
```

## Body roles

| Role | UI label | Behavior |
|------|----------|----------|
| `dynamic` | Dynamic | Simulated; bake writes Motion keyframes |
| `static` | Static | Immovable collider |
| `kinematic` | Animated | Follows existing Motion keyframes; collides with dynamics; keyframes preserved on bake |

## World settings

- **Frame bounds as walls** — adds synthetic static colliders along the scene frame edges
- Gravity, duration, FPS — simulation timing

## Supported shape types

Physics bodies can be assigned from these Figma node types:

| Figma type | Collider model |
|------------|----------------|
| `RECTANGLE` | Box or corner polygon (dynamic rotated rects) |
| `ELLIPSE` | Circle |
| `POLYGON` | Single convex polygon |
| `STAR` | Compound convex spike quads |
| `VECTOR` | Filled `vectorPaths`, or `strokeGeometry` for open strokes |
| `BOOLEAN_OPERATION` | Flattened outline → compound convex fixtures |
| `LINE` | `strokeGeometry` or stroke-width segment quad |

### Vector collider limits

- **12 vertices** per convex fixture (Planck/Box2D limit)
- **8 fixtures** maximum per body
- Concave outlines are **triangulated** into compound fixtures; very complex paths are simplified or fall back to a convex hull

Polygon bodies use an **area-weighted centroid** as the body anchor (not the bounding-box center). Rectangles and ellipses keep their existing center semantics.

## Current status

- Box2D (Planck) default engine with universal collision policy
- SimulationScene canonical input model
- Kinematic (Animated) bodies with Motion keyframe driving
- Optional frame boundary walls
- Bake to Figma Motion keyframes (`TRANSLATION_X/Y`, `ROTATION`)
- Simulate/Bake from saved physics config on every run
- Compound polygon colliders for vector-like shapes (POLYGON, STAR, VECTOR, BOOLEAN, LINE)
- Collider debug overlay draws compound fixture outlines after simulation
- Reset Everything restores layout size/pose and pre-bake timeline duration

### Reset Everything

Clears plugin-baked Motion tracks (manual keyframes preserved), restores the layout snapshot captured before bake (transform + width/height), restores the frame timeline duration, removes debug overlays, wipes all plugin-data keys, and saves an empty physics config.

### Known limitation

Planck/Box2D may lose sustained contact when a **large dynamic circle** rests on a **thin rotated static** surface (documented in tests). Adjust collider proportions or use boxes where needed.

### Not yet implemented

- Joints/connectors (Phase 7)
- AEmatic (keyframes + force deflection)
- Interactive sim preview canvas
