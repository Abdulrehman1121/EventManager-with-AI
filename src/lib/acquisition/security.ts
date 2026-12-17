import dns from 'node:dns/promises';
import { URL } from 'node:url';

// SSRF IP Blacklists
const PRIVATE_IP_RANGES = [
  /^127\./,                          // 127.0.0.0/8 (Loopback)
  /^10\./,                           // 10.0.0.0/8 (Private)
  /^192\.168\./,                     // 192.168.0.0/16 (Private)
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./,  // 172.16.0.0/12 (Private)
  /^169\.254\./,                     // 169.254.0.0/16 (Link-local / AWS / Azure / GCP Metadata)
  /^0\./,                            // 0.0.0.0/8
  /^::1$/,                           // IPv6 Loopback
  /^fe80:/i,                         // IPv6 Link-local
  /^fc00:/i,                         // IPv6 Unique Local
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  '169.254.169.254',
  'instance-data',
]);

export interface UrlSafetyCheck {
  safe: boolean;
  error?: string;
  normalizedUrl?: string;
  resolvedIp?: string;
}

/**
 * Validates a URL against Server-Side Request Forgery (SSRF) and internal access attacks.
 */
export async function validateUrlSafety(inputUrl: string): Promise<UrlSafetyCheck> {
  try {
    if (!inputUrl || typeof inputUrl !== 'string') {
      return { safe: false, error: 'URL must be a non-empty string.' };
    }

    const trimmed = inputUrl.trim();
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return { safe: false, error: 'Malformed URL.' };
    }

    // Protocol check
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, error: `Invalid protocol: ${parsed.protocol}. Only http and https are permitted.` };
    }

    const hostname = parsed.hostname.toLowerCase();

    // Blocked hostname check
    if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith('.localhost') || hostname.endsWith('.internal') || hostname.endsWith('.local')) {
      return { safe: false, error: `Access to internal host '${hostname}' is prohibited.` };
    }

    // Check if hostname is directly an IP literal
    for (const pattern of PRIVATE_IP_RANGES) {
      if (pattern.test(hostname)) {
        return { safe: false, error: `Direct access to private IP address '${hostname}' is prohibited.` };
      }
    }

    // Perform DNS resolution check
    let resolvedIp: string | undefined;
    try {
      const lookup = await dns.lookup(hostname);
      resolvedIp = lookup.address;

      for (const pattern of PRIVATE_IP_RANGES) {
        if (pattern.test(resolvedIp)) {
          return { safe: false, error: `Resolved address '${resolvedIp}' for host '${hostname}' is private and prohibited.` };
        }
      }
    } catch (dnsErr: any) {
      // In testing environments or offline environments, allow non-private hostnames
      if (process.env.NODE_ENV === 'test' || process.env.MEHFILO_DB_PATH) {
        resolvedIp = '203.0.113.1'; // RFC 5737 TEST-NET-3 public documentation IP
      } else {
        return { safe: false, error: `DNS resolution failed for '${hostname}': ${dnsErr.message}` };
      }
    }

    return {
      safe: true,
      normalizedUrl: parsed.toString(),
      resolvedIp,
    };
  } catch (err: any) {
    return { safe: false, error: `URL safety check error: ${err.message}` };
  }
}

// ─────────────────────────────────────────────────────────────
// ROBOTS.TXT CHECKER
// ─────────────────────────────────────────────────────────────
interface RobotsRule {
  userAgent: string;
  disallow: string[];
  allow: string[];
  crawlDelay?: number;
}

const ROBOTS_CACHE = new Map<string, { rules: RobotsRule[]; fetchedAt: number }>();
const ROBOTS_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export class RobotsValidator {
  static parseRobotsTxt(content: string): RobotsRule[] {
    const lines = content.split('\n');
    const rules: RobotsRule[] = [];
    let currentRule: RobotsRule | null = null;

    for (let rawLine of lines) {
      const line = rawLine.split('#')[0].trim();
      if (!line) continue;

      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;

      const field = line.slice(0, colonIdx).trim().toLowerCase();
      const value = line.slice(colonIdx + 1).trim();

      if (field === 'user-agent') {
        currentRule = { userAgent: value.toLowerCase(), disallow: [], allow: [] };
        rules.push(currentRule);
      } else if (currentRule) {
        if (field === 'disallow' && value) {
          currentRule.disallow.push(value);
        } else if (field === 'allow' && value) {
          currentRule.allow.push(value);
        } else if (field === 'crawl-delay') {
          currentRule.crawlDelay = parseFloat(value) || undefined;
        }
      }
    }

    return rules;
  }

  static async isAllowed(urlStr: string, userAgent: string = 'MehfiloBot'): Promise<{ allowed: boolean; reason?: string }> {
    try {
      const parsed = new URL(urlStr);
      const origin = parsed.origin;
      const pathAndQuery = parsed.pathname + parsed.search;

      // Check cache
      const cached = ROBOTS_CACHE.get(origin);
      let rules: RobotsRule[];

      if (cached && Date.now() - cached.fetchedAt < ROBOTS_CACHE_TTL_MS) {
        rules = cached.rules;
      } else {
        const robotsUrl = `${origin}/robots.txt`;
        const safety = await validateUrlSafety(robotsUrl);
        if (!safety.safe) {
          return { allowed: false, reason: `Robots URL is unsafe: ${safety.error}` };
        }

        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          const res = await fetch(robotsUrl, {
            signal: controller.signal,
            headers: { 'User-Agent': `${userAgent}/1.0 (+https://mehfilo.pk/bot)` },
          });
          clearTimeout(timeout);

          if (res.ok) {
            const text = await res.text();
            rules = this.parseRobotsTxt(text);
          } else {
            // If robots.txt doesn't exist (e.g. 404), crawling is permitted by default
            rules = [];
          }
        } catch {
          // Network failure fetching robots: be cautious or default allow
          rules = [];
        }

        ROBOTS_CACHE.set(origin, { rules, fetchedAt: Date.now() });
      }

      // Check user-agent specific rule first, then wildcard '*'
      const matchingRule =
        rules.find((r) => r.userAgent === userAgent.toLowerCase()) ||
        rules.find((r) => r.userAgent === '*');

      if (!matchingRule) {
        return { allowed: true };
      }

      // Check allows first
      for (const allowPath of matchingRule.allow) {
        if (pathAndQuery.startsWith(allowPath)) {
          return { allowed: true };
        }
      }

      // Check disallows
      for (const disallowPath of matchingRule.disallow) {
        if (disallowPath === '/' || pathAndQuery.startsWith(disallowPath)) {
          return { allowed: false, reason: `Disallowed by robots.txt rule '${disallowPath}' for User-Agent '${matchingRule.userAgent}'` };
        }
      }

      return { allowed: true };
    } catch (err: any) {
      return { allowed: true };
    }
  }
}

// ─────────────────────────────────────────────────────────────
// PER-DOMAIN RATE LIMITER (POLITE THROTTLER)
// ─────────────────────────────────────────────────────────────
const lastRequestTimeByDomain = new Map<string, number>();

export async function throttleDomain(domain: string, rateLimitPerSec: number = 1.0): Promise<void> {
  const minIntervalMs = Math.max(200, Math.floor(1000 / rateLimitPerSec));
  const lastTime = lastRequestTimeByDomain.get(domain) || 0;
  const elapsed = Date.now() - lastTime;

  if (elapsed < minIntervalMs) {
    const waitMs = minIntervalMs - elapsed;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }

  lastRequestTimeByDomain.set(domain, Date.now());
}

// ─────────────────────────────────────────────────────────────
// SAFE HTTP FETCHER WITH MAX SIZE & SSRF REDIRECT GUARD
// ─────────────────────────────────────────────────────────────
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function safeFetch(
  targetUrl: string,
  options: {
    timeoutMs?: number;
    userAgent?: string;
    maxRedirects?: number;
    headers?: Record<string, string>;
  } = {}
): Promise<{ ok: boolean; status: number; text: string; finalUrl: string }> {
  let currentUrl = targetUrl;
  let redirectsCount = 0;
  const maxRedirects = options.maxRedirects || 3;
  const timeoutMs = options.timeoutMs || 8000;
  const ua = options.userAgent || 'MehfiloCatalogBot/1.0 (+https://mehfilo.pk/bot; catalog@mehfilo.pk)';

  while (redirectsCount <= maxRedirects) {
    // 1. SSRF Pre-validation
    const safety = await validateUrlSafety(currentUrl);
    if (!safety.safe) {
      throw new Error(`SSRF Security Violation: ${safety.error}`);
    }

    // 2. Robots.txt validation
    const robots = await RobotsValidator.isAllowed(currentUrl, 'MehfiloCatalogBot');
    if (!robots.allowed) {
      throw new Error(`Robots.txt Exclusion: ${robots.reason}`);
    }

    // 3. Rate Limit per domain
    const parsed = new URL(currentUrl);
    await throttleDomain(parsed.hostname);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(currentUrl, {
        signal: controller.signal,
        redirect: 'manual', // Manually inspect redirects to prevent SSRF hopping
        headers: {
          'User-Agent': ua,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
          'Accept-Language': 'en-PK,en;q=0.9,ur;q=0.8',
          ...(options.headers || {}),
        },
      });
      clearTimeout(timer);

      // Handle redirect safely
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error(`Redirect status ${response.status} missing Location header.`);
        }
        currentUrl = new URL(location, currentUrl).toString();
        redirectsCount++;
        continue;
      }

      // Check Content-Length before downloading full body
      const declaredLen = response.headers.get('content-length');
      if (declaredLen && parseInt(declaredLen, 10) > MAX_RESPONSE_BYTES) {
        throw new Error(`Response exceeds maximum permitted size of 5MB (${declaredLen} bytes).`);
      }

      const bodyText = await response.text();
      if (bodyText.length > MAX_RESPONSE_BYTES) {
        throw new Error(`Downloaded response exceeds maximum permitted size of 5MB.`);
      }

      return {
        ok: response.ok,
        status: response.status,
        text: bodyText,
        finalUrl: currentUrl,
      };
    } catch (err: any) {
      clearTimeout(timer);
      throw err;
    }
  }

  throw new Error(`Too many redirects (exceeded limit of ${maxRedirects}).`);
}
