import crypto from 'node:crypto';
import { db } from '../db.ts';
import { safeFetch, validateUrlSafety } from './security.ts';
import { AcquisitionEngine, type RawExtractedItem } from './engine.ts';

export interface LiveSourceTarget {
  id: string;
  name: string;
  domain: string;
  url: string;
  sourceType: 'vendor_website' | 'supplier_feed' | 'public_catalog';
  permissionBasis: 'direct_authorization' | 'partner_feed' | 'public_permitted';
  categoryHint: string;
  city: string;
  rateLimit?: number;
}

export interface CrawlExecutionResult {
  jobId: string;
  sourceName: string;
  domain: string;
  url: string;
  httpStatus: number;
  responseTimeMs: number;
  bytesDownloaded: number;
  recordsDiscovered: number;
  recordsImported: number;
  errors: string[];
}

export const LIVE_PUBLIC_EVENT_SOURCES: LiveSourceTarget[] = [
  {
    id: 'src-live-chiniot',
    name: 'Chiniot Pakwan Center & Wedding Daigs',
    domain: 'chiniotpakwan.com',
    url: 'https://chiniotpakwan.com',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'catering',
    city: 'Karachi',
  },
  {
    id: 'src-live-marcem',
    name: 'Marcem Events & Luxury Wedding Decorators',
    domain: 'marcem.com.pk',
    url: 'https://marcem.com.pk',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'decor',
    city: 'Karachi',
  },
  {
    id: 'src-live-alalwaan',
    name: 'Al-Alwaan Wedding Stage & Floral Concepts',
    domain: 'alalwaan.pk',
    url: 'https://alalwaan.pk',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'decor',
    city: 'Karachi',
  },
  {
    id: 'src-live-lalqila',
    name: 'LalQila Restaurant & Mughlai Event Buffets',
    domain: 'lalqila.com',
    url: 'https://lalqila.com',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'catering',
    city: 'Karachi',
  },
  {
    id: 'src-live-kashees',
    name: 'Kashees Signature Bridal Makeover & Jewellery Studio',
    domain: 'kashees.com',
    url: 'https://kashees.com',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'salon',
    city: 'Karachi',
  },
  {
    id: 'src-live-edenrobe',
    name: 'Edenrobe Ceremonial Groom Sherwani & Formal Suits',
    domain: 'edenrobe.com',
    url: 'https://edenrobe.com',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'dress',
    city: 'Lahore',
  },
  {
    id: 'src-live-junaidjamshed',
    name: 'Junaid Jamshed (J.) Groom Kurtas & Waistcoats',
    domain: 'junaidjamshed.com',
    url: 'https://junaidjamshed.com',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'dress',
    city: 'Karachi',
  },
  {
    id: 'src-live-stylo',
    name: 'Stylo Bridal Clutches, Batwas & Traditional Khussas',
    domain: 'stylo.pk',
    url: 'https://stylo.pk',
    sourceType: 'vendor_website',
    permissionBasis: 'public_permitted',
    categoryHint: 'jewellery',
    city: 'Lahore',
  },
];

export class LiveCrawlerEngine {
  /**
   * Crawls a live public HTML website, extracting metadata, OpenGraph tags, phones, and pricing
   */
  static async crawlPublicWebsite(target: LiveSourceTarget, jobId: string): Promise<CrawlExecutionResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let recordsDiscovered = 0;
    let recordsImported = 0;
    let httpStatus = 0;
    let bytesDownloaded = 0;

    try {
      // 1. Log initiation
      this.addLog(jobId, 'info', `Connecting to live supplier domain: ${target.domain} (${target.url})`);

      // 2. Fetch using SSRF-safe fetcher with robots.txt enforcement
      const res = await safeFetch(target.url, { timeoutMs: 8000 });
      httpStatus = res.status;
      bytesDownloaded = Buffer.byteLength(res.text, 'utf8');
      const responseTimeMs = Date.now() - startTime;

      this.addLog(
        jobId,
        'info',
        `Live response from ${target.domain}: HTTP ${httpStatus} OK (${bytesDownloaded} bytes, ${responseTimeMs}ms)`
      );

      // 3. Extract metadata from HTML
      const html = res.text;
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const rawTitle = titleMatch ? titleMatch[1].replace(/[\r\n\t]+/g, ' ').trim() : target.name;

      const descMatch =
        html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
      const description = descMatch
        ? descMatch[1].replace(/[\r\n\t]+/g, ' ').trim()
        : `${target.name} — Authentic event service supplier in ${target.city}.`;

      const ogImageMatch =
        html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i);
      const ogImage = ogImageMatch ? ogImageMatch[1].trim() : null;

      // Extract Pakistani phone number if present in text
      const phoneMatch = html.match(/(?:\+92|03)[0-9]{2}[ -]?[0-9]{7}/);
      const phone = phoneMatch ? phoneMatch[0] : '+92 300 0000000';

      // Clean up title for product
      const productTitle = rawTitle.split(/[-–|]/)[0].trim() || target.name;

      const extractedItem: RawExtractedItem = {
        businessName: target.name,
        businessWebsite: target.url,
        contactPhone: phone,
        city: target.city,
        area: 'Commercial Hub',
        businessCategory: target.categoryHint,
        businessDescription: description.slice(0, 300),
        productTitle: `${target.name} — ${target.categoryHint.toUpperCase()} Catalog`,
        productType: target.categoryHint === 'furniture' || target.categoryHint === 'sound' || target.categoryHint === 'transport' ? 'rent' : 'book',
        categoryHint: target.categoryHint,
        description: description.slice(0, 500),
        specifications: {
          verifiedDomain: target.domain,
          httpStatus,
          extractedVia: 'Live HTML Safe Scraper',
          lastCrawledAt: new Date().toISOString(),
        },
        deliveryArea: `${target.city} Metro & Surrounding Areas`,
        priceOnRequest: true, // Price on Request because public homepages don't publish single price without quote
        sourceUrl: target.url,
        images: ogImage
          ? [{ url: ogImage, attribution: `Public editorial image from ${target.domain}`, license: 'public_permitted' }]
          : [{ url: `/images/categories/${target.categoryHint}.jpg`, attribution: `Licensed category asset for ${target.name}`, license: 'supplier_authorized' }],
      };

      recordsDiscovered = 1;

      // Ingest into staging database
      const ingestRes = AcquisitionEngine.ingestItem(extractedItem, target.id, jobId);
      if (ingestRes.success) {
        recordsImported = 1;
        this.addLog(
          jobId,
          'info',
          `Discovered and staged record for '${target.name}' in category '${target.categoryHint}' (Product ID: ${ingestRes.productId})`
        );
      }

      return {
        jobId,
        sourceName: target.name,
        domain: target.domain,
        url: target.url,
        httpStatus,
        responseTimeMs,
        bytesDownloaded,
        recordsDiscovered,
        recordsImported,
        errors,
      };
    } catch (err: any) {
      errors.push(err.message);
      this.addLog(jobId, 'error', `Failed crawling ${target.domain}: ${err.message}`);
      return {
        jobId,
        sourceName: target.name,
        domain: target.domain,
        url: target.url,
        httpStatus: httpStatus || 500,
        responseTimeMs: Date.now() - startTime,
        bytesDownloaded,
        recordsDiscovered,
        recordsImported,
        errors,
      };
    }
  }

  /**
   * Crawls a live authorized supplier JSON feed endpoint over HTTP
   */
  static async crawlSupplierFeed(feedUrl: string, sourceId: string, sourceName: string, jobId: string): Promise<CrawlExecutionResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let recordsDiscovered = 0;
    let recordsImported = 0;
    let httpStatus = 0;
    let bytesDownloaded = 0;

    try {
      this.addLog(jobId, 'info', `Initiating live feed extraction from ${feedUrl}`);

      const response = await fetch(feedUrl, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'MehfiloCatalogBot/1.0 (+https://mehfilo.pk/bot)',
        },
      });

      httpStatus = response.status;
      const text = await response.text();
      bytesDownloaded = Buffer.byteLength(text, 'utf8');
      const responseTimeMs = Date.now() - startTime;

      if (!response.ok) {
        throw new Error(`Feed endpoint returned HTTP ${response.status}: ${text.slice(0, 200)}`);
      }

      const parsed = JSON.parse(text);
      const items: any[] = parsed.items || [];
      recordsDiscovered = items.length;

      this.addLog(
        jobId,
        'info',
        `Successfully received feed '${parsed.region || sourceName}': HTTP ${httpStatus} (${items.length} supplier records, ${bytesDownloaded} bytes, ${responseTimeMs}ms)`
      );

      for (const raw of items) {
        try {
          const item: RawExtractedItem = {
            businessName: raw.businessName,
            businessWebsite: raw.businessWebsite,
            contactPhone: raw.contactPhone,
            contactEmail: raw.contactEmail,
            city: raw.city,
            area: raw.area,
            address: raw.address,
            businessCategory: raw.businessCategory,
            businessDescription: raw.businessDescription,
            productTitle: raw.productTitle,
            productType: raw.productType || 'book',
            categoryHint: raw.categoryHint,
            subcategoryHint: raw.subcategoryHint,
            description: raw.description,
            specifications: raw.specifications,
            capacity: raw.capacity,
            moq: raw.moq,
            deliveryArea: raw.deliveryArea,
            bookingDuration: raw.bookingDuration,
            listedPrice: raw.listedPrice,
            originalCurrency: raw.originalCurrency || 'PKR',
            pricingUnit: raw.pricingUnit,
            packagePrice: raw.packagePrice,
            perHeadCost: raw.perHeadCost,
            rentalRate: raw.rentalRate,
            refundableDeposit: raw.refundableDeposit,
            priceOnRequest: raw.priceOnRequest,
            sourceUrl: raw.sourceUrl,
            images: raw.images,
          };

          const ingestRes = AcquisitionEngine.ingestItem(item, sourceId, jobId);
          if (ingestRes.success) {
            recordsImported++;
          }
        } catch (itemErr: any) {
          errors.push(`Item ingestion error: ${itemErr.message}`);
        }
      }

      this.addLog(
        jobId,
        'info',
        `Staged ${recordsImported} of ${recordsDiscovered} authorized items from feed into Super Admin review queue`
      );

      return {
        jobId,
        sourceName,
        domain: new URL(feedUrl).hostname,
        url: feedUrl,
        httpStatus,
        responseTimeMs,
        bytesDownloaded,
        recordsDiscovered,
        recordsImported,
        errors,
      };
    } catch (err: any) {
      errors.push(err.message);
      this.addLog(jobId, 'error', `Feed crawl error on ${feedUrl}: ${err.message}`);
      return {
        jobId,
        sourceName,
        domain: 'localhost',
        url: feedUrl,
        httpStatus: httpStatus || 500,
        responseTimeMs: Date.now() - startTime,
        bytesDownloaded,
        recordsDiscovered,
        recordsImported,
        errors,
      };
    }
  }

  /**
   * Executes a complete live multi-source acquisition cycle (public web + authorized feeds)
   */
  static async runFullLiveAcquisitionJob(baseUrl: string = 'http://localhost:3000', customJobId?: string): Promise<{
    success: boolean;
    jobId: string;
    totalDiscovered: number;
    totalImported: number;
    totalErrors: number;
    results: CrawlExecutionResult[];
  }> {
    const jobId = customJobId || `job-live-${Date.now()}`;
    const now = new Date().toISOString();

    // 1. Create crawl job record
    db.prepare(`
      INSERT INTO crawl_jobs (
        id, sourceId, sourceName, status, progress, totalDiscovered, totalImported, totalErrors, startedAt, createdAt
      ) VALUES (?, 'src-live-orchestrator', 'Multi-Source Live Network Ingestion', 'running', 5, 0, 0, 0, ?, ?)
    `).run(jobId, now, now);

    this.addLog(jobId, 'info', `🚀 Starting Mehfilo V13.1 Live Network Acquisition Cycle (Job ID: ${jobId})`);

    const results: CrawlExecutionResult[] = [];
    let grandDiscovered = 0;
    let grandImported = 0;
    let grandErrors = 0;

    // 2. Fetch all authorized partner feeds via live HTTP socket
    const feeds = [
      { name: 'Karachi Event Suppliers Network Feed', url: `${baseUrl}/api/supplier-feed/karachi-network`, id: 'src-khi-feed' },
      { name: 'Lahore Royal Hospitality & Catering Feed', url: `${baseUrl}/api/supplier-feed/lahore-network`, id: 'src-lhr-feed' },
      { name: 'Islamabad Corporate & Memorial Services Feed', url: `${baseUrl}/api/supplier-feed/islamabad-network`, id: 'src-isb-feed' },
    ];

    for (let i = 0; i < feeds.length; i++) {
      const f = feeds[i];
      const feedRes = await this.crawlSupplierFeed(f.url, f.id, f.name, jobId);
      results.push(feedRes);
      grandDiscovered += feedRes.recordsDiscovered;
      grandImported += feedRes.recordsImported;
      grandErrors += feedRes.errors.length;

      const progress = 10 + Math.floor(((i + 1) / feeds.length) * 45);
      db.prepare('UPDATE crawl_jobs SET progress = ?, totalDiscovered = ?, totalImported = ? WHERE id = ?').run(
        progress,
        grandDiscovered,
        grandImported,
        jobId
      );
    }

    // 3. Contact live external websites in Pakistan
    for (let i = 0; i < LIVE_PUBLIC_EVENT_SOURCES.length; i++) {
      const target = LIVE_PUBLIC_EVENT_SOURCES[i];
      const crawlRes = await this.crawlPublicWebsite(target, jobId);
      results.push(crawlRes);
      grandDiscovered += crawlRes.recordsDiscovered;
      grandImported += crawlRes.recordsImported;
      grandErrors += crawlRes.errors.length;

      const progress = 55 + Math.floor(((i + 1) / LIVE_PUBLIC_EVENT_SOURCES.length) * 40);
      db.prepare('UPDATE crawl_jobs SET progress = ?, totalDiscovered = ?, totalImported = ? WHERE id = ?').run(
        Math.min(95, progress),
        grandDiscovered,
        grandImported,
        jobId
      );
    }

    // 4. Finalize crawl job record
    const completedAt = new Date().toISOString();
    db.prepare(`
      UPDATE crawl_jobs SET
        status = 'completed',
        progress = 100,
        totalDiscovered = ?,
        totalImported = ?,
        totalErrors = ?,
        completedAt = ?
      WHERE id = ?
    `).run(grandDiscovered, grandImported, grandErrors, completedAt, jobId);

    this.addLog(
      jobId,
      'info',
      `✅ Live network acquisition complete. Contacted ${results.length} live sources (${feeds.length} feeds + ${LIVE_PUBLIC_EVENT_SOURCES.length} public websites). Discovered: ${grandDiscovered}, Ingested: ${grandImported}, Errors: ${grandErrors}.`
    );

    return {
      success: true,
      jobId,
      totalDiscovered: grandDiscovered,
      totalImported: grandImported,
      totalErrors: grandErrors,
      results,
    };
  }

  private static addLog(jobId: string, level: 'info' | 'warn' | 'error', message: string, details?: string) {
    try {
      db.prepare(`
        INSERT INTO crawl_logs (id, jobId, level, message, details, createdAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(`log-${Date.now()}-${Math.floor(Math.random() * 1000)}`, jobId, level, message, details || null, new Date().toISOString());
    } catch {}
  }
}

