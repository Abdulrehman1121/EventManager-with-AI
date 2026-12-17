import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9288;
const outputDir = path.join(process.cwd(), 'audit_screenshots', 'v5');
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

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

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

  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(msg.error);
      else p.resolve(msg.result);
    }
  };

  await new Promise((r) => (ws.onopen = r));
  await send('Target.setDiscoverTargets', { discover: true });
  const targets = await send('Target.getTargets');
  const pageTarget = targets.targetInfos.find((t) => t.type === 'page');
  const { sessionId } = await send('Target.attachToTarget', {
    targetId: pageTarget.targetId,
    flatten: true,
  });

  function sendPage(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, sessionId, method, params }));
    });
  }

  await sendPage('Page.enable');

  // 1. DESKTOP CAPTURES (1440x900)
  await sendPage('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const desktopRoutes = [
    { name: 'v5_01_home_desktop', url: 'http://localhost:3000/' },
    { name: 'v5_02_marketplace_desktop', url: 'http://localhost:3000/marketplace' },
    { name: 'v5_03_marketplace_filtered_desktop', url: 'http://localhost:3000/marketplace?city=Karachi&category=venue' },
    { name: 'v5_04_listing_detail_desktop', url: 'http://localhost:3000/marketplace/item-v1' },
    { name: 'v5_05_janazah_desktop', url: 'http://localhost:3000/janazah-services' },
    { name: 'v5_06_planner_desktop', url: 'http://localhost:3000/planner' },
    { name: 'v5_07_budget_desktop', url: 'http://localhost:3000/budget' },
    { name: 'v5_08_dashboard_desktop', url: 'http://localhost:3000/dashboard' },
    { name: 'v5_09_vendor_dashboard_desktop', url: 'http://localhost:3000/vendor-dashboard' },
    { name: 'v5_10_admin_desktop', url: 'http://localhost:3000/admin' },
  ];

  for (const r of desktopRoutes) {
    console.log(`Capturing Desktop: ${r.name}`);
    await sendPage('Page.navigate', { url: r.url });
    await delay(2200);
    const ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    writeFileSync(path.join(outputDir, `${r.name}.jpg`), Buffer.from(ss.data, 'base64'));
  }

  // 2. MOBILE CAPTURES (390x844 - iPhone 14 / modern smartphone)
  await sendPage('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });

  const mobileRoutes = [
    { name: 'v5_11_home_mobile', url: 'http://localhost:3000/' },
    { name: 'v5_12_marketplace_mobile', url: 'http://localhost:3000/marketplace' },
    { name: 'v5_13_listing_detail_mobile', url: 'http://localhost:3000/marketplace/item-v1' },
    { name: 'v5_14_janazah_mobile', url: 'http://localhost:3000/janazah-services' },
  ];

  for (const r of mobileRoutes) {
    console.log(`Capturing Mobile: ${r.name}`);
    await sendPage('Page.navigate', { url: r.url });
    await delay(2200);
    const ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    writeFileSync(path.join(outputDir, `${r.name}.jpg`), Buffer.from(ss.data, 'base64'));
  }

  console.log('All V5 audit screenshots captured successfully in:', outputDir);
  ws.close();
  chromeProcess.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('V5 Screenshot capture failed:', err);
  if (chromeProcess) chromeProcess.kill();
  process.exit(1);
});
