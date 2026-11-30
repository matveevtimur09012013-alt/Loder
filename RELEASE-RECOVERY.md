# Release recovery — verification report

Status: **RELEASE CANDIDATE / NOT ACCEPTED**. This is an implementation branch, not a release declaration.

Base: `bbbc0b528e31fbe134e01f5a481952292f795307` (master). Existing game stack and gameplay objectives are preserved.

## Implemented

- Authoritative session/input handling: role handoff on disconnect, stale input timeout, bounded WebSocket messages and slow-client backpressure.
- Companion AI: reachable pickups, inventory delivery before new pickups, continuous navigation, rescue priority.
- Ritual: emergency freeze, timer, rollback and capture state fixes.
- Navigation: aligned grid with doorway centers, accurate waypoint arrival, collision boundary tolerance, reachable entry distinct from boarded north window, patrol window breaking and safe dropped-item positions.
- Staircase: directional controls, reversible progress, bounded lateral movement, blocked upper-floor void, repaired risers and rails; render-space interpolation across landings.
- Rendering: local procedural material maps and world-scale box UVs, improved lighting, roof/ceiling, furniture details, original articulated characters with gait/carry poses, visible wire cocoons.
- Camera and UI: local mouse orientation is no longer overwritten by snapshots, view-space interpolation, shoulder view during carry with obstacle checks, end/disconnect screens, menu and compact HUD.

## Verification performed

- 51/51 synchronous test scenarios executed from repository source in an isolated JavaScript runtime using a small in-memory CommonJS/assertion adapter. This is **not** the native Node.js Test Runner command and does not replace it.
- Syntax parsed for changed browser/server JavaScript modules (imports/exports stripped only for the parser check).
- Three deterministic solo simulations with the monster despawned finished all item deliveries and the 60-second ritual; simulated completion approximately 119–131 seconds before the final navigation alignment change. The regression suite repeats the full solo delivery scenario on the final navigation code.
- Five injected carry scenarios from different rooms, yard and basement finished in COCOONED, followed by successful rescue and FREE. These are controlled simulation checks, not manual multiplayer sessions.
- GitHub Actions configuration uses existing npm test, HTTP test, Docker Compose, WebSocket integration and a short headless benchmark. Its result must be checked independently.

## Remaining release gates / limitations

- Native Node test runner, WebSocket and Docker execution, Chrome rendering and actual user gameplay have not been confirmed in the local execution environment: GitHub/npm network access unavailable, dependencies not installed. CI results are separate.
- No real GPU FPS/frametime measurement; the 60 FPS target is not certified.
- No full Rapier migration, full XYZ collision world, or skinned licensed GLB models. The original GDD's two logical zones remain, connected by improved directional staircase movement; character and materials are original procedural assets. These are interim solutions, not a claim that all Recovery WPs are completed.
- The main entrance is moved to (16,6), distinct from north window (13,6); this resolves the previous shared opening deadlock and is a small map decision for owner review.
- Item drop on the stair segment is temporarily disallowed to prevent unreachable drops; full item physics on stairs is outstanding.
- No client-side movement prediction/reconciliation; authoritative positions are interpolated, local mouse rotation is immediate. The carry camera may hide the local carrier model if no safe shoulder offset exists.
- Owner visual review of materials, models, lighting, stairs, capture and full Solo/Coop sessions required. Do not merge or tag as release until gates pass.

No changes to master, backlog, or production deployment. No new runtime dependencies or external assets.
