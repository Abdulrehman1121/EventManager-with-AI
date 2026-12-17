import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9299;
const outputDir = path.join(process.cwd(), 'audit_screenshots', 'v6');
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
  await sendPage('Runtime.enable');

  // Set Desktop resolution
  await sendPage('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // 1. Planner Wizard
  console.log('Capturing v6_01_planner_wizard_desktop');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/planner' });
  await delay(2500);
  let ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(path.join(outputDir, 'v6_01_planner_wizard_desktop.jpg'), Buffer.from(ss.data, 'base64'));

  // Navigate through wizard to generate plan
  console.log('Generating AI Plan in browser...');
  // Click continue step 1 -> 2
  await sendPage('Runtime.evaluate', { expression: `document.getElementById('wizard-continue-btn')?.click()` });
  await delay(600);
  // Click continue step 2 -> 3
  await sendPage('Runtime.evaluate', { expression: `document.getElementById('wizard-continue-btn')?.click()` });
  await delay(600);
  // Click continue step 3 -> 4
  await sendPage('Runtime.evaluate', { expression: `document.getElementById('wizard-continue-btn')?.click()` });
  await delay(600);
  // Click Generate Plan
  await sendPage('Runtime.evaluate', { expression: `document.getElementById('wizard-generate-btn')?.click()` });
  await delay(4500);

  // 2. Active Plan Results with Live Interactive Budget Bar
  console.log('Capturing v6_02_planner_plan_active_desktop');
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(path.join(outputDir, 'v6_02_planner_plan_active_desktop.jpg'), Buffer.from(ss.data, 'base64'));

  // 3. Open Vendor Comparison Modal
  console.log('Opening Vendor Comparison Modal...');
  await sendPage('Runtime.evaluate', {
    expression: `
      const buttons = Array.from(document.querySelectorAll('button'));
      const compareBtn = buttons.find(b => b.textContent.includes('Compare Side-by-Side'));
      if (compareBtn) compareBtn.click();
    `,
  });
  await delay(1200);
  console.log('Capturing v6_03_planner_compare_modal_desktop');
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(path.join(outputDir, 'v6_03_planner_compare_modal_desktop.jpg'), Buffer.from(ss.data, 'base64'));

  // Close comparison modal by clicking close button
  await sendPage('Runtime.evaluate', {
    expression: `
      const closeBtn = document.querySelector('button[aria-label="Close comparison modal"]');
      if (closeBtn) closeBtn.click();
    `,
  });
  await delay(1200);

  // 4. Open All Matching Vendors Modal
  console.log('Opening All Matching Vendors Modal...');
  await sendPage('Runtime.evaluate', {
    expression: `document.getElementById('view-all-venue')?.click()`,
  });
  await delay(1500);
  console.log('Capturing v6_04_planner_all_vendors_modal_desktop');
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(path.join(outputDir, 'v6_04_planner_all_vendors_modal_desktop.jpg'), Buffer.from(ss.data, 'base64'));

  // 5. Customer Dashboard with Bookings Lifecycle
  console.log('Capturing v6_05_dashboard_bookings_lifecycle_desktop');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/dashboard?tab=bookings' });
  await delay(2500);
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(path.join(outputDir, 'v6_05_dashboard_bookings_lifecycle_desktop.jpg'), Buffer.from(ss.data, 'base64'));

  // 6. Mobile captures (390x844)
  await sendPage('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });

  console.log('Capturing v6_06_planner_mobile');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/planner' });
  await delay(2500);
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(path.join(outputDir, 'v6_06_planner_mobile.jpg'), Buffer.from(ss.data, 'base64'));

  console.log('Capturing v6_07_dashboard_bookings_mobile');
  await sendPage('Page.navigate', { url: 'http://localhost:3000/dashboard?tab=bookings' });
  await delay(2500);
  ss = await sendPage('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(path.join(outputDir, 'v6_07_dashboard_bookings_mobile.jpg'), Buffer.from(ss.data, 'base64'));

  console.log('All V6 audit screenshots saved to:', outputDir);
  ws.close();
  chromeProcess.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('V6 Screenshot capture failed:', err);
  if (chromeProcess) chromeProcess.kill();
  process.exit(1);
});
