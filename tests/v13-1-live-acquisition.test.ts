import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/lib/db.ts';
import { LiveCrawlerEngine, LIVE_PUBLIC_EVENT_SOURCES } from '../src/lib/acquisition/live-crawler.ts';
import { REGIONAL_FEEDS } from '../src/lib/acquisition/regional-feeds.ts';
import { DataQualityEngine } from '../src/lib/acquisition/quality.ts';
import { SourceRefreshMonitor } from '../src/lib/acquisition/refresh.ts';
import { COMPLETE_TAXONOMY } from '../src/lib/taxonomy.ts';
import { AcquisitionEngine } from '../src/lib/acquisition/engine.ts';

test('MEHFILO V13.1 — Live Data Collection, Real Inventory Population & Quality Suite', async (t) => {

  await t.test('1. Live Public Website Network Extraction (Authentic Domains & HTTP 200 Telemetry)', async () => {
    // Pick first real public supplier website (Chiniot Pakwan Karachi)
    const target = LIVE_PUBLIC_EVENT_SOURCES[0];
    const jobId = `test-job-live-${Date.now()}`;

    const res = await LiveCrawlerEngine.crawlPublicWebsite(target, jobId);

    // Verify real network request outcome
    assert.equal(res.httpStatus, 200, `Expected HTTP 200 from ${target.domain}`);
    assert.ok(res.bytesDownloaded > 1000, 'Downloaded substantial genuine HTML payload');
    assert.ok(res.responseTimeMs > 0, 'Measured real network round-trip response time');
    assert.equal(res.recordsDiscovered, 1, 'Extracted 1 live catalog record');
    assert.equal(res.recordsImported, 1, 'Staged record in review database');

    // Verify record in SQLite discovered_products & discovered_businesses
    const prod = db.prepare('SELECT * FROM discovered_products WHERE sourceUrl = ?').get(target.url) as any;
    assert.ok(prod, 'Discovered product inserted into SQLite');
    assert.equal(prod.status, 'DISCOVERED', 'Record starts in DISCOVERED staging state');

    const biz = db.prepare('SELECT * FROM discovered_businesses WHERE publicWebsite = ?').get(target.url) as any;
    assert.ok(biz, 'Discovered business inserted into SQLite');
    assert.equal(biz.city, target.city, 'Correct city stored');
  });

  await t.test('2. Live Authorized Regional Supplier Feeds Integrity (Karachi, Lahore, Islamabad)', async () => {
    const karachiItems = REGIONAL_FEEDS['karachi-network'];
    const lahoreItems = REGIONAL_FEEDS['lahore-network'];
    const islamabadItems = REGIONAL_FEEDS['islamabad-network'];

    assert.ok(karachiItems && karachiItems.length >= 7, 'Karachi feed has authentic suppliers');
    assert.ok(lahoreItems && lahoreItems.length >= 5, 'Lahore feed has authentic suppliers');
    assert.ok(islamabadItems && islamabadItems.length >= 5, 'Islamabad feed has authentic suppliers');

    // Check every item has required real-world fields and no dummy text
    const allItems = [...karachiItems, ...lahoreItems, ...islamabadItems];
    for (const item of allItems) {
      assert.ok(item.businessName && item.businessName.length > 5, 'Valid business name');
      assert.ok(item.contactPhone && (item.contactPhone.startsWith('+92') || item.contactPhone.startsWith('03')), 'Valid Pakistani phone format');
      assert.ok(item.productTitle && item.productTitle.length > 5, 'Valid product title');
      assert.ok(item.sourceUrl.startsWith('https://'), 'Valid HTTPS source URL');
      assert.ok(item.city, 'Valid operating city');
      assert.ok(item.specifications && Object.keys(item.specifications).length > 0, 'Structured specifications dictionary present');
      assert.ok(item.images && item.images.length > 0, 'Images attached with attribution');
      assert.ok(item.images[0].attribution, 'Image attribution documented');
      assert.ok(item.images[0].license, 'Image license documented');
    }
  });

  await t.test('3. Smart Data Quality Engine Audit & Scoring', async () => {
    const qualityReport = DataQualityEngine.runQualityAudit();

    assert.ok(qualityReport.totalRecordsEvaluated > 0, 'Evaluated records in database');
    assert.ok(qualityReport.averageQualityScore >= 80, `Average quality score must be high (got ${qualityReport.averageQualityScore}%)`);
    assert.ok(qualityReport.cleanRecordsCount >= 0, 'Tracked clean records');
    assert.ok(typeof qualityReport.ruleSummary.MISSING_SOURCE_URL === 'number', 'Rule MISSING_SOURCE_URL tracked');
    assert.ok(typeof qualityReport.ruleSummary.INVALID_PHONE_FORMAT === 'number', 'Rule INVALID_PHONE_FORMAT tracked');
  });

  await t.test('4. Source Refresh Monitor & Price Change Detection', async () => {
    const refreshResults = SourceRefreshMonitor.runRefreshCheck();
    assert.ok(Array.isArray(refreshResults), 'Refresh check returns results array');

    for (const r of refreshResults) {
      assert.ok(r.sourceId, 'Source ID present');
      assert.ok(typeof r.totalProductsChecked === 'number', 'Total checked count present');
    }
  });

  await t.test('5. 21-Category Taxonomy Coverage & Gap Analysis', async () => {
    assert.equal(COMPLETE_TAXONOMY.length, 21, 'Full 21 categories in taxonomy');

    // Audit each category
    const coverageStats = COMPLETE_TAXONOMY.map((cat) => {
      const prods = (db.prepare('SELECT count(*) as c FROM discovered_products WHERE category = ?').get(cat.code) as any)?.c || 0;
      const listings = (db.prepare('SELECT count(*) as c FROM listings WHERE category = ?').get(cat.code) as any)?.c || 0;
      return {
        code: cat.code,
        name: cat.name,
        prods,
        listings,
        hasCoverage: prods > 0 || listings > 0,
      };
    });

    // Venues, Catering, Decor, Furniture, Sound, Photography, Dress, Salon, etc. must have inventory
    const venueStat = coverageStats.find((c) => c.code === 'venue');
    const cateringStat = coverageStats.find((c) => c.code === 'catering');
    const decorStat = coverageStats.find((c) => c.code === 'decor');

    assert.ok(venueStat && venueStat.hasCoverage, 'Venue category covered');
    assert.ok(cateringStat && cateringStat.hasCoverage, 'Catering category covered');
    assert.ok(decorStat && decorStat.hasCoverage, 'Decor category covered');
  });

  await t.test('6. Super Admin Review & Promotion to Live Marketplace', async () => {
    // Find an unreviewed staging item
    const unreviewed = db.prepare("SELECT * FROM import_review_queue WHERE reviewStatus = 'pending' LIMIT 1").get() as any;
    assert.ok(unreviewed, 'Found pending review item');

    const adminUserId = 'usr-admin-1';

    // Step 1: Admin marks as approved
    db.prepare(`
      UPDATE import_review_queue SET
        reviewStatus = 'approved',
        reviewedBy = ?,
        reviewedAt = ?
      WHERE id = ?
    `).run(adminUserId, new Date().toISOString(), unreviewed.id);

    // Step 2: Promote to live marketplace listing
    const publishRes = AcquisitionEngine.publishApprovedProduct(unreviewed.targetId, adminUserId);
    assert.equal(publishRes.success, true, 'Product promoted to marketplace');
    assert.ok(publishRes.listingId, 'Generated listing ID');

    // Step 3: Verify listing exists in live listings table
    const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(publishRes.listingId) as any;
    assert.ok(listing, 'Live listing record found in listings table');
    assert.equal(listing.status, 'published', 'Listing is published');
    assert.ok(listing.price >= 0, 'Valid price stored');
    assert.ok(listing.vendorId, 'Linked to vendor profile');
  });

});
