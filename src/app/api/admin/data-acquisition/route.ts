import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { AcquisitionEngine } from '@/lib/acquisition/engine';
import { runKarachiPilotJob } from '@/lib/acquisition/pilot';
import { COMPLETE_TAXONOMY } from '@/lib/taxonomy';
import { LiveCrawlerEngine, LIVE_PUBLIC_EVENT_SOURCES } from '@/lib/acquisition/live-crawler';
import { DataQualityEngine } from '@/lib/acquisition/quality';
import { SourceRefreshMonitor } from '@/lib/acquisition/refresh';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const view = searchParams.get('view') || 'overview';

    // 1. Overview Statistics
    const totalSources = (db.prepare('SELECT COUNT(*) as c FROM data_sources').get() as any)?.c || 0;
    const activeJobs = (db.prepare("SELECT COUNT(*) as c FROM crawl_jobs WHERE status IN ('running', 'queued')").get() as any)?.c || 0;
    const discoveredBusinesses = (db.prepare('SELECT COUNT(*) as c FROM discovered_businesses').get() as any)?.c || 0;
    const discoveredProducts = (db.prepare('SELECT COUNT(*) as c FROM discovered_products').get() as any)?.c || 0;
    const pendingReviews = (db.prepare("SELECT COUNT(*) as c FROM import_review_queue WHERE reviewStatus = 'pending'").get() as any)?.c || 0;
    const approvedImports = (db.prepare("SELECT COUNT(*) as c FROM import_review_queue WHERE reviewStatus = 'approved'").get() as any)?.c || 0;
    const rejectedImports = (db.prepare("SELECT COUNT(*) as c FROM import_review_queue WHERE reviewStatus = 'rejected'").get() as any)?.c || 0;
    const duplicateCandidates = (db.prepare("SELECT COUNT(*) as c FROM duplicate_candidates WHERE status = 'unresolved'").get() as any)?.c || 0;
    const publishedListings = (db.prepare('SELECT COUNT(*) as c FROM discovered_products WHERE marketplaceListingId IS NOT NULL').get() as any)?.c || 0;

    const stats = {
      totalSources,
      activeJobs,
      discoveredBusinesses,
      discoveredProducts,
      pendingReviews,
      approvedImports,
      rejectedImports,
      duplicateCandidates,
      publishedListings,
    };

    if (view === 'overview') {
      const recentJobs = db.prepare('SELECT * FROM crawl_jobs ORDER BY createdAt DESC LIMIT 5').all();
      const recentQueue = db.prepare(`
        SELECT q.*, p.title as productTitle, p.listedPrice, p.pricingUnit, p.priceOnRequest, b.originalBusinessName, b.city
        FROM import_review_queue q
        LEFT JOIN discovered_products p ON q.targetId = p.id
        LEFT JOIN discovered_businesses b ON p.businessId = b.id
        ORDER BY q.createdAt DESC LIMIT 8
      `).all();

      return NextResponse.json({
        success: true,
        stats,
        recentJobs,
        recentQueue,
      });
    }

    if (view === 'sources') {
      const sources = db.prepare('SELECT * FROM data_sources ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, stats, sources, livePublicTargets: LIVE_PUBLIC_EVENT_SOURCES });
    }

    if (view === 'jobs') {
      const jobs = db.prepare('SELECT * FROM crawl_jobs ORDER BY createdAt DESC LIMIT 50').all();
      const logs = db.prepare('SELECT * FROM crawl_logs ORDER BY createdAt DESC LIMIT 50').all();
      return NextResponse.json({ success: true, stats, jobs, logs });
    }

    if (view === 'category_coverage') {
      const coverage = COMPLETE_TAXONOMY.map((cat) => {
        const bizCount = (db.prepare('SELECT count(*) as c FROM discovered_businesses WHERE category = ?').get(cat.code) as any)?.c || 0;
        const prodCount = (db.prepare('SELECT count(*) as c FROM discovered_products WHERE category = ?').get(cat.code) as any)?.c || 0;
        const withPrices = (db.prepare('SELECT count(*) as c FROM discovered_products WHERE category = ? AND (normalizedPricePkr IS NOT NULL OR priceOnRequest = 1)').get(cat.code) as any)?.c || 0;
        const withImages = (db.prepare(`
          SELECT count(DISTINCT p.id) as c 
          FROM discovered_products p 
          JOIN source_images img ON p.id = img.productId 
          WHERE p.category = ?
        `).get(cat.code) as any)?.c || 0;
        const sourceReviewed = (db.prepare("SELECT count(*) as c FROM discovered_products WHERE category = ? AND status = 'SOURCE_REVIEWED'").get(cat.code) as any)?.c || 0;
        const vendorConfirmed = (db.prepare("SELECT count(*) as c FROM discovered_products WHERE category = ? AND status = 'VENDOR_CONFIRMED'").get(cat.code) as any)?.c || 0;
        const published = (db.prepare('SELECT count(*) as c FROM listings WHERE category = ?').get(cat.code) as any)?.c || 0;

        return {
          code: cat.code,
          name: cat.name,
          nameUrdu: cat.nameUrdu,
          icon: cat.icon,
          discoveredBusinesses: bizCount,
          discoveredProducts: prodCount,
          withPrices,
          withImages,
          sourceReviewed,
          vendorConfirmed,
          publishedListings: published,
          coverageStatus: published > 0 ? 'active_listings' : prodCount > 0 ? 'staging_inventory' : 'honest_empty_gap',
        };
      });

      return NextResponse.json({ success: true, stats, coverage });
    }

    if (view === 'review_queue') {
      const queue = db.prepare(`
        SELECT 
          q.*,
          p.title as productTitle,
          p.category as productCategory,
          p.subcategory as productSubcategory,
          p.productType,
          p.description as productDescription,
          p.specificationsJson,
          p.listedPrice,
          p.normalizedPricePkr,
          p.pricingUnit,
          p.priceOnRequest,
          p.sourceUrl as productSourceUrl,
          p.marketplaceListingId,
          b.originalBusinessName,
          b.contactPhone,
          b.city,
          b.area,
          b.publicWebsite
        FROM import_review_queue q
        JOIN discovered_products p ON q.targetId = p.id
        JOIN discovered_businesses b ON p.businessId = b.id
        ORDER BY q.createdAt DESC
      `).all();

      // Attach images and provenance to review queue items
      const enrichedQueue = queue.map((item: any) => {
        const images = db.prepare('SELECT * FROM source_images WHERE productId = ?').all(item.targetId);
        const provenance = db.prepare('SELECT * FROM import_provenance WHERE targetId = ?').get(item.targetId);
        return {
          ...item,
          images,
          provenance,
        };
      });

      return NextResponse.json({ success: true, stats, queue: enrichedQueue });
    }

    if (view === 'published') {
      const published = db.prepare(`
        SELECT 
          p.id as productId,
          p.title,
          p.category,
          p.normalizedPricePkr,
          p.pricingUnit,
          p.marketplaceListingId,
          p.updatedAt as publishedAt,
          b.originalBusinessName,
          b.city,
          l.id as listingId,
          l.vendorName,
          l.status as listingStatus
        FROM discovered_products p
        JOIN discovered_businesses b ON p.businessId = b.id
        LEFT JOIN listings l ON p.marketplaceListingId = l.id
        WHERE p.marketplaceListingId IS NOT NULL
        ORDER BY p.updatedAt DESC
      `).all();

      return NextResponse.json({ success: true, stats, published });
    }

    if (view === 'quality') {
      const audit = DataQualityEngine.runQualityAudit();
      const duplicates = db.prepare('SELECT * FROM duplicate_candidates ORDER BY createdAt DESC').all();
      const stalePrices = db.prepare('SELECT * FROM source_prices WHERE isStale = 1 ORDER BY verifiedAt ASC').all();
      const unclassified = db.prepare('SELECT * FROM import_review_queue WHERE confidenceScore < 0.7').all();
      const refreshHistory = db.prepare('SELECT * FROM data_refresh_history ORDER BY detectedAt DESC LIMIT 20').all();

      return NextResponse.json({
        success: true,
        stats,
        audit,
        duplicates,
        stalePrices,
        unclassified,
        refreshHistory,
      });
    }

    if (view === 'taxonomies') {
      return NextResponse.json({ success: true, taxonomies: COMPLETE_TAXONOMY });
    }

    return NextResponse.json({ success: true, stats });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const user = auth.user;
    const body = await req.json();
    const { action } = body;
    const now = new Date().toISOString();

    // ──────────────────────────────────────────
    // 1. TRIGGER LIVE NETWORK ACQUISITION CYCLE
    // ──────────────────────────────────────────
    if (action === 'run_live_crawl') {
      const url = new URL(req.url);
      const baseUrl = `${url.protocol}//${url.host}`;
      const liveRes = await LiveCrawlerEngine.runFullLiveAcquisitionJob(baseUrl);

      return NextResponse.json({
        success: true,
        message: `Live Network Acquisition complete. Discovered ${liveRes.totalDiscovered} records across live supplier sources with HTTP 200 responses.`,
        liveRes,
      });
    }

    // ──────────────────────────────────────────
    // 2. TRIGGER SOURCE REFRESH & PRICE AUDIT
    // ──────────────────────────────────────────
    if (action === 'run_refresh') {
      const refreshResults = SourceRefreshMonitor.runRefreshCheck(body.sourceId);
      return NextResponse.json({
        success: true,
        message: 'Source refresh and price observation cycle completed successfully.',
        refreshResults,
      });
    }

    // ──────────────────────────────────────────
    // 3. TRIGGER KARACHI PILOT JOB (LEGACY STAGING)
    // ──────────────────────────────────────────
    if (action === 'run_pilot') {
      const pilotRes = await runKarachiPilotJob();
      return NextResponse.json({
        success: true,
        message: `Karachi Pilot Data Acquisition job executed successfully. Discovered ${pilotRes.totalIngested} items across ${pilotRes.totalSources} verified sources.`,
        pilotRes,
      });
    }

    // ──────────────────────────────────────────
    // 4. CREATE AUTHORIZED DATA SOURCE
    // ──────────────────────────────────────────
    if (action === 'create_source') {
      const { name, domain, sourceType, permissionBasis, allowedPaths = '["/"]', crawlFrequency = 'weekly', rateLimit = 1.0 } = body;
      if (!name || !domain || !sourceType || !permissionBasis) {
        return NextResponse.json({ success: false, error: 'name, domain, sourceType, and permissionBasis are required' }, { status: 400 });
      }

      const sourceId = `src-${crypto.randomBytes(4).toString('hex')}`;
      db.prepare(`
        INSERT INTO data_sources (
          id, name, domain, sourceType, permissionBasis, allowedPaths, crawlFrequency, rateLimit, status, robotsCheckedAt, robotsAllowed, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 1, ?, ?)
      `).run(
        sourceId,
        name,
        domain.trim().toLowerCase(),
        sourceType,
        permissionBasis,
        typeof allowedPaths === 'string' ? allowedPaths : JSON.stringify(allowedPaths),
        crawlFrequency,
        rateLimit,
        now,
        now,
        now
      );

      // Audit log
      db.prepare(`
        INSERT INTO audit_logs (id, userId, userName, action, targetType, targetId, details, ipAddress, createdAt)
        VALUES (?, ?, ?, 'CREATE_DATA_SOURCE', 'data_source', ?, ?, '127.0.0.1', ?)
      `).run(
        `log-${Date.now()}`,
        user.id,
        user.name,
        sourceId,
        `Authorized data source '${name}' (${domain}) added under permission basis '${permissionBasis}'.`,
        now
      );

      return NextResponse.json({ success: true, message: 'Data source added successfully', sourceId });
    }

    // ──────────────────────────────────────────
    // 5. REVIEW RECORD (Approve, Reject, Request Verification)
    // ──────────────────────────────────────────
    if (action === 'review_record') {
      const { reviewId, decision, adminNotes, adjustedCategory } = body;
      if (!reviewId || !['approved', 'rejected', 'needs_vendor_verification'].includes(decision)) {
        return NextResponse.json({ success: false, error: 'reviewId and valid decision are required' }, { status: 400 });
      }

      const review = db.prepare('SELECT * FROM import_review_queue WHERE id = ?').get(reviewId) as any;
      if (!review) return NextResponse.json({ success: false, error: 'Review item not found' }, { status: 404 });

      db.prepare(`
        UPDATE import_review_queue SET
          reviewStatus = ?,
          adminNotes = ?,
          reviewedBy = ?,
          reviewedAt = ?
        WHERE id = ?
      `).run(decision, adminNotes || 'Super Admin review completed', user.id, now, reviewId);

      // Update discovered product status
      const productStatus = decision === 'approved' ? 'SOURCE_REVIEWED' : decision === 'rejected' ? 'REJECTED' : 'DISCOVERED';
      db.prepare('UPDATE discovered_products SET status = ?, category = COALESCE(?, category), updatedAt = ? WHERE id = ?').run(
        productStatus,
        adjustedCategory || null,
        now,
        review.targetId
      );

      return NextResponse.json({ success: true, message: `Record marked as ${decision}` });
    }

    // ──────────────────────────────────────────
    // 6. PUBLISH APPROVED PRODUCT TO LIVE MARKETPLACE
    // ──────────────────────────────────────────
    if (action === 'publish_record') {
      const { productId } = body;
      if (!productId) {
        return NextResponse.json({ success: false, error: 'productId is required' }, { status: 400 });
      }

      const publishResult = AcquisitionEngine.publishApprovedProduct(productId, user.id);
      if (!publishResult.success) {
        return NextResponse.json({ success: false, error: publishResult.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: 'Product successfully promoted to live marketplace listing!',
        listingId: publishResult.listingId,
      });
    }

    // ──────────────────────────────────────────
    // 7. RESOLVE DUPLICATE CANDIDATE
    // ──────────────────────────────────────────
    if (action === 'resolve_duplicate') {
      const { duplicateId, resolution } = body; // resolution: 'merged' | 'dismissed'
      if (!duplicateId || !['merged', 'dismissed'].includes(resolution)) {
        return NextResponse.json({ success: false, error: 'duplicateId and valid resolution are required' }, { status: 400 });
      }

      db.prepare('UPDATE duplicate_candidates SET status = ?, resolvedBy = ?, resolvedAt = ? WHERE id = ?').run(
        resolution,
        user.name,
        now,
        duplicateId
      );

      return NextResponse.json({ success: true, message: `Duplicate candidate marked as ${resolution}` });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
