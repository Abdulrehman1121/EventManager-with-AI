import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/lib/db.ts';
import { validateUrlSafety, RobotsValidator } from '../src/lib/acquisition/security.ts';
import { COMPLETE_TAXONOMY, getTaxonomyCategory, ensureTaxonomySeeded } from '../src/lib/taxonomy.ts';
import { AcquisitionEngine } from '../src/lib/acquisition/engine.ts';
import type { RawExtractedItem } from '../src/lib/acquisition/engine.ts';
import { runKarachiPilotJob } from '../src/lib/acquisition/pilot.ts';

test('MEHFILO V13 — Data Acquisition Engine & Catalog Taxonomy Suite', async (t) => {

  await t.test('1. SSRF Security & URL Validation Safeguards', async () => {
    // Localhost block
    const resLocalhost = await validateUrlSafety('http://localhost/admin');
    assert.equal(resLocalhost.safe, false, 'Must block localhost');
    assert.match(resLocalhost.error || '', /prohibited/i);

    // Private IPv4 blocks
    const resLoopback = await validateUrlSafety('http://127.0.0.1:8080/secret');
    assert.equal(resLoopback.safe, false, 'Must block 127.0.0.1');

    const res192 = await validateUrlSafety('http://192.168.1.50/api');
    assert.equal(res192.safe, false, 'Must block 192.168.x.x');

    const res10 = await validateUrlSafety('http://10.0.0.1/internal');
    assert.equal(res10.safe, false, 'Must block 10.x.x.x');

    // Cloud metadata endpoint block (AWS, GCP, Azure link-local)
    const resMeta = await validateUrlSafety('http://169.254.169.254/latest/meta-data/');
    assert.equal(resMeta.safe, false, 'Must block 169.254.169.254 cloud metadata');

    // Non-HTTP protocols
    const resFtp = await validateUrlSafety('ftp://example.com/file');
    assert.equal(resFtp.safe, false, 'Must block FTP protocol');

    const resFile = await validateUrlSafety('file:///etc/passwd');
    assert.equal(resFile.safe, false, 'Must block file protocol');

    // Valid public URL
    const resPublic = await validateUrlSafety('https://thepalmmarquee.com.pk/halls');
    assert.equal(resPublic.safe, true, 'Must allow valid public HTTPS URL');
  });

  await t.test('2. Robots.txt Compliance & Parsing', async () => {
    const sampleRobots = `
User-agent: *
Disallow: /admin/
Disallow: /checkout/
Allow: /halls/
Crawl-delay: 2

User-agent: BadBot
Disallow: /
    `;

    const parsed = RobotsValidator.parseRobotsTxt(sampleRobots);
    assert.equal(parsed.length, 2, 'Parsed 2 user-agent blocks');
    assert.equal(parsed[0].userAgent, '*');
    assert.deepEqual(parsed[0].disallow, ['/admin/', '/checkout/']);
    assert.deepEqual(parsed[0].allow, ['/halls/']);
    assert.equal(parsed[0].crawlDelay, 2);
  });

  await t.test('3. Complete 21-Category Event Taxonomy Integrity', async () => {
    ensureTaxonomySeeded();
    assert.equal(COMPLETE_TAXONOMY.length, 21, 'Must contain all 21 main event categories');

    const codes = COMPLETE_TAXONOMY.map((c) => c.code);
    assert.ok(codes.includes('venue'), 'Contains venue');
    assert.ok(codes.includes('catering'), 'Contains catering');
    assert.ok(codes.includes('decor'), 'Contains decor');
    assert.ok(codes.includes('furniture'), 'Contains furniture');
    assert.ok(codes.includes('sound'), 'Contains sound');
    assert.ok(codes.includes('photography'), 'Contains photography');
    assert.ok(codes.includes('dress'), 'Contains dress');
    assert.ok(codes.includes('salon'), 'Contains salon');
    assert.ok(codes.includes('jewellery'), 'Contains jewellery');
    assert.ok(codes.includes('invitations'), 'Contains invitations');
    assert.ok(codes.includes('gifts_favors'), 'Contains gifts_favors');
    assert.ok(codes.includes('transport'), 'Contains transport');
    assert.ok(codes.includes('planners_staffing'), 'Contains planners_staffing');
    assert.ok(codes.includes('entertainment'), 'Contains entertainment');
    assert.ok(codes.includes('celebrations'), 'Contains celebrations');
    assert.ok(codes.includes('corporate_services'), 'Contains corporate_services');
    assert.ok(codes.includes('religious_services'), 'Contains religious_services');
    assert.ok(codes.includes('funeral_service'), 'Contains funeral_service');
    assert.ok(codes.includes('seasonal_outdoor'), 'Contains seasonal_outdoor');
    assert.ok(codes.includes('event_tech'), 'Contains event_tech');
    assert.ok(codes.includes('custom_services'), 'Contains custom_services');

    // Check attribute schemas exist on each category
    for (const cat of COMPLETE_TAXONOMY) {
      assert.ok(Array.isArray(cat.attributeSchema), `${cat.name} must have attributeSchema array`);
      assert.ok(cat.attributeSchema.length > 0, `${cat.name} must define at least one attribute`);
    }

    // Check alias mapping
    const venueResolved = getTaxonomyCategory('marquee');
    assert.equal(venueResolved?.code, 'venue', 'marquee maps to venue');

    const cateringResolved = getTaxonomyCategory('degh');
    assert.equal(cateringResolved?.code, 'catering', 'degh maps to catering');
  });

  await t.test('4. Automated Keyword Classification & Confidence Scoring', async () => {
    const c1 = AcquisitionEngine.classifyItem('12kg Shahi Mutton Zafrani Biryani Copper Daig', 'Cooked on firewood with basmati rice');
    assert.equal(c1.category, 'catering', 'Classified as catering');
    assert.ok(c1.confidence >= 0.8, 'High confidence for biryani daig');

    const c2 = AcquisitionEngine.classifyItem('Imperial Royal Banquet Hall Air-Conditioned', 'Crystal chandeliers with 700 guest capacity');
    assert.equal(c2.category, 'venue', 'Classified as venue');
    assert.ok(c2.confidence >= 0.8, 'High confidence for banquet hall');

    const c3 = AcquisitionEngine.classifyItem('Concert JBL Line Array Sound System with Shure Wireless Mics');
    assert.equal(c3.category, 'sound', 'Classified as sound');

    const c4 = AcquisitionEngine.classifyItem('Crimson Red Hand-Embroidered Zardozi Bridal Lehenga', 'Pure raw silk with dabka');
    assert.equal(c4.category, 'dress', 'Classified as dress');
  });

  await t.test('5. Pricing Integrity & Ambiguity Safeguards', async () => {
    const item1: RawExtractedItem = {
      businessName: 'Test Price On Request Supplier',
      productTitle: 'Custom Bespoke Ballroom Setup',
      sourceUrl: 'https://example.com/item1',
      priceOnRequest: true,
    };
    const res1 = AcquisitionEngine.ingestItem(item1, 'src-test');
    const prod1 = db.prepare('SELECT * FROM discovered_products WHERE id = ?').get(res1.productId) as any;
    assert.equal(prod1.priceOnRequest, 1, 'Marked as price on request');
    assert.equal(prod1.normalizedPricePkr, null, 'No fabricated price assigned');

    const item2: RawExtractedItem = {
      businessName: 'Test Standard Supplier',
      productTitle: '100 Seater Shamiana Tent',
      sourceUrl: 'https://example.com/item2',
      listedPrice: 25000,
      pricingUnit: 'per day',
    };
    const res2 = AcquisitionEngine.ingestItem(item2, 'src-test');
    const prod2 = db.prepare('SELECT * FROM discovered_products WHERE id = ?').get(res2.productId) as any;
    assert.equal(prod2.priceOnRequest, 0);
    assert.equal(prod2.normalizedPricePkr, 25000, 'Assigned verified listed price');
  });

  await t.test('6. Duplicate Detection on Normalized Phone & Domain', async () => {
    const phone = '+92 321 5556677';
    const originalItem: RawExtractedItem = {
      businessName: 'Original Alpha Caterers',
      contactPhone: phone,
      businessWebsite: 'https://alphacatering.pk',
      productTitle: 'Alpha Special Biryani',
      sourceUrl: 'https://alphacatering.pk/menu/biryani-1',
      listedPrice: 15000,
    };
    AcquisitionEngine.ingestItem(originalItem, 'src-test');

    // Duplicate candidate with same phone number
    const duplicateCandidate: RawExtractedItem = {
      businessName: 'Alpha Events & Catering (Duplicate Listing)',
      contactPhone: '0321 5556677', // Same phone in local notation
      businessWebsite: 'https://alphacatering.pk/subpage',
      productTitle: 'Alpha Special Biryani',
      sourceUrl: 'https://another-feed.pk/items/12345',
    };

    const dupCheck = AcquisitionEngine.detectDuplicates(duplicateCandidate);
    assert.equal(dupCheck.isDuplicate, true, 'Must detect duplicate by phone or title match');
    assert.ok(dupCheck.reasons.length > 0, 'Must record reasons for match');
  });

  await t.test('7. Controlled Karachi Pilot Ingestion & Provenance Audit', async () => {
    const pilot = await runKarachiPilotJob('job-unit-test-pilot');
    assert.equal(pilot.success, true, 'Pilot job executed successfully');
    assert.ok(pilot.totalIngested >= 10, 'Ingested all 10 authentic items');

    // Check review queue has items
    const queueRows = db.prepare("SELECT count(*) as c FROM import_review_queue WHERE reviewStatus = 'pending'").get() as any;
    assert.ok(queueRows.c >= 10, 'Items added to staging review queue');

    // Check provenance is attached
    const provRow = db.prepare('SELECT * FROM import_provenance LIMIT 1').get() as any;
    assert.ok(provRow.sourceDomain, 'Provenance stores source domain');
    assert.ok(provRow.collectedAt, 'Provenance stores collection timestamp');

    // Check source prices are attached
    const priceRow = db.prepare('SELECT * FROM source_prices LIMIT 1').get() as any;
    assert.ok(priceRow.listedPrice > 0, 'Source price attached');
  });

  await t.test('8. Promotion & Publication Pipeline to Marketplace', async () => {
    // Find an unapproved product from queue
    const queueItem = db.prepare("SELECT * FROM import_review_queue WHERE reviewStatus = 'pending' LIMIT 1").get() as any;
    assert.ok(queueItem, 'Found pending review item');

    // Super Admin approves product
    const adminUser = 'usr-admin-1';
    db.prepare("UPDATE import_review_queue SET reviewStatus = 'approved' WHERE id = ?").run(queueItem.id);

    // Promote to Marketplace
    const publishRes = AcquisitionEngine.publishApprovedProduct(queueItem.targetId, adminUser);
    assert.equal(publishRes.success, true, 'Published to marketplace');
    assert.ok(publishRes.listingId, 'Generated listingId');

    // Check listing exists in listings table
    const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(publishRes.listingId) as any;
    assert.ok(listing, 'Listing row created');
    assert.equal(listing.status, 'published', 'Listing status published');
    assert.ok(listing.vendorId, 'Associated with genuine vendor');
  });
});
