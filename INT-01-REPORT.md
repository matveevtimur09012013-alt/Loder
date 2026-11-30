# INT-01 — Integration & Stabilization report

## Scope and branch SHAs

- WP-01 — Client Performance: `70b0aea` (contained in `master`); `origin/master` at start: `3b17dba`.
- WP-02 — Smooth Rendering: `83328b52af2463eb46715bfa243a5fc1856a4712`.
- WP-03 — Collision & Navigation: `dcf1a197be66462a5b3d56914ba87460789b656c`.
- WP-04 — Staircase Transition: `5a05344`, `f0d4186169ac3f55474c70e226a40e54ba348ea5`.
- Integration merge commits: WP-02 `e5525c2`, WP-03 `87dabde`, WP-04 `ae6afe2`; integration/report commits follow.
- WP-01 is already merged into `master`; it was not merged a second time. Integration branch was created from `origin/master` without modifying `master` or removing source branches.
- Local stash `stash@{0}` was left untouched.

## Merge order and conflict resolution

1. WP-01 baseline: already present in `master` (`3b17dba`).
2. WP-02: merge commit `e5525c2`. `public/client.js` conflicted because WP-02 branched before the WP-01 merge. Kept the WP-01 renderer, cached geometries, instanced bushes, diagnostics, benchmark harness and shadow-refresh loop, then integrated WP-02 interpolation/snapshot buffers and smooth camera/entity rendering. Preserved the `benchmark` script and combined test commands.
3. WP-03: merge commit `87dabde`. `package.json` test command conflicted. Combined game, interaction, interpolation, navigation and stair tests without removing assertions; retained the WP-01 benchmark script.
4. WP-04: merge commit `ae6afe2`; WP-04 included WP-03 in its ancestry. Resolved `public/client.js` while retaining WP-01 optimizations and WP-02 interpolation, and bringing in WP-04 stair geometry, basement offsets, visual positioning and split ground-floor geometry. The first combined run caught missing floor-cutout geometry (40/41); this was restored from WP-04 and the rerun passed. A subsequent diff review found the WP-04 world-function import had replaced WP-01's instanced bushes with individual meshes; restored the original `InstancedMesh` implementation from the WP-02 integration parent in a separate integration fix. Tests and Docker build were rerun after this repair. No source assertions were weakened or removed.

## Verification results

| Stage/check | Result |
|---|---|
| `master` baseline `npm test` | Pass, 20/20 tests |
| After WP-02 merge | Pass, 24/24 tests |
| After WP-03 merge | Pass, 34/34 tests |
| After WP-04 merge | Pass, 41/41 tests |
| After restoring WP-01 instanced bushes | Pass, 41/41 tests |
| JavaScript syntax checks | Pass for server, game, navigation, stairs, client and interpolation modules |
| `docker compose config -q` | Pass |
| Docker image build | Pass: `loder:int-01` |
| Server tests | Pass, 1/1 |
| HTTP health smoke test | Pass; `/health` returned `ok: true` |
| WebSocket integration smoke test | Pass: solo movement, lone co-op movement, two-player co-op and distinct roles |
| Browser solo/coop gameplay and floor transition | Not executed visually in this environment |
| Browser FPS benchmark | Not executed; no controlled baseline and integration measurements saved |

The first standalone `npm run test:integration` attempt returned `ECONNREFUSED` because the integration test requires a server on port 3000. It passed after starting the built Docker image and rerunning against that server. A later module parse check found duplicate `previousRenderTime` and `updateVisuals` declarations in `public/client.js`; the obsolete renderer copy was removed so the module can load and register the Play button handler. The ES-module syntax check and 41-test suite pass after this repair. The Compose game-server was rebuilt/recreated and reports healthy; `/health` returns `ok: true`.

## Performance comparison

No numeric before/after FPS comparison is claimed. WP-01's benchmark harness is present, and its performance optimizations were preserved, but its run needs equivalent Chromium/GPU conditions and saved benchmark output for both revisions. The required 60 FPS threshold and no-regression claim therefore remain unverified.

## Remaining defects and acceptance criteria

| Criterion | Status |
|---|---|
| All four WP changes represented | Pass: WP-01 already on master; WP-02, WP-03 and WP-04 merged to integration branch |
| Automated tests | Pass: 41/41 |
| Server and client launch | Partial: built server and HTTP/WebSocket smoke tests pass; browser UI not manually exercised |
| No JavaScript errors / unhandled exceptions | Partial: syntax and server tests pass; browser console not inspected |
| Stable WebSocket connections | Partial: connection and short cooperative smoke test pass; soak/stress not run |
| FPS at least 60 | Unverified: browser benchmark not run |
| No material regression vs WP-01 benchmark | Unverified: no comparable results collected |
| Smooth player, monster and camera rendering | Automated interpolation tests pass; visual browser confirmation pending |
| Collision and navigation | Pass in automated navigation/collision tests |
| Floor transitions | Automated state/geometry tests pass; visual browser confirmation pending |
| Multiplayer and rescue | Automated gameplay tests and co-op smoke pass; long-running rescue scenario not browser-tested |
| Docker build and startup | Pass: image built, container ran, health endpoint and WebSocket smoke passed |

Integration is not declared fully accepted until browser Solo/Coop/floor-transition smoke tests and comparable FPS benchmarks are recorded.

## Pull Request

Integration branch: `https://github.com/matveevtimur09012013-alt/Loder/tree/integration/WP-01-04`. Draft PR #6 is open into `master`: https://github.com/matveevtimur09012013-alt/Loder/pull/6. It remains unmerged pending browser gameplay checks and comparable FPS results.
