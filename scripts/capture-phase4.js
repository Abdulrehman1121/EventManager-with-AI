import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9267;
const outputDir = path.join(process.cwd(), 'audit_screenshots');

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

  // Desktop Marketplace
  console.log('Capturing Desktop Marketplace...');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/marketplace' });
  await delay(2500);
  let ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(outputDir, '02_marketplace_desktop.jpg'), Buffer.from(ss.data, 'base64'));

  // Desktop Listing Detail
  console.log('Capturing Desktop Listing Detail...');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/marketplace/item-v1' });
  await delay(2500);
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(outputDir, '09_listing_detail_desktop.jpg'), Buffer.from(ss.data, 'base64'));

  // Mobile Marketplace
  await sendPage('Emulation.setDeviceMetricsOverride', {
    width: 375,
    height: 812,
    deviceScaleFactor: 2,
    mobile: true,
  });

  console.log('Capturing Mobile Marketplace...');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/marketplace' });
  await delay(2500);
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(outputDir, '02_marketplace_mobile.jpg'), Buffer.from(ss.data, 'base64'));

  // Mobile Listing Detail
  console.log('Capturing Mobile Listing Detail...');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/marketplace/item-v1' });
  await delay(2500);
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(outputDir, '09_listing_detail_mobile.jpg'), Buffer.from(ss.data, 'base64'));

  console.log('Screenshots captured successfully.');
  ws.close();
  chromeProcess.kill();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
