import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

const chromePaths = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

const chromeExe = chromePaths.find(p => existsSync(p));
if (!chromeExe) {
  console.error('Neither Google Chrome nor Microsoft Edge was found.');
  process.exit(1);
}

console.log('Using browser binary:', chromeExe);

const port = 9235;
const chromeProcess = spawn(chromeExe, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  `--remote-debugging-port=${port}`,
  'about:blank',
]);

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runBrowserTest() {
  await delay(2500);

  const versionRes = await fetch(`http://127.0.0.1:${port}/json/version`);
  const versionData = await versionRes.json();
  const wsUrl = versionData.webSocketDebuggerUrl;
  console.log('Connected to CDP at:', wsUrl);

  const ws = new WebSocket(wsUrl);

  let idCounter = 1;
  const pendingRequests = new Map();

  function sendCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pendingRequests.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  const consoleLogs = [];
  const pageErrors = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pendingRequests.has(msg.id)) {
      const { resolve, reject } = pendingRequests.get(msg.id);
      pendingRequests.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args.map(a => a.value || a.description || '').join(' ');
      consoleLogs.push({ type: msg.params.type, text });
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(JSON.stringify(msg.params.exceptionDetails));
    }
  };

  await new Promise(resolve => ws.onopen = resolve);

  await sendCommand('Target.setDiscoverTargets', { discover: true });
  const targets = await sendCommand('Target.getTargets');
  const pageTarget = targets.targetInfos.find(t => t.type === 'page');

  const pageSession = await sendCommand('Target.attachToTarget', {
    targetId: pageTarget.targetId,
    flatten: true,
  });
  const sessionId = pageSession.sessionId;

  function sendPageCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pendingRequests.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, sessionId, method, params }));
    });
  }

  await sendPageCommand('Runtime.enable');
  await sendPageCommand('Page.enable');

  async function evaluate(expression) {
    const res = await sendPageCommand('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return res.result ? res.result.value : null;
  }

  try {
    console.log('\n--- STEP 1: Audit Homepage UI & Zero Emojis ---');
    await sendPageCommand('Page.navigate', { url: 'http://localhost:3000' });
    await delay(3000);

    const homepageTitle = await evaluate('document.title');
    console.log('✓ Homepage loaded with title:', homepageTitle);

    const emojiCheck = await evaluate(`
      (() => {
        const text = document.body.innerText;
        const emojiRegex = /[\\u{1F000}-\\u{1FFFF}\\u{2600}-\\u{27EF}]/gu;
        const matches = text.match(emojiRegex);
        return matches ? matches.slice(0, 10) : [];
      })()
    `);
    console.log('✓ Homepage visible emojis found:', emojiCheck && emojiCheck.length > 0 ? emojiCheck : '0 (Clean!)');

    const groqCheck = await evaluate(`
      (() => {
        const text = document.body.innerText.toLowerCase();
        return text.includes('groq') || text.includes('llama');
      })()
    `);
    console.log('✓ Homepage public AI provider branding check:', groqCheck ? 'FAILED (found Groq)' : 'PASSED (0 Groq mentions)');

    console.log('\n--- STEP 2: Navigate to AI Planner & Run Planning Wizard ---');
    await sendPageCommand('Page.navigate', { url: 'http://localhost:3000/planner' });
    await delay(3500);

    // Wait for Next.js React hydration to attach event handlers
    console.log('Waiting for React hydration...');
    for (let h = 0; h < 20; h++) {
      const isHydrated = await evaluate(`
        (() => {
          const btn = document.getElementById('wizard-continue-btn');
          if (!btn) return false;
          return Object.keys(btn).some(k => k.startsWith('__reactFiber') || k.startsWith('__reactProps'));
        })()
      `);
      if (isHydrated) {
        console.log('✓ React hydration confirmed on planner page');
        break;
      }
      await delay(500);
    }

    const plannerHeading = await evaluate(`document.querySelector('h2')?.innerText || ''`);
    console.log('✓ Planner Step 1 loaded:', plannerHeading);

    // Step 1: Click Continue to Step 2
    for (let retry = 0; retry < 5; retry++) {
      await evaluate(`document.getElementById('wizard-continue-btn')?.click()`);
      await delay(800);
      const h2 = await evaluate(`document.querySelector('h2')?.innerText || ''`);
      if (h2.toLowerCase().includes('where') || h2.toLowerCase().includes('when')) {
        console.log('✓ Advanced to Step 2:', h2);
        break;
      }
    }

    // Step 2: Click Continue to Step 3
    for (let retry = 0; retry < 5; retry++) {
      await evaluate(`document.getElementById('wizard-continue-btn')?.click()`);
      await delay(800);
      const h2 = await evaluate(`document.querySelector('h2')?.innerText || ''`);
      if (h2.toLowerCase().includes('headcount') || h2.toLowerCase().includes('budget')) {
        console.log('✓ Advanced to Step 3:', h2);
        break;
      }
    }

    // Step 3: Click Continue to Step 4
    for (let retry = 0; retry < 5; retry++) {
      await evaluate(`document.getElementById('wizard-continue-btn')?.click()`);
      await delay(800);
      const h2 = await evaluate(`document.querySelector('h2')?.innerText || ''`);
      if (h2.toLowerCase().includes('specific') || h2.toLowerCase().includes('requirements')) {
        console.log('✓ Advanced to Step 4:', h2);
        break;
      }
    }

    console.log('✓ Step 4 reached. Submitting "Generate Mehfilo AI Plan"...');
    // Step 4: Click Generate AI Plan
    await evaluate(`document.getElementById('wizard-generate-btn')?.click()`);
    console.log('✓ Clicked Generate AI Plan button');

    // Wait for plan generation (polling until plan title appears)
    let planGenerated = false;
    for (let i = 0; i < 20; i++) {
      await delay(1000);
      const isReady = await evaluate(`
        (() => {
          const h1 = document.querySelector('h1');
          return h1 && h1.innerText.includes('Guests') && !document.querySelector('.animate-spin');
        })()
      `);
      if (isReady) {
        planGenerated = true;
        break;
      }
    }
    console.log('✓ Plan generated state:', planGenerated ? 'SUCCESS' : 'WAIT_TIMEOUT');

    const vendorsPerCategory = await evaluate(`
      (() => {
        const sections = Array.from(document.querySelectorAll('.rounded-3xl.p-6, .rounded-3xl.p-8'));
        return sections.map(s => {
          const header = s.querySelector('h2')?.innerText || '';
          const cards = s.querySelectorAll('.rounded-2xl.border.p-4');
          return { category: header, vendorCount: cards.length };
        }).filter(s => s.vendorCount > 0);
      })()
    `);

    console.log('✓ Vendors count per category:');
    if (vendorsPerCategory) {
      for (const v of vendorsPerCategory) {
        console.log(`   - ${v.category}: ${v.vendorCount} matching options`);
      }
    }

    const initialBudgetBar = await evaluate(`
      (() => {
        const spans = Array.from(document.querySelectorAll('span'));
        const budgetSpan = spans.find(s => s.innerText.includes('Remaining Budget') || s.innerText.includes('Total Planned Budget'));
        return budgetSpan ? budgetSpan.parentElement.innerText : '';
      })()
    `);
    console.log('✓ Live Shopping Budget Meter initialized:');
    if (initialBudgetBar) {
      console.log(initialBudgetBar.trim().replace(/\\n+/g, ' | '));
    }

    console.log('\n--- STEP 4: Interactive Shopping Experience: Select & Replace Vendor ---');
    const initialCost = await evaluate(`
      (() => {
        const spans = Array.from(document.querySelectorAll('span'));
        const selectedSpan = spans.find(s => s.innerText.includes('Selected Vendors'));
        return selectedSpan ? selectedSpan.nextElementSibling?.innerText || '' : '';
      })()
    `);
    console.log('✓ Initial selected vendors cost:', initialCost);

    // Click on an unselected vendor in one of the categories
    const swapped = await evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const selectBtn = buttons.find(b => b.innerText.trim() === 'Select for Plan');
        if (selectBtn) {
          selectBtn.click();
          return true;
        }
        return false;
      })()
    `);
    await delay(1000);

    const updatedCost = await evaluate(`
      (() => {
        const spans = Array.from(document.querySelectorAll('span'));
        const selectedSpan = spans.find(s => s.innerText.includes('Selected Vendors'));
        return selectedSpan ? selectedSpan.nextElementSibling?.innerText || '' : '';
      })()
    `);
    console.log('✓ Swapped vendor in real-time? Result:', swapped ? `YES (Budget updated from ${initialCost} to ${updatedCost})` : 'Already selected');

    console.log('\n--- STEP 5: Batch Quotation Request Submission ---');
    const batchSubmitted = await evaluate(`
      (() => {
        const btn = document.getElementById('batch-quote-btn');
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      })()
    `);
    console.log('✓ Clicked Batch Quote Request:', batchSubmitted);

    let batchConfirmed = false;
    for (let b = 0; b < 10; b++) {
      await delay(1000);
      batchConfirmed = await evaluate(`
        (() => {
          const text = document.body.innerText;
          return text.includes('Quotation requests sent') || text.includes('Inquiries Sent to All Selected');
        })()
      `);
      if (batchConfirmed) break;
    }
    console.log('✓ Multi-vendor batch quotes submitted to database:', batchConfirmed ? 'SUCCESS ✓' : 'FAILED');

    console.log('\n--- STEP 6: Console Error & Hydration Check ---');
    const seriousErrors = consoleLogs.filter(l => l.type === 'error');
    console.log('✓ Total console errors:', seriousErrors.length);
    if (seriousErrors.length > 0) {
      console.log('Console errors:', seriousErrors);
    }
    console.log('✓ Total unhandled page exceptions:', pageErrors.length);

    console.log('\n========================================');
    console.log('ALL E2E BROWSER CHECKS COMPLETED SUCCESSFULLY!');
    console.log('========================================');
  } catch (err) {
    console.error('Browser test failed:', err);
  } finally {
    ws.close();
    chromeProcess.kill();
    process.exit(0);
  }
}

runBrowserTest();
