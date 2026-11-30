# Reproducible client performance benchmark

The harness fixes Chromium's viewport at 1280x720 and device scale factor at 1, uses a 10-second warm-up followed by a 30-second sample, records requestAnimationFrame intervals, Long Tasks, a Chrome CPU sampling profile, WebGL renderer/resource counters, JS heap, and GPU time where `EXT_disjoint_timer_query_webgl2` is available. The client benchmark fixture freezes a deterministic co-op scene (players, monster, four world items, and windows) and disables WebSocket state updates after fixture setup. On revisions without the fixture, it joins the live solo game; that fallback is **not scene-identical** and cannot be used as a controlled revision comparison.

## Run on the local computer

Start the project first and leave the browser viewport/device settings unchanged. On Windows PowerShell:

```powershell
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:GAME_URL = 'http://127.0.0.1:3001/?mode=solo&graphics=medium&debug=1&benchmark=1'
$env:BENCH_WARMUP_MS = '10000'
$env:BENCH_DURATION_MS = '30000'
npm run benchmark
```

On another OS, set `CHROME_PATH` to the local Chrome/Chromium executable and change `GAME_URL` to the project's reachable URL. Each run prints a JSON report. Preserve the JSON per revision and compare only reports with identical URL scene, viewport, DPR, browser version, GPU renderer, preset, and warm-up/sample durations. For the baseline pre-WP-01 commit, the fixture is not present, so only the live-game result can be collected without adding harness-only code to that historical worktree; label it as a non-equivalent baseline rather than presenting it as controlled.

## Supported query parameters

- `graphics=low|medium|high`: selects the preset (defaults to `medium`).
- `debug=1`: shows frame-time, CPU sync, raycast/message rate, render counts, and resource counts.
- `benchmark=1`: starts the deterministic fixture and skips player inputs/state replacement after setup.
- `aa=0|1`, `shadow=256..4096`, and `shadows=0|1`: explicit overrides for controlled experiments.

The report deliberately emits `gpuFrameTimeMs: null` when the browser lacks a disjoint timer-query extension, and marks Chrome process private-byte usage unavailable if it cannot be obtained. JS heap is not a proxy for total GPU or process memory.
