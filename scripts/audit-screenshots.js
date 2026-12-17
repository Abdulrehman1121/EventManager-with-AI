import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9265;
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
  await sendPage('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const routes = [
    { name: '01_home_desktop', url: 'http://localhost:3000/' },
    { name: '02_marketplace_desktop', url: 'http://localhost:3000/marketplace' },
    { name: '03_planner_desktop', url: 'http://localhost:3000/planner' },
    { name: '04_budget_desktop', url: 'http://localhost:3000/budget' },
    { name: '05_dashboard_desktop', url: 'http://localhost:3000/dashboard' },
    { name: '06_vendor_dashboard_desktop', url: 'http://localhost:3000/vendor-dashboard' },
    { name: '07_admin_desktop', url: 'http://localhost:3000/admin' },
    { name: '08_janazah_desktop', url: 'http://localhost:3000/janazah-services' },
    { name: '09_listing_detail_desktop', url: 'http://localhost:3000/marketplace/item-v1' },
  ];

  for (const r of routes) {
    console.log(`Capturing Desktop: ${r.name}`);
    await sendPage('Page.navigate', { url: r.url });
    await delay(2000);
    const ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    writeFileSync(path.join(outputDir, `${r.name}.jpg`), Buffer.from(ss.data, 'base64'));
  }

  // Switch to mobile viewport (375x812)
  await sendPage('Emulation.setDeviceMetricsOverride', {
    width: 375,
    height: 812,
    deviceScaleFactor: 2,
    mobile: true,
  });

  const mobileRoutes = [
    { name: '01_home_mobile', url: 'http://localhost:3000/' },
    { name: '02_marketplace_mobile', url: 'http://localhost:3000/marketplace' },
    { name: '03_planner_mobile', url: 'http://localhost:3000/planner' },
    { name: '04_dashboard_mobile', url: 'http://localhost:3000/dashboard' },
  ];

  for (const r of mobileRoutes) {
    console.log(`Capturing Mobile: ${r.name}`);
    await sendPage('Page.navigate', { url: r.url });
    await delay(2000);
    const ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    writeFileSync(path.join(outputDir, `${r.name}.jpg`), Buffer.from(ss.data, 'base64'));
  }

  console.log('All audit screenshots saved to:', outputDir);
  ws.close();
  chromeProcess.kill();
  process.exit(0);
}

main().catch(err => {
  console.error('Audit screenshots failed:', err);
  process.exit(1);
});
