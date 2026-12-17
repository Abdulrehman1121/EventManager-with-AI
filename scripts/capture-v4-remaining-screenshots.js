import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9277;
const outputDir = path.join(process.cwd(), 'audit_screenshots');
if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}

const chromeProcess = spawn(chromeExe, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  `--remote-debugging-port=${port}`,
  'about:blank',
]);

const delay = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  await delay(2500);
  const versionRes = await fetch(`http://127.0.0.1:${port}/json/version`);
  const { webSocketDebuggerUrl } = await versionRes.json();
  const ws = new WebSocket(webSocketDebuggerUrl);

  let idCounter = 1;
  const pending = new Map();
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(msg.error);
      else p.resolve(msg.result);
    }
  };

  await new Promise(r => ws.onopen = r);
  await send('Target.setDiscoverTargets', { discover: true });
  const targets = await send('Target.getTargets');
  const pageTarget = targets.targetInfos.find(t => t.type === 'page');
  const { sessionId } = await send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true });

  function sendPage(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, sessionId, method, params }));
    });
  }

  await sendPage('Page.enable');

  const routes = [
    { name: '04_budget', path: '/budget' },
    { name: '05_dashboard', path: '/dashboard' },
    { name: '06_vendor_dashboard', path: '/vendor-dashboard' },
    { name: '07_admin', path: '/admin' },
    { name: '08_janazah', path: '/janazah-services' },
  ];

  for (const route of routes) {
    // 1. Desktop
    await sendPage('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    console.log(`Navigating to ${route.path} (desktop)...`);
    await sendPage('Page.navigate', { url: `http://localhost:3000${route.path}` });
    await delay(2000);

    const desktopSs = await sendPage('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 85,
    });
    writeFileSync(path.join(outputDir, `${route.name}_desktop.jpg`), Buffer.from(desktopSs.data, 'base64'));
    console.log(`Captured ${route.name}_desktop.jpg`);

    // 2. Mobile
    await sendPage('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true,
    });
    console.log(`Navigating to ${route.path} (mobile)...`);
    await delay(1000);

    const mobileSs = await sendPage('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 85,
    });
    writeFileSync(path.join(outputDir, `${route.name}_mobile.jpg`), Buffer.from(mobileSs.data, 'base64'));
    console.log(`Captured ${route.name}_mobile.jpg`);
  }

  console.log('All remaining screenshots captured successfully!');
  ws.close();
  chromeProcess.kill();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  chromeProcess.kill();
  process.exit(1);
});
