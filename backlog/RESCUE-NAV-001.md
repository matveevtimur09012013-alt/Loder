# RESCUE-NAV-001 — Rescue interaction point is unreachable

Status: **Pre-existing; assigned to WP-03**

Affected test: `test/rescue.integration.js`. Scope for correction: WP-03 navigation/collision work (`src/game.js` and navigation subsystem). Do not patch this issue as WP-01 client work.

## Reproduction

1. Start the project with Docker Compose, or run the game server on port 3000.
2. Set `GAME_WS=ws://127.0.0.1:3000/ws` (use the actual published server port when different).
3. Run `node test/rescue.integration.js` from a workspace with the `ws` dependency available.
4. The test creates a co-op room and attempts to move the rescuer for 30 input/state iterations toward the cocoon interaction station before attempting rescue.

## Expected behaviour

The rescuer navigates to the interaction point outside the selected cocoon, reaches interaction range, holds interact, and frees the cocooned partner. The rescued player becomes `FREE` and receives the existing invulnerability grant.

## Actual behaviour

The test chooses a target based on the trapped player's serialized spawn: `(103.05, 14)` when x < 108, otherwise `(113.05, 14)`. Note: the game's `cocoonInteractionPoint()` currently returns `(103.05, 14)` for the left cocoon and `(115.15, 14)` for the right cocoon, so the test's right-side target does not match the game helper.

The test also mutates `victim` and `rescuerPlayer` in the received state snapshot; those are client-side JSON objects, not authoritative server state. It then starts steering from the server's actual surface spawn directly toward a basement target for only 30 input iterations, without navigating through the staircase/transition. In the reproduced run, the rescuer remains at `(13.949529729669095, 12.082415094239899)` and the test exits before rescue interaction begins with:

`rescuer could not reach interaction point: 13.949529729669095,12.082415094239899`

The failing assertion compares the rescuer's final coordinates against the station interaction point; this is a movement/path-reachability failure rather than failure of the rescue-duration rule itself.

## Reproduction comparison

The exact same `test/rescue.integration.js` and unchanged `server.js`/`src/game.js` were exercised against isolated server images built from three commits, using the same container/Node runtime and script:

| Revision | Result |
|---|---|
| Pre-WP-01 parent `a74a53f` (`dc5703a^`) | Fails with the same unreachable-coordinate assertion |
| WP-01 base `dc5703a` | Fails with the same unreachable-coordinate assertion |
| WP-01 final client commit `70b0aeaf0434f0e1780586fb4ed8f6f2ef474db9` | Fails with the same unreachable-coordinate assertion |

The failure exists before WP-01 and is unchanged across all three server implementations; it is not a WP-01 client-performance regression. The concrete test defects above mean this failure alone does not prove that live rescue navigation is broken. WP-03 should first correct the integration setup/target and add a valid end-to-end navigation reproduction, then fix any server-side navigation defect demonstrated by that test. Server/gameplay protocol files were unchanged by WP-01.

## WP-03 investigation targets

- Correct the test's right-cocoon interaction point to match `cocoonInteractionPoint()`.
- Make cocoon/player setup authoritative on the server (or add a test-only deterministic fixture); do not treat mutations to the client snapshot as server changes.
- Navigate via the actual staircase/transition before steering toward the basement station; allow enough simulation ticks for the complete route.
- Then follow the authoritative server-side path from spawn coordinates to the chosen cocoon interaction point through `movePlayer()` and `positionFree()`.
- Reproduce for both left and right cocoon stations and record the intended station coordinates before movement.
- Check for blocked routes/doorway constraints and whether the test's fixed 30-iteration steering strategy is insufficient or the route is genuinely unreachable.
- Add deterministic navigation regression coverage and update the integration scenario only alongside the WP-03 navigation correction.
- Preserve game protocol and rescue interaction timing/mechanics unless a separately reviewed requirement changes them.

## Ownership boundary

WP-03 owns the correction. WP-01 accepted with limitations and did not modify server movement or rescue mechanics. Keep this issue open until the WP-03 reproduction and rescue integration test pass.
