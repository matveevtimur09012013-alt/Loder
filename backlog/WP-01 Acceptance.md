# WP-01 — Acceptance & Closure

Status: **ACCEPTED WITH LIMITATIONS**

Implementation commit: `70b0aeaf0434f0e1780586fb4ed8f6f2ef474db9` on branch `WP-01`.

## Accepted benchmark results

Hardware benchmark: NVIDIA GeForce RTX 5070 Ti, Chrome 158, Windows, headless Chromium, hardware WebGL, fixed deterministic fixture, viewport 1280x720, DPR 1, Low/Medium/High preset, warm-up 10 s, sample 30 s (Medium); short preset comparisons used 1 s warm-up and 5 s sample.

| Preset / run | Average FPS | 1% low FPS | P95 / P99 frame | >50 ms frames | GPU frame average / P95 |
|---|---:|---:|---:|---:|---:|
| Low, short | 99.74 | 68.87 | 10.1 / 10.2 ms | 0 | 2.36 / 3.81 ms |
| Medium, short | 99.94 | 82.10 | 10.1 / 10.2 ms | 0 | 2.57 / 4.12 ms |
| High, short | 100.01 | 97.72 | 10.1 / 10.2 ms | 0 | 2.35 / 4.01 ms |
| Medium, full | 99.97 | 97.50 | 10.1 / 10.2 ms | 0 | 2.43 / 3.68 ms |

Full Medium run render counters: 50 draw calls, 2028 triangles, 51 geometries, 29 materials, 2 textures, 5 lights, 2 shadow-casting lights. JS heap: 12,541,342 bytes used, 17,407,586 bytes allocated, 4,395,630,592-byte limit. Chrome process private bytes were unavailable. No long tasks over 50 ms were observed.

## Measurement limitations

- The available hardware was an RTX 5070 Ti; acceptance applies conditionally to this device and is not evidence for unspecified weaker target hardware.
- The deterministic fixture freezes client game-state updates after setup. It is not a live multiplayer/network-load performance test.
- Benchmark was headless Chromium; a separately reported interactive/windowed run was short. Frame pacing and compositor behaviour can differ in a normal browser window.
- The 1280x720 viewport is fixed. 1920x1080 has not been measured.
- No prolonged memory-leak soak was performed; stable resource counts in short runs do not prove long-run stability.
- No Linux run was performed.
- No post-WP-02–WP-06 integrated benchmark has been run.
- Browser JS heap is not total process or GPU memory; Chrome process private bytes were not collected.
- 60 FPS is met on the measured system, with frame P95 well under 20 ms, but is not asserted for untested equipment/configurations.

## Validation

- `npm test`: 20/20 passed.
- Server health test: passed.
- Mode and repair integration tests: passed.
- Browser smoke: no JavaScript errors; four ritual slots rendered.
- Rescue integration remains blocked by the pre-existing `RESCUE-NAV-001` defect; see `backlog/RESCUE-NAV-001.md`.
- Linux compatibility, 1080p, weak GPUs, live multiplayer, long memory soak, and post-WP-02–WP-06 benchmark remain deferred as listed above.

No merge was performed by this change.
