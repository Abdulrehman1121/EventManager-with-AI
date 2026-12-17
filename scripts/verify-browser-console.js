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

// Launch browser with remote debugging port
const port = 9222;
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

async function runBrowserVerification() {
  await delay(1500); // Give browser time to initialize

  // Fetch debugging WebSocket endpoint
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
      const { type, args } = msg.params;
      const text = args.map(a => a.value || a.description || JSON.stringify(a)).join(' ');
      consoleLogs.push({ type, text });
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const text = msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description || '');
      pageErrors.push(text);
    }
  };

  await new Promise((resolve) => ws.onopen = resolve);

  // Enable target domains
  await sendCommand('Target.setDiscoverTargets', { discover: true });
  const targets = await sendCommand('Target.getTargets');
  const pageTarget = targets.targetInfos.find(t => t.type === 'page');

  const pageSession = await sendCommand('Target.attachToTarget', {
    targetId: pageTarget.targetId,
    flatten: true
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

  const testUrls = [
    {
      url: 'http://localhost:3000/marketplace?category=venue',
      expectedPill: 'Venues & Marquees',
      expectedKeyword: 'Marquee',
      forbiddenKeyword: 'Pastel Balloon Garland'
    },
    {
      url: 'http://localhost:3000/marketplace?category=floral',
      expectedPill: 'Floral & Stage Decor',
      expectedKeyword: 'Floral Stage',
      forbiddenKeyword: 'Banquet'
    },
    {
      url: 'http://localhost:3000/marketplace?category=catering',
      expectedPill: 'Catering & Deghs',
      expectedKeyword: 'Biryani',
      forbiddenKeyword: 'Sherwani'
    }
  ];

  for (const testCase of testUrls) {
    console.log(`\n================ Testing: ${testCase.url} ================`);
    await sendPageCommand('Page.navigate', { url: testCase.url });
    await delay(2500); // Wait for React hydration and client-side rendering

    // Evaluate active category pill and rendered card titles
    const evalResult = await sendPageCommand('Runtime.evaluate', {
      expression: `(() => {
        const activePills = Array.from(document.querySelectorAll('button[id^="cat-pill-"]'))
          .filter(b => b.className.includes('bg-stone-900'))
          .map(b => b.innerText.trim());

        const cardTitles = Array.from(document.querySelectorAll('h3'))
          .map(h => h.innerText.trim());

        return {
          title: document.title,
          activePills,
          cardTitles,
          cardCount: cardTitles.length
        };
      })()`,
      returnByValue: true
    });

    const pageData = evalResult.result.value;
    console.log('Page title:', pageData.title);
    console.log('Active Category Pill:', pageData.activePills.join(', '));
    console.log('Card Count:', pageData.cardCount);
    console.log('Rendered Listings:', pageData.cardTitles);

    // Verify expectations
    const activeMatches = pageData.activePills.some(p => p.includes(testCase.expectedPill));
    console.log(`Assertion [Active Pill matches "${testCase.expectedPill}"]:`, activeMatches ? 'PASS ✅' : 'FAIL ❌');

    const hasExpected = pageData.cardTitles.some(t => t.includes(testCase.expectedKeyword));
    console.log(`Assertion [Contains expected keyword "${testCase.expectedKeyword}"]:`, hasExpected ? 'PASS ✅' : 'FAIL ❌');

    const hasForbidden = pageData.cardTitles.some(t => t.includes(testCase.forbiddenKeyword));
    console.log(`Assertion [Forbidden keyword "${testCase.forbiddenKeyword}" is absent]:`, !hasForbidden ? 'PASS ✅' : 'FAIL ❌');
  }

  console.log('\n================ Browser Console Log Audit ================');
  const hydrationMismatches = consoleLogs.filter(l => 
    l.text.toLowerCase().includes('hydration') ||
    l.text.toLowerCase().includes('did not match') ||
    l.text.toLowerCase().includes('mismatch') ||
    l.text.toLowerCase().includes('react error #418') ||
    l.text.toLowerCase().includes('react error #425')
  );

  console.log(`Total Console Messages Captured: ${consoleLogs.length}`);
  console.log(`Hydration Warnings/Errors Found: ${hydrationMismatches.length}`);
  if (hydrationMismatches.length > 0) {
    console.error('Hydration logs:', hydrationMismatches);
  } else {
    console.log('Console is 100% free of hydration errors! ✅');
  }

  if (pageErrors.length > 0) {
    console.error('Page exceptions:', pageErrors);
  } else {
    console.log('Page exceptions count: 0 ✅');
  }

  ws.close();
  chromeProcess.kill('SIGTERM');
  console.log('\nBrowser verification complete!');
}

runBrowserVerification().catch(err => {
  console.error('Browser verification failed:', err);
  chromeProcess.kill('SIGTERM');
  process.exit(1);
});
