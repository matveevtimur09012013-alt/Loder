const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { setTimeout: delay } = require('node:timers/promises');

const url = process.env.GAME_URL || 'http://127.0.0.1:3001/?mode=solo&graphics=medium&debug=1&benchmark=1';
const warmupMs = Number(process.env.BENCH_WARMUP_MS || 10000);
const durationMs = Number(process.env.BENCH_DURATION_MS || 30000);
const launchTimeoutMs = 30000;
const launchMode = (process.env.BROWSER_MODE || process.env.BENCH_BROWSER_MODE || 'headless').toLowerCase();
if (!['headless', 'windowed'].includes(launchMode)) throw new Error('BROWSER_MODE must be "headless" or "windowed".');
if (!Number.isFinite(warmupMs) || !Number.isFinite(durationMs) || warmupMs < 0 || durationMs < 1000) throw new Error('Warmup must be nonnegative and duration at least 1000 ms.');

const isWindows = process.platform === 'win32';
const isExecutable = file => { try { return fs.statSync(file).isFile(); } catch { return false; } };
function runCapture(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, timeout: 3000 });
  return { status: result.status, stdout: result.stdout || '', stderr: result.error?.message || result.stderr || '' };
}
function findBrowser() {
  const override = process.env.CHROME_PATH;
  if (override) {
    const explicit = override.trim().replace(/^"|"$/g, '');
    if (isExecutable(explicit)) return explicit;
    if (!isWindows && isExecutable(path.resolve(explicit))) return path.resolve(explicit);
    throw new Error(`CHROME_PATH does not point to an existing browser executable: ${override}`);
  }
  const candidates = [];
  if (isWindows) {
    for (const root of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA, process.env.PROGRAMW6432].filter(Boolean)) {
      candidates.push(path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(root, 'Chromium', 'Application', 'chrome.exe'), path.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    }
    for (const key of ['HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe', 'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe', 'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe', 'HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe', 'HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe']) {
      const match = runCapture('reg.exe', ['query', key, '/ve']).stdout.match(/\sREG_(?:SZ|EXPAND_SZ)\s+(.+)$/im);
      if (match) candidates.push(match[1].trim().replace(/^"|"$/g, ''));
    }
  } else {
    for (const root of [process.env.HOME, '/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome', '/opt/microsoft/msedge', '/Applications/Google Chrome.app/Contents/MacOS', '/Applications/Microsoft Edge.app/Contents/MacOS'].filter(Boolean)) {
      candidates.push(...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'microsoft-edge', 'microsoft-edge-stable', 'msedge'].map(name => path.join(root, name)));
    }
    for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'microsoft-edge', 'microsoft-edge-stable', 'msedge']) {
      const result = runCapture('which', [name]);
      if (result.status === 0 && result.stdout.trim()) candidates.push(result.stdout.trim());
    }
  }
  const found = [...new Set(candidates)].find(isExecutable);
  if (found) return found;
  throw new Error('Could not find Chrome, Chromium, or Microsoft Edge. Install a supported browser or set CHROME_PATH to its executable.');
}
function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen({ host: '127.0.0.1', port: 0 }, () => {
      const { port } = server.address();
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}
function describeExit(code, signal) { return `Browser exited before DevTools was ready (exit code ${code === null ? 'unknown' : code}${signal ? `, signal ${signal}` : ''}).`; }
async function stopProcessTree(child, closed) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  if (!isWindows) {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { try { child.kill('SIGTERM'); } catch {} }
    await Promise.race([closed, delay(5000)]);
    if (child.exitCode === null && child.signalCode === null) {
      try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch {} }
      await Promise.race([closed, delay(5000)]);
    }
    return;
  }
  const result = spawnSync('taskkill.exe', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore', timeout: 10000 });
  if (result.error && child.exitCode === null && child.signalCode === null) throw new Error(`Could not terminate the browser process tree with taskkill: ${result.error.message}`);
  await Promise.race([closed, delay(5000)]);
}
async function waitFor(predicate, { timeoutMs = launchTimeoutMs, getDiagnostic, hasExited } = {}) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (getDiagnostic?.().includes('Process spawn error:')) throw new Error(getDiagnostic());
    if (hasExited?.()) throw new Error(getDiagnostic() || 'Browser exited before Chrome DevTools became available.');
    const result = await predicate();
    if (result) return result;
    await delay(100);
  }
  throw new Error(`Timed out after ${timeoutMs} ms waiting for Chrome DevTools.${getDiagnostic?.() || ' Browser process remained running without exposing its DevTools endpoint.'}`);
}
function renderingMode(renderer, webgl) {
  const reported = `${renderer || ''} ${webgl || ''}`;
  if (/swiftshader|llvmpipe|softpipe|software rasterizer|software rendering|microsoft basic render|warp device/i.test(reported)) return 'software';
  if (/nvidia|geforce|radeon|amd|intel.*(?:graphics|gpu)|apple m\d|adreno|mali/i.test(reported)) return 'hardware';
  return renderer ? 'driver-reported (verify GPU model)' : 'unknown';
}

(async () => {
  const browserPath = findBrowser();
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stitcher-benchmark-'));
  let socket, chrome, processClosed = Promise.resolve();
  let childError = null, exitInfo = null, stdout = '', stderr = '', stdoutTruncated = false, stderrTruncated = false;
  try {
    const devtoolsPort = await getFreePort();
    const args = ['--no-first-run', '--no-default-browser-check', '--disable-extensions', '--enable-gpu', '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${devtoolsPort}`, `--user-data-dir=${profileDir}`];
    if (launchMode === 'headless') args.push('--headless=new', '--enable-gpu');
    // Explicit software mode is intended only for headless CI smoke checks, never GPU acceptance.
    if (process.env.BENCH_SOFTWARE === '1') args.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage');
    args.push('about:blank');
    chrome = spawn(browserPath, args, { stdio: ['ignore', 'pipe', 'pipe'], detached: !isWindows, windowsHide: launchMode === 'headless' });
    const appendOutput = (current, chunk, markTruncated) => {
      const combined = current + chunk.toString();
      if (combined.length <= 16000) return combined;
      markTruncated();
      return combined.slice(-16000);
    };
    chrome.stdout.on('data', chunk => { stdout = appendOutput(stdout, chunk, () => { stdoutTruncated = true; }); });
    chrome.stderr.on('data', chunk => { stderr = appendOutput(stderr, chunk, () => { stderrTruncated = true; }); });
    chrome.once('error', error => { childError = error; });
    chrome.once('exit', (code, signal) => { exitInfo = { code, signal }; });
    processClosed = new Promise(resolve => chrome.once('close', resolve));
    const diagnostics = () => {
      const messages = [];
      if (childError) messages.push(`Process spawn error: ${childError.message}.`);
      if (exitInfo) messages.push(describeExit(exitInfo.code, exitInfo.signal));
      if (stdout.trim()) messages.push(`Browser stdout${stdoutTruncated ? ' (last 16000 characters)' : ''}: ${stdout.trim()}`);
      if (stderr.trim()) messages.push(`Browser stderr${stderrTruncated ? ' (last 16000 characters)' : ''}: ${stderr.trim()}`);
      return messages.length ? ` ${messages.join(' ')}` : '';
    };
    const versionResponse = await waitFor(async () => {
      try { const response = await fetch(`http://127.0.0.1:${devtoolsPort}/json/version`); return response.ok ? response : null; } catch { return null; }
    }, { getDiagnostic: diagnostics, hasExited: () => !!exitInfo });
    const browserInfo = await versionResponse.json();
    const targetsResponse = await fetch(`http://127.0.0.1:${devtoolsPort}/json/list`);
    if (!targetsResponse.ok) throw new Error(`Chrome DevTools returned HTTP ${targetsResponse.status} for /json/list.`);
    const targets = await targetsResponse.json();
    const page = targets.find(target => target.type === 'page');
    if (!page) throw new Error('Chrome DevTools started but the browser created no page target.');
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', () => reject(new Error('Could not connect to the Chrome DevTools WebSocket.')), { once: true });
    });
    let nextId = 1;
    const waiting = new Map(), pageErrors = [];
    socket.addEventListener('message', event => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.method === 'Runtime.exceptionThrown') pageErrors.push(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text || 'JavaScript exception');
      if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error') pageErrors.push(message.params.entry.text);
      if (message.id && waiting.has(message.id)) {
        const handlers = waiting.get(message.id);
        waiting.delete(message.id);
        if (message.error) handlers.reject(new Error(message.error.message));
        else handlers.resolve(message.result);
      }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Performance.enable');
    await send('Profiler.enable');
    await send('Profiler.setSamplingInterval', { interval: 1000 });
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await send('Runtime.addBinding', { name: 'benchmarkReady' });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: "addEventListener('benchmark-ready',()=>globalThis.benchmarkReady('ready'))" });
    const ready = new Promise(resolve => socket.addEventListener('message', event => {
      try { const message = JSON.parse(event.data); if (message.method === 'Runtime.bindingCalled' && message.params.name === 'benchmarkReady') resolve(); } catch {}
    }));
    await send('Page.navigate', { url });
    let hasFixedFixture = false;
    if (new URL(url).searchParams.get('benchmark')==='1') {
      await waitFor(async()=>{
        if(pageErrors.length)throw new Error('Game startup errors: '+pageErrors.join('\n'));
        return evaluate("typeof window.__benchmarkStats==='function'");
      },{timeoutMs:240000,getDiagnostic:()=> ' Loading or benchmark initialization did not finish.'});
      hasFixedFixture=true;
    } else try {
      await Promise.race([ready, delay(5000).then(() => { throw new Error('No local benchmark fixture; using the live game state.'); })]);
      hasFixedFixture = true;
    } catch { /* Historical client: collect live-scene timing only. */ }
    await send('Profiler.start');
    let initial;
    if (hasFixedFixture) initial = await evaluate('window.__benchmarkStats()');
    else {
      await waitFor(()=>evaluate("document.querySelector('#join-btn')?.disabled===false"),{timeoutMs:240000,getDiagnostic:()=> ' Game resources did not become ready.'});
      await evaluate("if(document.querySelector('#join-btn'))document.querySelector('#join-btn').click();true");
      await waitFor(async () => {
        if (pageErrors.length) throw new Error('Game startup errors: '+pageErrors.join('\n'));
        return evaluate("Boolean(document.querySelector('#game')&&!document.querySelector('#game').classList.contains('hidden'))");
      }, { timeoutMs: 30000, getDiagnostic: () => ' Game did not join. Browser errors: '+(pageErrors.join(' | ')||'none captured') });
      await delay(1000);
      initial = await evaluate(`window.__benchmarkStats?window.__benchmarkStats():(()=>{const gl=document.querySelector('canvas').getContext('webgl2')||document.querySelector('canvas').getContext('webgl'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return{width:document.querySelector('canvas').width,height:document.querySelector('canvas').height,dpr:devicePixelRatio,calls:null,triangles:null,geometries:null,materials:null,textures:null,lights:null,shadowLights:null,webgl:gl?.getParameter(gl.VERSION)||'unavailable',gpuRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',gpuVendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):'unavailable',gpuTimerQuery:false,jsHeap:performance.memory?.usedJSHeapSize??null,antialias:null,shadowEnabled:null,shadowMapSize:null}})()`);
    }
    if (warmupMs) await delay(warmupMs);
    if (pageErrors.length) throw new Error('Browser errors: '+pageErrors.join('\n'));
    if (process.env.BENCH_SCREENSHOT) { const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(process.env.BENCH_SCREENSHOT, Buffer.from(shot.data, 'base64')); }
    await evaluate(`window.__benchmarkSamples=[];window.__benchmarkLongTasks=[];window.__benchmarkObserver=new PerformanceObserver(list=>window.__benchmarkLongTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration}))));window.__benchmarkObserver.observe({entryTypes:['longtask']});window.__benchmarkStart=performance.now();window.__benchmarkEnd=window.__benchmarkStart+${durationMs};window.__benchmarkFrame=now=>{window.__benchmarkSamples.push(now-window.__benchmarkPrevious);window.__benchmarkPrevious=now;if(now<window.__benchmarkEnd)requestAnimationFrame(window.__benchmarkFrame);else window.__benchmarkDone=true};window.__benchmarkPrevious=performance.now();window.__benchmarkDone=false;requestAnimationFrame(window.__benchmarkFrame);true`);
    await waitFor(() => evaluate('window.__benchmarkDone'), { timeoutMs: durationMs + 30000 });
    if (pageErrors.length) throw new Error('Browser errors during benchmark: '+pageErrors.join('\n'));
    const profileResult = await send('Profiler.stop');
    const measured = await evaluate(`({samples:window.__benchmarkSamples||[],longTasks:window.__benchmarkLongTasks||[],stats:window.__benchmarkStats?window.__benchmarkStats():null,gpuFrameTimes:window.gpuFrameTimes||[],heap:performance.memory?{used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize,limit:performance.memory.jsHeapSizeLimit}:null})`);
    const cpuProfile = profileResult.profile, cpuSamples = new Map();
    for (let i = 0; i < cpuProfile.samples.length; i++) cpuSamples.set(cpuProfile.samples[i], (cpuSamples.get(cpuProfile.samples[i]) || 0) + (cpuProfile.timeDeltas[i] || 0));
    const nodes = new Map(cpuProfile.nodes.map(node => [node.id, `${node.callFrame.functionName || '(anonymous)'} (${node.callFrame.url.split('/').pop() || 'inline'})`]));
    const topCpu = [...cpuSamples].map(([id, microseconds]) => ({ function: nodes.get(id), selfMs: +(microseconds / 1000).toFixed(2) })).sort((a, b) => b.selfMs - a.selfMs).slice(0, 12);
    const frames = measured.samples.filter(Number.isFinite).sort((a, b) => a - b);
    const percentile = p => frames[Math.min(frames.length - 1, Math.max(0, Math.ceil(frames.length * p) - 1))] || null;
    const average = frames.reduce((sum, frame) => sum + frame, 0) / Math.max(1, frames.length);
    const slowestOnePercent = frames.slice(Math.floor(frames.length * .99));
    const renderer = initial.gpuRenderer || null;
    const webgl = initial.webgl || null;
    const result = {
      url, browser: { name: browserInfo.Browser || 'unknown', version: browserInfo['Browser-Version'] || browserInfo['User-Agent'] || 'unknown', executable: browserPath }, browserMode: launchMode,
      scene: hasFixedFixture ? 'fixed deterministic fixture' : 'live game state', viewport: `${initial.width}x${initial.height}`, dpr: initial.dpr,
      warmupMs, durationMs, frameCount: frames.length, averageFps: +(1000 / average).toFixed(2),
      onePercentLowFps: +(1000 / (slowestOnePercent.reduce((sum, frame) => sum + frame, 0) / Math.max(1, slowestOnePercent.length))).toFixed(2),
      frameTimeMs: { average: +average.toFixed(2), p50: +percentile(.5).toFixed(2), p95: +percentile(.95).toFixed(2), p99: +percentile(.99).toFixed(2), over50ms: frames.filter(frame => frame > 50).length },
      renderer: { gpuName: renderer, gpuVendor: initial.gpuVendor || null, gpuRenderer: renderer, webgl, renderingMode: renderingMode(renderer, webgl), gpuTimerQuerySupported: initial.gpuTimerQuery,
        gpuFrameTimeMs: measured.gpuFrameTimes.length ? { average: +(measured.gpuFrameTimes.reduce((a, b) => a + b, 0) / measured.gpuFrameTimes.length).toFixed(2), p95: +[...measured.gpuFrameTimes].sort((a, b) => a - b)[Math.ceil(measured.gpuFrameTimes.length * .95) - 1].toFixed(2) } : null,
        antialias: initial.antialias, shadowEnabled: initial.shadowEnabled, shadowMapSize: initial.shadowMapSize },
      render: { drawCalls: initial.calls, triangles: initial.triangles, geometries: initial.geometries, materials: initial.materials, textures: initial.textures, lights: initial.lights, shadowLights: initial.shadowLights },
      memory: { jsHeap: measured.heap, chromeProcessesPrivateBytes: null }, longTaskCount: measured.longTasks.length,
      longTasksOver50ms: measured.longTasks.filter(task => task.duration > 50).length, topCpuProfileSelfTime: topCpu,
      notes: ['Main-thread frame intervals use requestAnimationFrame.', 'Hardware rendering must be verified from the reported GPU/WebGL renderer; software renderers are explicitly identified.', 'GPU frame time is measured with EXT_disjoint_timer_query_webgl2 when available; a null value means the browser did not expose a supported query.', 'Memory is renderer JS heap; Chrome process private bytes were not exposed by the local Chromium build.']
    };
    console.log(JSON.stringify(result, null, 2));
  } finally {
    if (socket && socket.readyState === WebSocket.OPEN) socket.close();
    if (chrome) await stopProcessTree(chrome, processClosed);
    try { fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 }); }
    catch (error) { throw new Error(`Could not remove temporary browser profile ${profileDir}: ${error.message}`, { cause: error }); }
    if (fs.existsSync(profileDir)) throw new Error(`Temporary browser profile still exists after cleanup: ${profileDir}`);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
