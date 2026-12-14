#!/usr/bin/env node
/**
 * Internship Compass — Polite Public Discovery Check (Report-Only)
 *
 * - Plain Node.js (no extra dependencies).
 * - Checks ONLY public official source URLs already present in this repository's
 *   verified source registry and opportunity data (and optionally Supabase public read via anon key).
 * - Respects robots.txt (Disallow & Crawl-delay), uses one sequential request per host
 *   with polite delays, enforces timeouts, caps response size, blocks private/loopback IPs,
 *   and follows limited safe redirects without any login/paywall bypass.
 * - NEVER auto-publishes and NEVER writes to live opportunities or Supabase review_queue.
 *   (Writing to review_queue in Supabase requires an admin/service credential, which is
 *   intentionally not used in this $0 workflow.)
 */

import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const USER_AGENT =
  'InternshipCompassDiscovery/1.0 (+https://github.com/internship-compass; public-source-check; see docs/DISCOVERY.md)';
const USER_AGENT_TOKEN = 'internshipcompassdiscovery';
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_REDIRECTS = 4;
const MAX_BODY_BYTES = 512 * 1024; // 512 KB cap
const DEFAULT_HOST_DELAY_MS = 1_500;
const MAX_CRAWL_DELAY_MS = 10_000;

const ROOT_DIR = process.cwd();
const OUTPUT_DIR = process.env.DISCOVERY_OUTPUT_DIR
  ? path.resolve(ROOT_DIR, process.env.DISCOVERY_OUTPUT_DIR)
  : ROOT_DIR;
const REPORT_JSON_PATH = path.join(OUTPUT_DIR, 'discovery-report.json');
const REPORT_MD_PATH = path.join(OUTPUT_DIR, 'discovery-report.md');

const KEYWORDS = [
  'internship',
  'intern',
  'scholarship',
  'fellowship',
  'deadline',
  'apply',
  'application',
  'open',
  'closed',
  'eligibility',
  'funding',
  'remote',
];

function isPrivateOrReservedIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIp(ip) {
  const clean = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (net.isIPv4(clean)) {
    return isPrivateOrReservedIpv4(clean);
  }
  if (net.isIPv6(clean)) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('::ffff:')) {
      return isPrivateOrReservedIpv4(clean.slice(7));
    }
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // ULA
    if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
      return true; // link-local fe80::/10
    }
    return false;
  }
  return true;
}

class UnsafeUrlError extends Error {}

async function assertSafePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError('Invalid URL format');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new UnsafeUrlError(`Unsupported scheme: ${parsed.protocol}`);
  }
  if (parsed.username || parsed.password) {
    throw new UnsafeUrlError('URLs with embedded credentials are not allowed');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new UnsafeUrlError(`Disallowed private/local hostname: ${host}`);
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new UnsafeUrlError(`Disallowed private IP address: ${host}`);
    }
    return parsed;
  }

  const resolved = await dns.lookup(host, { all: true });
  if (!resolved || resolved.length === 0) {
    throw new Error(`DNS resolution returned no addresses for ${host}`);
  }
  for (const record of resolved) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new UnsafeUrlError(
        `Hostname ${host} resolved to disallowed private IP ${record.address}`
      );
    }
  }
  return parsed;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const lastHostRequestAt = new Map();

async function throttleHost(hostname, crawlDelayMs = DEFAULT_HOST_DELAY_MS) {
  const delay = Math.max(DEFAULT_HOST_DELAY_MS, Math.min(crawlDelayMs, MAX_CRAWL_DELAY_MS));
  const last = lastHostRequestAt.get(hostname);
  if (last) {
    const elapsed = Date.now() - last;
    if (elapsed < delay) {
      await sleep(delay - elapsed);
    }
  }
  lastHostRequestAt.set(hostname, Date.now());
}

async function readResponseWithCap(response, maxBytes = MAX_BODY_BYTES) {
  if (!response.body) return { text: '', truncated: false, byteLength: 0 };
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  let truncated = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        const remaining = maxBytes - total;
        if (value.byteLength > remaining) {
          chunks.push(value.subarray(0, remaining));
          total += remaining;
          truncated = true;
          await reader.cancel();
          break;
        }
        chunks.push(value);
        total += value.byteLength;
      }
    }
  } catch {
    // Return partial captured text if stream closes unexpectedly
  }

  const decoder = new TextDecoder('utf-8', { fatal: false });
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: decoder.decode(combined), truncated, byteLength: total };
}

async function fetchWithSafeRedirects(initialUrl, { crawlDelayMs = DEFAULT_HOST_DELAY_MS } = {}) {
  let currentUrl = initialUrl;
  const visited = [];

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const parsed = await assertSafePublicUrl(currentUrl);
    await throttleHost(parsed.hostname.toLowerCase(), crawlDelayMs);

    const response = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: parsed.toString(), redirects: visited };
      }
      const nextUrl = new URL(location, parsed).toString();
      visited.push({ from: parsed.toString(), to: nextUrl, status: response.status });
      currentUrl = nextUrl;
      continue;
    }

    return { response, finalUrl: parsed.toString(), redirects: visited };
  }

  throw new Error(`Exceeded maximum redirects (${MAX_REDIRECTS})`);
}

function parseRobotsTxt(content) {
  const groups = [];
  let currentAgents = [];
  let currentRules = [];

  const flush = () => {
    if (currentAgents.length > 0) {
      groups.push({ agents: currentAgents, rules: currentRules });
    }
    currentAgents = [];
    currentRules = [];
  };

  for (const rawLine of content.split(/\r?\n/)) {
    const cleanLine = rawLine.replace(/#.*$/, '').trim();
    if (!cleanLine) {
      flush();
      continue;
    }
    const colon = cleanLine.indexOf(':');
    if (colon <= 0) continue;
    const directive = cleanLine.slice(0, colon).trim().toLowerCase();
    const value = cleanLine.slice(colon + 1).trim();

    if (directive === 'user-agent') {
      if (currentRules.length > 0) flush();
      currentAgents.push(value.toLowerCase());
    } else if (directive === 'disallow' || directive === 'allow' || directive === 'crawl-delay') {
      currentRules.push({ directive, value });
    }
  }
  flush();

  const matchingSpecific = groups.filter((g) =>
    g.agents.some((ua) => ua !== '*' && USER_AGENT_TOKEN.includes(ua))
  );
  const matchingWildcard = groups.filter((g) => g.agents.includes('*'));
  const activeGroups = matchingSpecific.length > 0 ? matchingSpecific : matchingWildcard;

  const allowRules = [];
  const disallowRules = [];
  let crawlDelaySeconds = null;

  for (const g of activeGroups) {
    for (const r of g.rules) {
      if (r.directive === 'disallow' && r.value) disallowRules.push(r.value);
      if (r.directive === 'allow' && r.value) allowRules.push(r.value);
      if (r.directive === 'crawl-delay') {
        const parsedDelay = Number(r.value);
        if (Number.isFinite(parsedDelay) && parsedDelay > 0) {
          crawlDelaySeconds = parsedDelay;
        }
      }
    }
  }

  return { allowRules, disallowRules, crawlDelaySeconds };
}

function robotsRuleMatches(pathWithQuery, pattern) {
  if (!pattern) return false;
  if (pattern === '/') return true;
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const endAnchored = pattern.endsWith('$') ? escaped.slice(0, -2) + '$' : escaped;
  try {
    return new RegExp(`^${endAnchored}`).test(pathWithQuery);
  } catch {
    return pathWithQuery.startsWith(pattern);
  }
}

function isPathAllowedByRobots(pathWithQuery, parsedRobots) {
  let bestAllow = -1;
  let bestDisallow = -1;

  for (const rule of parsedRobots.allowRules) {
    if (robotsRuleMatches(pathWithQuery, rule)) {
      bestAllow = Math.max(bestAllow, rule.length);
    }
  }
  for (const rule of parsedRobots.disallowRules) {
    if (robotsRuleMatches(pathWithQuery, rule)) {
      bestDisallow = Math.max(bestDisallow, rule.length);
    }
  }

  if (bestDisallow === -1) return true;
  return bestAllow >= bestDisallow;
}

const robotsCache = new Map();

async function checkRobotsPermission(targetUrl) {
  const parsed = await assertSafePublicUrl(targetUrl);
  const origin = parsed.origin;
  const pathWithQuery = `${parsed.pathname || '/'}${parsed.search || ''}`;

  let policy = robotsCache.get(origin);
  if (!policy) {
    try {
      const robotsUrl = `${origin}/robots.txt`;
      const { response } = await fetchWithSafeRedirects(robotsUrl);
      if (response.status >= 200 && response.status < 300) {
        const { text } = await readResponseWithCap(response, 128 * 1024);
        policy = { ...parseRobotsTxt(text), status: response.status };
      } else {
        policy = {
          allowRules: [],
          disallowRules: [],
          crawlDelaySeconds: null,
          status: response.status,
        };
      }
    } catch {
      policy = {
        allowRules: [],
        disallowRules: [],
        crawlDelaySeconds: null,
        status: null,
      };
    }
    robotsCache.set(origin, policy);
  }

  const allowed = isPathAllowedByRobots(pathWithQuery, policy);
  const crawlDelayMs = policy.crawlDelaySeconds
    ? policy.crawlDelaySeconds * 1000
    : DEFAULT_HOST_DELAY_MS;

  return {
    allowed,
    crawlDelayMs,
    robotsStatus: policy.status,
  };
}

function decodeBasicEntities(str) {
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ');
}

function extractHtmlEvidence(html, contentType = '') {
  const isHtml = !contentType || /html|xhtml|text\/plain/i.test(contentType);
  if (!isHtml) {
    return {
      pageTitle: null,
      snippet: `Non-HTML content (${contentType})`,
      contentHash: crypto.createHash('sha256').update(html).digest('hex').slice(0, 16),
      keywordSignals: [],
    };
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch
    ? decodeBasicEntities(titleMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(
        0,
        160
      )
    : null;

  const stripped = decodeBasicEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  const lower = stripped.toLowerCase();
  const keywordSignals = KEYWORDS.filter((kw) => new RegExp(`\\b${kw}s?\\b`, 'i').test(lower));
  const snippet = stripped.slice(0, 240);
  const contentHash = crypto
    .createHash('sha256')
    .update(stripped.slice(0, 100_000))
    .digest('hex')
    .slice(0, 16);

  return { pageTitle, snippet, contentHash, keywordSignals };
}

/**
 * Extract ONLY verified public source URLs already present in the repository data files.
 */
function loadSourcesFromRepo() {
  const registryPath = path.join(ROOT_DIR, 'src/data/adminWorkflowData.ts');
  const oppsPath = path.join(ROOT_DIR, 'src/data/opportunities.ts');

  const registryText = fs.readFileSync(registryPath, 'utf8');
  const oppsText = fs.readFileSync(oppsPath, 'utf8');

  const sourcesByUrl = new Map();

  // 1. Parse INITIAL_SOURCE_REGISTRY blocks with non-null officialHref
  const regArrayMatch = registryText.match(
    /export const INITIAL_SOURCE_REGISTRY[^=]*=\s*\[([\s\S]*?)\n\];/
  );
  if (regArrayMatch) {
    const blockRegex = /\{\s*id:\s*'([^']+)'[\s\S]*?name:\s*'([^']+)'[\s\S]*?organisation:\s*'([^']+)'[\s\S]*?type:\s*'([^']+)'[\s\S]*?officialHref:\s*(null|'([^']+)')[\s\S]*?\}/g;
    let match;
    while ((match = blockRegex.exec(regArrayMatch[1])) !== null) {
      const url = match[6];
      if (!url) continue;
      const key = url.toLowerCase().replace(/\/+$/, '');
      sourcesByUrl.set(key, {
        sourceName: match[2],
        organisation: match[3],
        sourceType: match[4],
        officialUrl: url,
        originFile: 'src/data/adminWorkflowData.ts',
        knownListings: [],
      });
    }
  }

  // 2. Parse INITIAL_OPPORTUNITIES for officialUrl / sourceUrl & map known listings
  const oppBlockRegex = /\{\s*id:\s*'([^']+)'[\s\S]*?title:\s*(?:'([^']*)'|"([^"]*)")[\s\S]*?org:\s*(?:'([^']*)'|"([^"]*)")[\s\S]*?deadlineDisplay:\s*(?:'([^']*)'|"([^"]*)")[\s\S]*?officialUrl:\s*'([^']+)'[\s\S]*?sourceUrl:\s*'([^']+)'[\s\S]*?availabilityStatus:\s*'([^']+)'/g;
  let oppMatch;
  while ((oppMatch = oppBlockRegex.exec(oppsText)) !== null) {
    const oppId = oppMatch[1];
    const title = oppMatch[2] || oppMatch[3] || oppId;
    const org = oppMatch[4] || oppMatch[5] || '';
    const deadlineDisplay = oppMatch[6] || oppMatch[7] || '';
    const officialUrl = oppMatch[8];
    const sourceUrl = oppMatch[9];
    const availabilityStatus = oppMatch[10];

    for (const candidateUrl of new Set([officialUrl, sourceUrl])) {
      if (!candidateUrl || !/^https?:\/\//i.test(candidateUrl)) continue;
      const key = candidateUrl.toLowerCase().replace(/\/+$/, '');
      if (!sourcesByUrl.has(key)) {
        sourcesByUrl.set(key, {
          sourceName: org || title,
          organisation: org || title,
          sourceType: 'Listing official/source URL',
          officialUrl: candidateUrl,
          originFile: 'src/data/opportunities.ts',
          knownListings: [],
        });
      }
      sourcesByUrl.get(key).knownListings.push({
        id: oppId,
        title,
        availabilityStatus,
        deadlineDisplay,
      });
    }
  }

  return Array.from(sourcesByUrl.values());
}

/**
 * Optional read-only Supabase public catalog URL check using anon key only (never service_role).
 */
async function loadOptionalSupabasePublicUrls(existingSources) {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!supabaseUrl || !anonKey) {
    return { usedSupabase: false, addedCount: 0, note: 'Optional Supabase anon env vars not set — used repo data only.' };
  }

  try {
    const parsedBase = await assertSafePublicUrl(supabaseUrl);
    const headers = {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      Accept: 'application/json',
    };

    const [orgsRes, oppsRes] = await Promise.all([
      fetch(`${parsedBase.origin}/rest/v1/organisations?select=name,official_url`, {
        headers,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }),
      fetch(`${parsedBase.origin}/rest/v1/opportunities?select=title,official_url,source_url,status`, {
        headers,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }),
    ]);

    if (!orgsRes.ok || !oppsRes.ok) {
      return {
        usedSupabase: false,
        addedCount: 0,
        note: `Optional Supabase anon read returned HTTP ${orgsRes.status}/${oppsRes.status} — fell back to repo data.`,
      };
    }

    const byKey = new Map(
      existingSources.map((s) => [s.officialUrl.toLowerCase().replace(/\/+$/, ''), s])
    );
    let addedCount = 0;

    const orgRows = await orgsRes.json();
    for (const row of Array.isArray(orgRows) ? orgRows : []) {
      const url = typeof row?.official_url === 'string' ? row.official_url.trim() : '';
      if (!/^https?:\/\//i.test(url)) continue;
      const key = url.toLowerCase().replace(/\/+$/, '');
      if (!byKey.has(key)) {
        const entry = {
          sourceName: row.name || url,
          organisation: row.name || url,
          sourceType: 'Employer (Supabase public read)',
          officialUrl: url,
          originFile: 'supabase:public.organisations',
          knownListings: [],
        };
        byKey.set(key, entry);
        existingSources.push(entry);
        addedCount += 1;
      }
    }

    const oppRows = await oppsRes.json();
    for (const row of Array.isArray(oppRows) ? oppRows : []) {
      for (const field of [row?.official_url, row?.source_url]) {
        const url = typeof field === 'string' ? field.trim() : '';
        if (!/^https?:\/\//i.test(url)) continue;
        const key = url.toLowerCase().replace(/\/+$/, '');
        if (!byKey.has(key)) {
          const entry = {
            sourceName: row.title || url,
            organisation: row.title || url,
            sourceType: 'Opportunity (Supabase public read)',
            officialUrl: url,
            originFile: 'supabase:public.opportunities',
            knownListings: [
              {
                id: row.title || key,
                title: row.title || url,
                availabilityStatus: row.status || 'Check official site',
                deadlineDisplay: 'Check Supabase listing',
              },
            ],
          };
          byKey.set(key, entry);
          existingSources.push(entry);
          addedCount += 1;
        }
      }
    }

    return {
      usedSupabase: true,
      addedCount,
      note: `Optional Supabase public read succeeded via anon key (${addedCount} extra URL(s) merged).`,
    };
  } catch (err) {
    return {
      usedSupabase: false,
      addedCount: 0,
      note: `Optional Supabase anon read skipped (${err instanceof Error ? err.message : 'network error'}).`,
    };
  }
}

function evaluateFinding(source, httpStatus, finalUrl, evidence, errorReason = null) {
  if (errorReason) {
    return {
      status: 'error',
      changeSignal: 'Unreachable or failed check — human verification required',
      confidence: 'low',
      confidenceReason: `Fetch failed cleanly without retry bypass: ${errorReason}`,
    };
  }

  if (httpStatus === 401 || httpStatus === 403 || httpStatus === 407) {
    return {
      status: 'blocked_or_auth',
      changeSignal: `Returned HTTP ${httpStatus} (access restricted/challenge) — not bypassed`,
      confidence: 'low',
      confidenceReason: `HTTP ${httpStatus} restricted automated access; check manually in a browser.`,
    };
  }

  if (httpStatus === 404 || httpStatus === 410) {
    return {
      status: 'not_found',
      changeSignal: `Possible broken/moved listing — returned HTTP ${httpStatus} (review recommended)`,
      confidence: 'high',
      confidenceReason: `Server explicitly returned HTTP ${httpStatus}; human reviewer should confirm whether URL moved.`,
    };
  }

  if (httpStatus >= 400) {
    return {
      status: 'http_error',
      changeSignal: `Returned HTTP ${httpStatus} — requires manual check`,
      confidence: 'low',
      confidenceReason: `Server returned error status HTTP ${httpStatus}.`,
    };
  }

  const redirectChangedHost = (() => {
    try {
      return new URL(source.officialUrl).hostname !== new URL(finalUrl).hostname;
    } catch {
      return false;
    }
  })();

  const hasStrongKeywords = evidence.keywordSignals.length >= 2;
  const knownText = source.knownListings.map((l) => l.title.toLowerCase()).join(' ');
  const mentionsClosed = evidence.keywordSignals.includes('closed');
  const knownHasOpen = source.knownListings.some((l) => /open/i.test(l.availabilityStatus));

  let changeSignal = 'Reachable (2xx) — no automated auto-publish; compare snapshot if reviewing';
  if (redirectChangedHost) {
    changeSignal = `Redirected across hosts (${new URL(finalUrl).hostname}) — review final destination`;
  } else if (mentionsClosed && knownHasOpen) {
    changeSignal = 'Page contains "closed" keyword while a linked listing is marked open — review advised';
  } else if (knownText && evidence.pageTitle) {
    changeSignal = `Reachable (HTTP ${httpStatus}) with ${evidence.keywordSignals.length} opportunity keyword signal(s)`;
  }

  if (httpStatus >= 200 && httpStatus < 300 && evidence.pageTitle && hasStrongKeywords) {
    return {
      status: 'ok',
      changeSignal,
      confidence: 'high',
      confidenceReason: `HTTP ${httpStatus} with readable page title and ${evidence.keywordSignals.length} matching keywords (${evidence.keywordSignals.slice(0, 5).join(', ')}).`,
    };
  }

  return {
    status: 'ok_partial',
    changeSignal,
    confidence: 'medium',
    confidenceReason: `HTTP ${httpStatus} reachable, but static HTML returned limited title/keyword signals (may rely on client-side rendering).`,
  };
}

async function checkSingleSource(source) {
  const checkedAt = new Date().toISOString();

  try {
    await assertSafePublicUrl(source.officialUrl);
  } catch (err) {
    const isUnsafe = err instanceof UnsafeUrlError;
    const message = err instanceof Error ? err.message : 'Network or URL validation error';
    return {
      sourceName: source.sourceName,
      organisation: source.organisation,
      sourceType: source.sourceType,
      officialUrl: source.officialUrl,
      originFile: source.originFile,
      checkedAt,
      httpStatus: null,
      finalUrl: null,
      robotsAllowed: null,
      pageTitle: null,
      snippetHash: null,
      keywordSignals: [],
      knownListings: source.knownListings,
      status: isUnsafe ? 'rejected_unsafe_url' : 'error',
      changeSignal: isUnsafe
        ? 'URL failed public-host safety validation'
        : 'Unreachable or DNS resolution failed — human verification required',
      confidence: 'low',
      confidenceReason: isUnsafe ? message : `Could not resolve or reach host: ${message}`,
    };
  }

  const robots = await checkRobotsPermission(source.officialUrl);
  if (!robots.allowed) {
    return {
      sourceName: source.sourceName,
      organisation: source.organisation,
      sourceType: source.sourceType,
      officialUrl: source.officialUrl,
      originFile: source.originFile,
      checkedAt,
      httpStatus: null,
      finalUrl: null,
      robotsAllowed: false,
      pageTitle: null,
      snippetHash: null,
      keywordSignals: [],
      knownListings: source.knownListings,
      status: 'skipped_robots',
      changeSignal: 'Skipped per site robots.txt Disallow rule',
      confidence: 'low',
      confidenceReason: 'Skipped because robots.txt disallows automated access for this path.',
    };
  }

  try {
    const { response, finalUrl, redirects } = await fetchWithSafeRedirects(source.officialUrl, {
      crawlDelayMs: robots.crawlDelayMs,
    });

    const contentType = response.headers.get('content-type') || '';
    const { text } = await readResponseWithCap(response, MAX_BODY_BYTES);
    const evidence = extractHtmlEvidence(text, contentType);
    const evaluation = evaluateFinding(source, response.status, finalUrl, evidence);

    return {
      sourceName: source.sourceName,
      organisation: source.organisation,
      sourceType: source.sourceType,
      officialUrl: source.officialUrl,
      originFile: source.originFile,
      checkedAt,
      httpStatus: response.status,
      finalUrl,
      redirectCount: redirects.length,
      robotsAllowed: true,
      pageTitle: evidence.pageTitle,
      snippetHash: evidence.contentHash,
      keywordSignals: evidence.keywordSignals,
      knownListings: source.knownListings,
      ...evaluation,
    };
  } catch (err) {
    const errorReason = err instanceof Error ? err.message : String(err);
    const evaluation = evaluateFinding(source, null, null, null, errorReason);
    return {
      sourceName: source.sourceName,
      organisation: source.organisation,
      sourceType: source.sourceType,
      officialUrl: source.officialUrl,
      originFile: source.originFile,
      checkedAt,
      httpStatus: null,
      finalUrl: null,
      robotsAllowed: true,
      pageTitle: null,
      snippetHash: null,
      keywordSignals: [],
      knownListings: source.knownListings,
      ...evaluation,
    };
  }
}

function buildMarkdownReport(report) {
  const lines = [
    '# Internship Compass — Public Source Discovery Report (Review Queue Only)',
    '',
    '> **Mode:** Report-only human review queue. **Never auto-publishes** to live `opportunities`.',
    '> **Database status:** Does **not** write to Supabase `review_queue` because writing to `review_queue` requires an admin/service credential intentionally omitted from this `$0` public workflow.',
    '',
    `- **Generated at:** \`${report.generatedAt}\``,
    `- **Sources checked:** ${report.summary.total} (${report.summary.reachable} reachable, ${report.summary.skippedRobots} skipped by robots.txt, ${report.summary.errorsOrBlocked} unreachable/restricted)`,
    `- **Catalog source:** ${report.catalogNote}`,
    `- **User-Agent:** \`${USER_AGENT}\``,
    '',
    '## Source Findings (Human Review Queue)',
    '',
    '| Source | Status | HTTP | Confidence | Page Title / Snippet Hash | Signals & Review Note |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
  ];

  for (const item of report.findings) {
    const cleanCell = (s) => s.replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').trim();
    const titleCell = item.pageTitle
      ? `${cleanCell(item.pageTitle)} (\`${item.snippetHash || '-'}\`)`
      : item.snippetHash
        ? `\`${item.snippetHash}\``
        : '—';
    const signals = item.keywordSignals.length > 0 ? item.keywordSignals.slice(0, 5).join(', ') : 'none';
    const reviewNote = `${cleanCell(item.changeSignal)} — *${cleanCell(item.confidenceReason)}* (keywords: ${signals})`;
    lines.push(
      `| [${cleanCell(item.sourceName)}](${item.officialUrl}) | ${item.status} | ${item.httpStatus ?? '—'} | **${item.confidence}** | ${titleCell} | ${reviewNote} |`
    );
  }

  lines.push(
    '',
    '## Confidence Guide',
    '- **high:** HTTP 2xx HTML response with readable title and ≥2 opportunity keywords, or explicit HTTP 404/410 removal signal.',
    '- **medium:** Reachable (2xx) with sparse static HTML signals (common for JS-rendered pages — verify manually in browser).',
    '- **low:** Unreachable, timeout, HTTP 4xx/5xx restriction, or skipped cleanly due to `robots.txt`.'
  );

  return `${lines.join('\n')}\n`;
}

async function main() {
  const sources = loadSourcesFromRepo();
  const supaStatus = await loadOptionalSupabasePublicUrls(sources);

  const findings = [];
  for (const source of sources) {
    const result = await checkSingleSource(source);
    findings.push(result);
  }

  const summary = {
    total: findings.length,
    reachable: findings.filter((f) => f.status === 'ok' || f.status === 'ok_partial').length,
    skippedRobots: findings.filter((f) => f.status === 'skipped_robots').length,
    errorsOrBlocked: findings.filter(
      (f) =>
        f.status === 'error' ||
        f.status === 'blocked_or_auth' ||
        f.status === 'not_found' ||
        f.status === 'http_error' ||
        f.status === 'rejected_unsafe_url'
    ).length,
    highConfidence: findings.filter((f) => f.confidence === 'high').length,
    mediumConfidence: findings.filter((f) => f.confidence === 'medium').length,
    lowConfidence: findings.filter((f) => f.confidence === 'low').length,
  };

  const report = {
    schemaVersion: 1,
    mode: 'report-only',
    autoPublish: false,
    writesToSupabaseReviewQueue: false,
    generatedAt: new Date().toISOString(),
    catalogNote: supaStatus.note,
    userAgent: USER_AGENT,
    summary,
    findings,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(REPORT_JSON_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(REPORT_MD_PATH, buildMarkdownReport(report), 'utf8');

  console.log(
    `Discovery check complete: ${summary.total} sources (${summary.reachable} reachable, ${summary.skippedRobots} skipped by robots.txt, ${summary.errorsOrBlocked} unreachable/restricted).`
  );
}

main().catch((err) => {
  console.error('Fatal discovery script error:', err);
  process.exit(1);
});
