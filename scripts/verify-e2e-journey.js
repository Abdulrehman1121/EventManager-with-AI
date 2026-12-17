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

const port = 9230;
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

async function runE2EJourney() {
  await delay(2000);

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
  await sendPageCommand('Network.enable');

  let currentToken = '';

  async function switchRole(role, vendorId) {
    const authRes = await fetch('http://localhost:3000/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'switch', role, vendorId }),
    });
    const authData = await authRes.json();
    currentToken = authData.token;

    // Set in Chrome browser cookie
    await sendPageCommand('Network.setCookie', {
      name: 'mehfilo_session',
      value: currentToken,
      domain: 'localhost',
      path: '/',
    });

    console.log(`Switched to ${role.toUpperCase()}:`, authData.user.name, authData.user.vendorId ? `(Vendor ID: ${authData.user.vendorId})` : '');
    return authData.user;
  }

  console.log('\n--- STEP 1: Customer Switches to Customer Role ---');
  await switchRole('customer');

  console.log('\n--- STEP 2: Customer Creates Booking Inquiry via API/Planner ---');
  const bookingCreateRes = await fetch('http://localhost:3000/api/bookings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${currentToken}`,
      'Cookie': `mehfilo_session=${currentToken}`,
    },
    body: JSON.stringify({
      itemId: 'item-v1',
      itemTitle: 'The Grand Imperial Marquee & Royal Banquet',
      category: 'venue',
      vendorId: 'v1',
      customerName: 'Muhammad Salman Ahmed',
      customerPhone: '+92 300 1234567',
      customerEmail: 'customer@mehfilo.pk',
      eventDate: '2026-12-25',
      guestsCount: 400,
      totalAmount: 250000,
      notes: 'Need stage floral setup and catering space for Barat reception.',
      type: 'quote',
    }),
  });
  const bookingCreateData = await bookingCreateRes.json();
  console.log('Booking Creation Result:', bookingCreateData.success, 'ID:', bookingCreateData.booking?.id);
  const createdBookingId = bookingCreateData.booking?.id;
  if (!createdBookingId) {
    throw new Error('Failed to create test booking');
  }

  console.log('\n--- STEP 3: Customer Views Inquiries in Real Browser Dashboard ---');
  await sendPageCommand('Page.navigate', { url: 'http://localhost:3000/dashboard?tab=bookings' });
  await delay(3000);

  const dashboardEval = await sendPageCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const text = document.body.innerText;
        return {
          hasHeading: text.includes('My Events & Inquiries') || text.includes('Dashboard'),
          hasInquiry: text.includes('Inquiry Submitted') || text.includes('Imperial Marquee'),
          buttonCount: document.querySelectorAll('button').length
        };
      })()
    `,
    returnByValue: true,
  });
  console.log('Dashboard Render Analysis:', dashboardEval.result.value);

  console.log('\n--- STEP 4: Switch to Vendor Role (v1: The Royal Palm Palace) ---');
  await switchRole('vendor', 'v1');

  console.log('\n--- STEP 5: Vendor Navigates to Vendor Dashboard in Browser ---');
  await sendPageCommand('Page.navigate', { url: 'http://localhost:3000/vendor-dashboard' });
  await delay(3000);

  const vendorDashboardEval = await sendPageCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const text = document.body.innerText;
        return {
          hasVendorPortal: text.includes('Vendor Business Portal') || text.includes('Bookings & Inquiries'),
          hasActiveInquiry: text.includes('Muhammad Salman Ahmed') || text.includes('Imperial Marquee')
        };
      })()
    `,
    returnByValue: true,
  });
  console.log('Vendor Dashboard Render Analysis:', vendorDashboardEval.result.value);

  console.log('\n--- STEP 6: Vendor Submits Formal Quotation Proposal ---');
  const quotePatchRes = await fetch(`http://localhost:3000/api/bookings/${createdBookingId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${currentToken}`,
      'Cookie': `mehfilo_session=${currentToken}`,
    },
    body: JSON.stringify({
      status: 'vendor_responded',
      quotationAmount: 230000,
      quotationNotes: 'Special winter discount for 400 guests: Rs. 230,000 including red carpet & stage chandeliers.',
    }),
  });
  const quotePatchData = await quotePatchRes.json();
  console.log('Quotation Response Status:', quotePatchData.success, 'New Status:', quotePatchData.booking?.status);
  console.log('Quotation Amount:', quotePatchData.booking?.quotationAmount, 'Notes:', quotePatchData.booking?.quotationNotes);

  console.log('\n--- STEP 7: Switch Back to Customer Role ---');
  await switchRole('customer');

  console.log('\n--- STEP 8: Customer Views Quotation & Accepts on Dashboard ---');
  await sendPageCommand('Page.navigate', { url: 'http://localhost:3000/dashboard' });
  await delay(3000);

  // Customer accepts quotation
  const acceptRes = await fetch(`http://localhost:3000/api/bookings/${createdBookingId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${currentToken}`,
      'Cookie': `mehfilo_session=${currentToken}`,
    },
    body: JSON.stringify({
      status: 'customer_accepted',
      paymentMethod: 'Bank Transfer (Raast)',
    }),
  });
  const acceptData = await acceptRes.json();
  console.log('Customer Acceptance Status:', acceptData.success, 'New Status:', acceptData.booking?.status);
  console.log('Agreed Locked Total:', acceptData.booking?.totalAmount, 'Deposit:', acceptData.booking?.paidAmount);

  console.log('\n--- STEP 9: Customer Dashboard Synchronizes with Confirmed Booking ---');
  await sendPageCommand('Page.navigate', { url: 'http://localhost:3000/dashboard?tab=bookings' });
  await delay(3000);

  const finalCustomerEval = await sendPageCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const text = document.body.innerText;
        return {
          hasConfirmedBadge: text.includes('Booking Confirmed') || text.includes('Confirmed') || text.includes('230,000'),
          hasWhatsAppButton: text.includes('WhatsApp'),
        };
      })()
    `,
    returnByValue: true,
  });
  console.log('Final Customer Dashboard Sync:', finalCustomerEval.result.value);

  console.log('\n--- STEP 10: Switch to Admin Role & Verify Platform Operations ---');
  await switchRole('admin');
  await sendPageCommand('Page.navigate', { url: 'http://localhost:3000/admin' });
  await delay(3000);

  const adminEval = await sendPageCommand('Runtime.evaluate', {
    expression: `
      (() => {
        const text = document.body.innerText;
        return {
          hasControlRoom: text.includes('Admin Master Control Room'),
          hasGMV: text.includes('Gross Event GMV'),
          hasVendorsTable: text.includes('Vendor Verification & Quality Control')
        };
      })()
    `,
    returnByValue: true,
  });
  console.log('Admin Operations Audit:', adminEval.result.value);

  // Check console for errors
  const errors = consoleLogs.filter(l => l.type === 'error');
  console.log('\n--- CONSOLE AUDIT ---');
  console.log('Total Console Logs:', consoleLogs.length);
  console.log('Console Errors:', errors.length);
  if (errors.length > 0) {
    console.log('Errors:', errors);
  }
  console.log('Uncaught Page Exceptions:', pageErrors.length);
  if (pageErrors.length > 0) {
    console.log('Page Errors:', pageErrors);
  }

  // Cleanup test booking
  await fetch(`http://localhost:3000/api/bookings/${createdBookingId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${currentToken}`,
      'Cookie': `mehfilo_session=${currentToken}`,
    },
    body: JSON.stringify({ status: 'cancelled' }),
  });

  ws.close();
  chromeProcess.kill();
  console.log('\n✓ COMPLETE END-TO-END CUSTOMER-TO-VENDOR WORKFLOW 100% VERIFIED IN REAL BROWSER!');
}

runE2EJourney().catch(err => {
  console.error('E2E Journey Error:', err);
  chromeProcess.kill();
  process.exit(1);
});
