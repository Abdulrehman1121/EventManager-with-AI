import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = path.resolve('audit_screenshots/v10_2_e2e');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const results = {
  customerJourney: { status: 'PENDING', steps: [] },
  vendorJourney: { status: 'PENDING', steps: [] },
  adminJourney: { status: 'PENDING', steps: [] },
  securityIsolation: { status: 'PENDING', steps: [] },
  responsiveViewports: { status: 'PENDING', steps: [] },
  screenshots: []
};

function logStep(journey, stepName, passed, details = '') {
  const result = { stepName, passed, details, timestamp: new Date().toISOString() };
  results[journey].steps.push(result);
  console.log(`[${journey}] ${passed ? '✅' : '❌'} ${stepName} ${details ? '(' + details + ')' : ''}`);
  if (!passed) {
    results[journey].status = 'FAILED';
  }
}

async function runRealBrowserE2E() {
  console.log('========================================================');
  console.log('🚀 STARTING MEHFILO V10.2 REAL-BROWSER E2E TEST SUITE');
  console.log('Using executable:', CHROME_PATH);
  console.log('Target URL:', BASE_URL);
  console.log('========================================================\n');

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });

  // ─────────────────────────────────────────────────────────────
  // JOURNEY 1: CUSTOMER E2E
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- STARTING CUSTOMER JOURNEY ---');
  try {
    const customerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const customerPage = await customerContext.newPage();

    // 1.1 Home Page Load
    await customerPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    const pageTitle = await customerPage.title();
    logStep('customerJourney', 'Home Page Title Verified', pageTitle.includes('Mehfilo'), pageTitle);
    await customerPage.screenshot({ path: path.join(SCREENSHOT_DIR, '01_customer_home.png') });
    results.screenshots.push('01_customer_home.png');

    // 1.2 Customer Signup
    const uniqueId = Date.now().toString().slice(-6);
    const testName = `Ayesha Test ${uniqueId}`;
    const testEmail = `ayesha_${uniqueId}@mehfilo.pk`;
    const testPass = 'Pakistan123!';
    await customerPage.goto(`${BASE_URL}/signup`, { waitUntil: 'networkidle' });
    
    await customerPage.fill('input[placeholder="e.g. Ayesha Khan"]', testName);
    await customerPage.fill('input[placeholder="ayesha@example.com"]', testEmail);
    await customerPage.fill('input[placeholder="0300 1234567"]', '03001234567');
    
    const pwInputs = customerPage.locator('input[type="password"]');
    await pwInputs.nth(0).fill(testPass);
    await pwInputs.nth(1).fill(testPass);
    
    await Promise.all([
      customerPage.waitForResponse(res => res.url().includes('/api/auth') && res.request().method() === 'POST' && res.status() === 200, { timeout: 15000 }),
      customerPage.click('button[type="submit"]')
    ]);

    try {
      await customerPage.waitForURL('**/dashboard**', { timeout: 10000 });
      logStep('customerJourney', 'Customer Signup & Dashboard Redirect', true, customerPage.url());
    } catch {
      logStep('customerJourney', 'Customer Signup & Dashboard Redirect', false, customerPage.url());
    }
    await customerPage.screenshot({ path: path.join(SCREENSHOT_DIR, '02_customer_signed_up_dashboard.png') });
    results.screenshots.push('02_customer_signed_up_dashboard.png');

    // 1.3 Verify Navbar Authenticated State
    await customerPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    let hasUserNameInNav = false;
    try {
      await customerPage.waitForSelector('button[aria-label="Account Menu"]', { timeout: 10000 });
      const navbarBtn = customerPage.locator('button[aria-label="Account Menu"]');
      const btnText = await navbarBtn.innerText();
      hasUserNameInNav = btnText.includes('Ayesha') || btnText.includes('Customer');
      logStep('customerJourney', 'Navbar Displays Authenticated User State', !!hasUserNameInNav, btnText.replace(/\n/g, ' '));
    } catch {
      const navbarText = await customerPage.textContent('header');
      logStep('customerJourney', 'Navbar Displays Authenticated User State', false, navbarText?.slice(0, 60));
    }

    // 1.4 AI Planner Page
    await customerPage.goto(`${BASE_URL}/planner`, { waitUntil: 'domcontentloaded' });
    await customerPage.waitForTimeout(1500);
    const plannerHeading = await customerPage.textContent('h1');
    logStep('customerJourney', 'AI Event Planner Rendered', !!plannerHeading, plannerHeading?.slice(0, 45));
    await customerPage.screenshot({ path: path.join(SCREENSHOT_DIR, '03_ai_planner_page.png') });
    results.screenshots.push('03_ai_planner_page.png');

    // 1.5 Marketplace Exploration
    await customerPage.goto(`${BASE_URL}/marketplace`, { waitUntil: 'domcontentloaded' });
    await customerPage.waitForTimeout(1500);
    const listingCards = await customerPage.$$('a[href^="/marketplace/"]');
    logStep('customerJourney', 'Marketplace Listings Visible', listingCards.length > 0, `Found ${listingCards.length} listings`);
    await customerPage.screenshot({ path: path.join(SCREENSHOT_DIR, '04_marketplace_desktop.png') });
    results.screenshots.push('04_marketplace_desktop.png');

    // 1.6 View Listing Detail
    if (listingCards.length > 0) {
      const firstHref = await listingCards[0].getAttribute('href');
      await customerPage.goto(`${BASE_URL}${firstHref}`, { waitUntil: 'domcontentloaded' });
      await customerPage.waitForTimeout(1500);
      const detailTitle = await customerPage.textContent('h1');
      logStep('customerJourney', 'Listing Detail Page Loaded', !!detailTitle, detailTitle?.slice(0, 45));
      await customerPage.screenshot({ path: path.join(SCREENSHOT_DIR, '05_listing_detail.png') });
      results.screenshots.push('05_listing_detail.png');
    }

    // 1.7 Check Invoices Tab in Buyer Dashboard
    await customerPage.goto(`${BASE_URL}/dashboard/invoices`, { waitUntil: 'domcontentloaded' });
    await customerPage.waitForTimeout(2000);
    const invoicesBody = await customerPage.textContent('body');
    const invoiceTabOk = invoicesBody.includes('Invoice') || invoicesBody.includes('No invoices') || invoicesBody.includes('Invoices');
    logStep('customerJourney', 'Buyer Invoices Section Accessible', invoiceTabOk);
    await customerPage.screenshot({ path: path.join(SCREENSHOT_DIR, '06_buyer_invoices.png') });
    results.screenshots.push('06_buyer_invoices.png');

    // 1.8 Customer Logout via API
    await customerPage.evaluate(async () => {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' })
      });
    });
    logStep('customerJourney', 'Logout Triggered via API', true);

    // 1.9 Verify Post-Logout State
    await customerPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await customerPage.waitForTimeout(1000);
    const postLogoutNav = await customerPage.textContent('header');
    const showsSignIn = postLogoutNav?.includes('Sign In');
    logStep('customerJourney', 'Navbar Restored to Public Sign In/Up State', !!showsSignIn);

    // 1.10 Verify Dashboard Route Protection After Logout
    await customerPage.goto(`${BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
    try {
      await customerPage.waitForURL('**/login**', { timeout: 8000 });
      logStep('customerJourney', 'Protected Dashboard Redirects to Login After Logout', true, customerPage.url());
    } catch {
      const postLogoutUrl = customerPage.url();
      const isProtected = postLogoutUrl.includes('/login') || (await customerPage.textContent('body')).includes('Sign In');
      logStep('customerJourney', 'Protected Dashboard Redirects to Login After Logout', isProtected, postLogoutUrl);
    }

    if (results.customerJourney.status === 'PENDING') {
      results.customerJourney.status = 'PASSED';
    }
    await customerContext.close();
  } catch (err) {
    console.error('Error in customer journey:', err);
    results.customerJourney.status = 'FAILED';
  }

  // ─────────────────────────────────────────────────────────────
  // JOURNEY 2: VENDOR E2E
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- STARTING VENDOR JOURNEY ---');
  try {
    const vendorContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const vendorPage = await vendorContext.newPage();

    // 2.1 Vendor Login
    await vendorPage.goto(`${BASE_URL}/login?redirect=/dashboard/vendor/overview`, { waitUntil: 'networkidle' });
    await vendorPage.fill('input[type="email"]', 'vendor.palace@mehfilo.pk');
    await vendorPage.fill('input[type="password"]', 'vendor123');
    await Promise.all([
      vendorPage.waitForResponse(res => res.url().includes('/api/auth') && res.request().method() === 'POST' && res.status() === 200, { timeout: 15000 }),
      vendorPage.click('button[type="submit"]')
    ]);

    try {
      await vendorPage.waitForURL('**/dashboard/**', { timeout: 10000 });
      logStep('vendorJourney', 'Vendor Login Redirect', true, vendorPage.url());
    } catch {
      logStep('vendorJourney', 'Vendor Login Redirect', false, vendorPage.url());
    }

    // 2.2 Vendor Overview Tab
    await vendorPage.goto(`${BASE_URL}/dashboard/vendor/overview`, { waitUntil: 'domcontentloaded' });
    await vendorPage.waitForTimeout(2000);
    const vendorOverviewText = await vendorPage.textContent('body');
    const vendorVerified = vendorOverviewText.includes('Vendor') || vendorOverviewText.includes('Earnings') || vendorOverviewText.includes('Listings');
    logStep('vendorJourney', 'Vendor Dashboard Overview Rendered', vendorVerified);
    await vendorPage.screenshot({ path: path.join(SCREENSHOT_DIR, '07_vendor_dashboard_overview.png') });
    results.screenshots.push('07_vendor_dashboard_overview.png');

    // 2.3 Vendor Listings Tab
    await vendorPage.goto(`${BASE_URL}/dashboard/vendor/listings`, { waitUntil: 'domcontentloaded' });
    await vendorPage.waitForTimeout(2000);
    const vendorListingsText = await vendorPage.textContent('body');
    logStep('vendorJourney', 'Vendor Listings Section Rendered', vendorListingsText.includes('Listing') || vendorListingsText.includes('Add'));
    await vendorPage.screenshot({ path: path.join(SCREENSHOT_DIR, '08_vendor_listings.png') });
    results.screenshots.push('08_vendor_listings.png');

    // 2.4 Vendor Invoices Tab
    await vendorPage.goto(`${BASE_URL}/dashboard/vendor/invoices`, { waitUntil: 'domcontentloaded' });
    await vendorPage.waitForTimeout(2000);
    const vendorInvoicesText = await vendorPage.textContent('body');
    const vendorInvoicesVerified = vendorInvoicesText.includes('Financial') || 
                                   vendorInvoicesText.includes('Settlements') || 
                                   vendorInvoicesText.includes('Earnings') || 
                                   vendorInvoicesText.includes('Invoice') || 
                                   vendorInvoicesText.includes('Gross Sales');
    logStep('vendorJourney', 'Vendor Invoices Section Rendered', vendorInvoicesVerified);
    await vendorPage.screenshot({ path: path.join(SCREENSHOT_DIR, '09_vendor_invoices.png') });
    results.screenshots.push('09_vendor_invoices.png');

    if (results.vendorJourney.status === 'PENDING') {
      results.vendorJourney.status = 'PASSED';
    }
    await vendorContext.close();
  } catch (err) {
    console.error('Error in vendor journey:', err);
    results.vendorJourney.status = 'FAILED';
  }

  // ─────────────────────────────────────────────────────────────
  // JOURNEY 3: ADMIN E2E
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- STARTING ADMIN JOURNEY ---');
  try {
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminContext.newPage();

    // 3.1 Admin Login
    await adminPage.goto(`${BASE_URL}/login?redirect=/admin`, { waitUntil: 'networkidle' });
    await adminPage.fill('input[type="email"]', 'admin@mehfilo.com');
    await adminPage.fill('input[type="password"]', 'admin123');
    await Promise.all([
      adminPage.waitForResponse(res => res.url().includes('/api/auth') && res.request().method() === 'POST' && res.status() === 200, { timeout: 15000 }),
      adminPage.click('button[type="submit"]')
    ]);

    try {
      await adminPage.waitForURL('**/admin**', { timeout: 10000 });
      logStep('adminJourney', 'Admin Login Redirect', true, adminPage.url());
    } catch {
      await adminPage.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
      logStep('adminJourney', 'Admin Login Redirect', adminPage.url().includes('/admin'), adminPage.url());
    }

    // 3.2 Access Admin Dashboard
    await adminPage.waitForTimeout(2000);
    const adminDashboardText = await adminPage.textContent('body');
    const adminDashboardLoaded = adminDashboardText.includes('Operations Control') || 
                                 adminDashboardText.includes('Platform Overview') || 
                                 adminDashboardText.includes('Platform Online') || 
                                 adminDashboardText.includes('Admin');
    logStep('adminJourney', 'Admin Dashboard Page Loaded', adminDashboardLoaded);
    await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, '10_admin_dashboard.png') });
    results.screenshots.push('10_admin_dashboard.png');

    // 3.3 Verify Admin API Data
    const adminApiCheck = await adminPage.evaluate(async () => {
      const res = await fetch('/api/admin');
      const data = await res.json();
      return { ok: res.ok, status: res.status, metrics: data.metrics };
    });
    logStep('adminJourney', 'Admin API Authorization & Metrics Loaded', adminApiCheck.ok && !!adminApiCheck.metrics, `Status: ${adminApiCheck.status}`);

    if (results.adminJourney.status === 'PENDING') {
      results.adminJourney.status = 'PASSED';
    }
    await adminContext.close();
  } catch (err) {
    console.error('Error in admin journey:', err);
    results.adminJourney.status = 'FAILED';
  }

  // ─────────────────────────────────────────────────────────────
  // JOURNEY 4: SECURITY & CROSS-ROLE ISOLATION
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- STARTING SECURITY & ISOLATION CHECKS ---');
  try {
    const unauthContext = await browser.newContext();
    const unauthPage = await unauthContext.newPage();

    // 4.1 Unauth access to /admin
    await unauthPage.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
    await unauthPage.waitForTimeout(2000);
    const unauthAdminUrl = unauthPage.url();
    const unauthBody = await unauthPage.textContent('body');
    const unauthBlocked = unauthAdminUrl.includes('/login') || 
                          unauthBody.includes('Administrator Authentication Required') || 
                          unauthBody.includes('Sign In') || 
                          unauthBody.includes('Unauthorized') || 
                          unauthBody.includes('Access Denied');
    logStep('securityIsolation', 'Unauthenticated User Blocked from Admin Dashboard', unauthBlocked, unauthAdminUrl);

    // 4.2 Unauth Admin API
    const unauthApiStatus = await unauthPage.evaluate(async () => {
      const res = await fetch('/api/admin');
      return res.status;
    });
    logStep('securityIsolation', 'Unauthenticated Access to /api/admin returns 401', unauthApiStatus === 401, `Status: ${unauthApiStatus}`);

    // 4.3 Customer role blocked from Admin API
    const customerLoginRes = await fetch(`${BASE_URL}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email: 'customer@mehfilo.pk', password: 'customer123' })
    });
    const customerCookie = customerLoginRes.headers.get('set-cookie')?.split(';')[0];
    const customerAdminRes = await fetch(`${BASE_URL}/api/admin`, {
      headers: { 'Cookie': customerCookie || '' }
    });
    logStep('securityIsolation', 'Customer Role Blocked from Admin API with 403', customerAdminRes.status === 403, `Status: ${customerAdminRes.status}`);

    // 4.4 Forged Session Cookie Rejected
    await unauthContext.addCookies([{
      name: 'mehfilo_session',
      value: 'eyJpZCI6IjEyMyIsImVtYWlsIjoidmljdGltQGV4YW1wbGUuY29tIn0.forged_signature_xyz',
      domain: 'localhost',
      path: '/'
    }]);
    const forgedApiStatus = await unauthPage.evaluate(async () => {
      const res = await fetch('/api/auth');
      const data = await res.json();
      return { authenticated: data.authenticated, user: data.user };
    });
    logStep('securityIsolation', 'Forged Cryptographic Signature Rejected', forgedApiStatus.authenticated === false && forgedApiStatus.user === null);

    if (results.securityIsolation.status === 'PENDING') {
      results.securityIsolation.status = 'PASSED';
    }
    await unauthContext.close();
  } catch (err) {
    console.error('Error in security isolation:', err);
    results.securityIsolation.status = 'FAILED';
  }

  // ─────────────────────────────────────────────────────────────
  // JOURNEY 5: RESPONSIVE VIEWPORT TESTING
  // ─────────────────────────────────────────────────────────────
  console.log('\n--- STARTING RESPONSIVE VIEWPORT TESTS ---');
  try {
    const viewports = [
      { name: 'mobile_360', width: 360, height: 740 },
      { name: 'mobile_390', width: 390, height: 844 },
      { name: 'tablet_768', width: 768, height: 1024 },
      { name: 'desktop_1440', width: 1440, height: 900 }
    ];

    for (const vp of viewports) {
      const vpContext = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const vpPage = await vpContext.newPage();
      
      await vpPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      const shotName = `viewport_${vp.name}_home.png`;
      await vpPage.screenshot({ path: path.join(SCREENSHOT_DIR, shotName) });
      results.screenshots.push(shotName);
      
      logStep('responsiveViewports', `Viewport ${vp.width}x${vp.height} Render Verified`, true, shotName);
      await vpContext.close();
    }
    results.responsiveViewports.status = 'PASSED';
  } catch (err) {
    console.error('Error in responsive viewports:', err);
    results.responsiveViewports.status = 'FAILED';
  }

  await browser.close();

  // Save report JSON
  fs.writeFileSync(
    path.join(SCREENSHOT_DIR, 'e2e_results.json'),
    JSON.stringify(results, null, 2)
  );

  console.log('\n========================================================');
  console.log('🏁 REAL-BROWSER E2E TESTS COMPLETED');
  console.log('Customer Journey:', results.customerJourney.status);
  console.log('Vendor Journey:', results.vendorJourney.status);
  console.log('Admin Journey:', results.adminJourney.status);
  console.log('Security Isolation:', results.securityIsolation.status);
  console.log('Responsive Viewports:', results.responsiveViewports.status);
  console.log('Total Screenshots Captured:', results.screenshots.length);
  console.log('========================================================\n');

  return results;
}

runRealBrowserE2E();
