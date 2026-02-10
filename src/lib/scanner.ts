import axios from "axios";
import { load } from "cheerio";

export type HeadingOutline = {
  h1: Array<{
    text: string;
    h2: Array<{
      text: string;
      h3: Array<{ text: string }>;
    }>;
  }>;
};

export type SiteContext = {
  url: {
    inputUrl: string;
    requestedUrl: string;
    /** URL folosit la request (proxy + target) */
    finalUrl: string;
    usedProxy: boolean;
    fetchedAtISO: string;
  };
  meta: {
    title: string | null;
    description: string | null;
    keywords: string | null;
    canonical: string | null;
  };
  content: {
    headings: {
      outline: HeadingOutline;
      flat: { h1: string[]; h2: string[]; h3: string[] };
    };
    /** Primele 2000 caractere din body, fără script/style */
    bodyExcerpt2000: string;
  };
  accessibility: {
    images: {
      total: number;
      withAlt: number;
      missingAlt: number;
    };
    altTexts: string[];
  };
  technical: {
    robotsTxt: { url: string; exists: boolean; status: number | null };
    hasCanonical: boolean;
    jsonLd: { present: boolean; count: number };
  };
};

export type PageSummary = {
  url: string;
  title: string | null;
  description: string | null;
  wordCount: number;
  hasH1: boolean;
  hasMetaDescription: boolean;
  hasCanonical: boolean;
  hasJsonLd: boolean;
  imageAltMissing: number;
  seoScore: number; // 0-100
  issues: string[];
};

export type SiteScanResult = {
  siteContext: SiteContext;
  pages: PageSummary[];
  totalPages: number;
  scannedPages: number;
  estimatedSavings: number;
  totalIssues: number;
};

export type ScanResult = {
  siteContext: SiteContext;
};

export type ScanOptions = {
  /**
   * Proxy CORS (ex: "https://cors-anywhere.herokuapp.com/").
   * Dacă nu este setat, se încearcă direct, apoi fallback la:
   * - VITE_CORS_PROXY (dacă există)
   * - https://cors-anywhere.herokuapp.com/
   */
  proxyBase?: string;
  timeoutMs?: number;
  /**
   * Numărul maxim de pagini de scanat (default: 20)
   */
  maxPages?: number;
  /**
   * Dacă true, scanează sitemap-ul pentru a găsi mai multe pagini
   */
  scanSitemap?: boolean;
};

export type ScanErrorCode = "INVALID_URL" | "HTTP" | "CORS_OR_NETWORK" | "UNKNOWN";

export class ScannerError extends Error {
  code: ScanErrorCode;
  cause?: unknown;

  constructor(code: ScanErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = "ScannerError";
    this.code = code;
    this.cause = cause;
  }
}

function firstNonEmpty(...values: Array<string | undefined | null>) {
  for (const v of values) {
    const trimmed = (v ?? "").trim();
    if (trimmed) return trimmed;
  }
  return null;
}

function ensureProtocol(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeProxyBase(proxyBase: string) {
  const base = proxyBase.trim();
  if (!base) return "";
  return base.endsWith("/") ? base : `${base}/`;
}

function sanitizeTargetUrlForProxy(targetUrl: string) {
  // Curățare defensivă: scoate whitespace/control chars, elimină fragmentul (#...),
  // și normalizează encoding-ul prin URL().
  const trimmed = targetUrl.trim().replace(/[\u0000-\u001F\u007F\s]+/g, "");
  try {
    const u = new URL(trimmed);
    u.hash = ""; // fragmentul nu ajută la fetch și poate strica concatenarea prin proxy
    return u.toString();
  } catch {
    // fallback: encodeURI pentru cazuri non-standard
    return encodeURI(trimmed.replace(/#.*$/, ""));
  }
}

function buildBrowserLikeHeaders() {
  // IMPORTANT: în browser NU putem seta header-ul "User-Agent" (este forbidden/unsafe).
  // Ca alternativă, setăm headere permise și expediem UA ca header custom pe care un proxy
  // controlat de noi l-ar putea forwarda mai departe.
  const chromeWinUA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

  return {
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "ro-RO,ro;q=0.9,en-US;q=0.8,en;q=0.7",
    // În browser va fi ignorat, dar e util dacă rulezi logica server-side sau printr-un proxy propriu.
    "User-Agent": chromeWinUA,
    // custom (poate fi folosit de un proxy propriu)
    "X-Forwarded-User-Agent": chromeWinUA,
    "X-Optiro-User-Agent": chromeWinUA,
  } as const;
}

async function fetchHtml(url: string, timeoutMs: number, proxyBase?: string) {
  const isProxy = Boolean(proxyBase && proxyBase.trim());
  const base = isProxy ? normalizeProxyBase(proxyBase!) : "";
  // IMPORTANT: pentru a evita CORS în browser, când există proxy folosim concatenare directă:
  // `${import.meta.env.VITE_CORS_PROXY}${targetUrl}`
  const requestUrl = isProxy ? `${base}${url}` : url;

  let res;
  try {
    res = await axios.get<string>(requestUrl, {
      responseType: "text",
      timeout: timeoutMs,
      headers: {
        ...(isProxy
          ? {
              // cerut de unele instanțe cors-anywhere
              "X-Requested-With": "XMLHttpRequest",
            }
          : null),
        ...buildBrowserLikeHeaders(),
      },
      validateStatus: () => true,
    });
  } catch (err) {
    // Pentru erori de rețea / CORS, browser-ul expune de obicei "Network Error"
    console.log("[scanner] Network/CORS error (no HTTP status)", requestUrl, err);
    throw err;
  }

  if (res.status < 200 || res.status >= 300) {
    // Cerință: log explicit status code (403/404/500 etc.)
    console.log("[scanner] HTTP error", res.status, requestUrl);
    throw new ScannerError(
      "HTTP",
      `Request-ul a eșuat (HTTP ${res.status}).`,
      res,
    );
  }

  const html = typeof res.data === "string" ? res.data : "";
  if (!html) {
    throw new ScannerError("UNKNOWN", "Nu am primit HTML valid.", res);
  }

  // În browser, axios poate expune responseURL în request (depinde de adaptor)
  const finalUrl = (res as any)?.request?.responseURL as string | undefined;

  return { html, finalUrl, usedProxy: isProxy };
}

async function fetchStatus(url: string, timeoutMs: number, proxyBase: string) {
  const requestUrl = `${normalizeProxyBase(proxyBase)}${url}`;
  const res = await axios.get<string>(requestUrl, {
    responseType: "text",
    timeout: timeoutMs,
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      ...buildBrowserLikeHeaders(),
    },
    validateStatus: () => true,
  });

  if (res.status < 200 || res.status >= 300) {
    console.log("[scanner] HTTP error", res.status, requestUrl);
  }

  return { status: res.status };
}

function normalizeText(input: string) {
  return input.replace(/\s+/g, " ").trim();
}

function buildHeadingsOutline($: ReturnType<typeof load>) {
  const outline: HeadingOutline = { h1: [] };
  const flat = { h1: [] as string[], h2: [] as string[], h3: [] as string[] };

  let currentH1: HeadingOutline["h1"][number] | null = null;
  let currentH2: HeadingOutline["h1"][number]["h2"][number] | null = null;

  $("h1,h2,h3").each((_, el) => {
    const tag = el.tagName?.toLowerCase?.() ?? "";
    const text = normalizeText($(el).text());
    if (!text) return;

    if (tag === "h1") {
      flat.h1.push(text);
      currentH1 = { text, h2: [] };
      outline.h1.push(currentH1);
      currentH2 = null;
      return;
    }

    if (tag === "h2") {
      flat.h2.push(text);
      if (!currentH1) {
        // dacă nu există H1, creăm un pseudo-grup
        currentH1 = { text: "(fără H1)", h2: [] };
        outline.h1.push(currentH1);
      }
      currentH2 = { text, h3: [] };
      currentH1.h2.push(currentH2);
      return;
    }

    if (tag === "h3") {
      flat.h3.push(text);
      if (!currentH1) {
        currentH1 = { text: "(fără H1)", h2: [] };
        outline.h1.push(currentH1);
      }
      if (!currentH2) {
        currentH2 = { text: "(fără H2)", h3: [] };
        currentH1.h2.push(currentH2);
      }
      currentH2.h3.push({ text });
    }
  });

  return { outline, flat };
}

export async function scanWebsite(inputUrl: string, options: ScanOptions = {}): Promise<ScanResult> {
  const raw = inputUrl.trim();
  if (!raw) {
    throw new ScannerError("INVALID_URL", "Introdu un URL valid (ex: https://exemplu.ro).");
  }

  const requestedUrl = ensureProtocol(raw);
  try {
    // Validare de bază URL
    // (nu vrem să stricăm input-uri precum domeniu fără protocol, deja l-am adăugat mai sus)
    // eslint-disable-next-line no-new
    new URL(requestedUrl);
  } catch (e) {
    throw new ScannerError("INVALID_URL", "URL invalid. Exemplu: https://exemplu.ro", e);
  }

  const timeoutMs = options.timeoutMs ?? 10000;
  const envProxy = (import.meta as any)?.env?.VITE_CORS_PROXY as string | undefined;
  const proxyBase = options.proxyBase ?? envProxy;

  let html: string;
  let usedProxy = false;

  // În browser, cel mai stabil este să folosim proxy dacă e configurat.
  if (!proxyBase?.trim()) {
    throw new ScannerError(
      "CORS_OR_NETWORK",
      "VITE_CORS_PROXY nu este setat. În browser, scanarea altor domenii va eșua din cauza CORS. Setează VITE_CORS_PROXY în `.env` și repornește dev serverul.",
    );
  }

  // Construiește URL-ul final exact cum ai cerut:
  // const finalUrl = `${import.meta.env.VITE_CORS_PROXY}${targetUrl}`;
  const targetUrl = requestedUrl;
  const forcedFinalUrl = `${(import.meta as any).env.VITE_CORS_PROXY}${targetUrl}`;
  let effectiveFinalUrl = forcedFinalUrl;

  try {
    try {
      const proxied = await fetchHtml(targetUrl, timeoutMs, (import.meta as any).env.VITE_CORS_PROXY);
      html = proxied.html;
      // preferăm forma cerută (proxy + target), dar păstrăm și responseURL dacă există
      effectiveFinalUrl = forcedFinalUrl ?? proxied.finalUrl ?? forcedFinalUrl;
      usedProxy = true;
    } catch (firstErr) {
      // Dacă proxy-ul (Heroku / cors-anywhere) dă eroare, încercăm o dată cu URL curățat.
      const cleaned = sanitizeTargetUrlForProxy(targetUrl);
      if (cleaned !== targetUrl) {
        console.log("[scanner] Retrying with cleaned URL", { targetUrl, cleaned });
        const proxied2 = await fetchHtml(cleaned, timeoutMs, (import.meta as any).env.VITE_CORS_PROXY);
        html = proxied2.html;
        effectiveFinalUrl = `${(import.meta as any).env.VITE_CORS_PROXY}${cleaned}`;
        usedProxy = true;
      } else {
        throw firstErr;
      }
    }
  } catch (proxyErr) {
    throw new ScannerError(
      "CORS_OR_NETWORK",
      "Request-ul prin proxy a eșuat. Dacă folosești `cors-anywhere`, e posibil să necesite activare/instanță proprie sau să fie blocat de target.",
      proxyErr,
    );
  }

  const $ = load(html);

  const title = firstNonEmpty(
    $("title").first().text(),
    $('meta[property="og:title"]').attr("content"),
    $('meta[name="twitter:title"]').attr("content"),
  );

  const metaDescription = firstNonEmpty(
    $('meta[name="description"]').attr("content"),
    $('meta[property="og:description"]').attr("content"),
    $('meta[name="twitter:description"]').attr("content"),
  );

  const metaKeywords = firstNonEmpty($('meta[name="keywords"]').attr("content"));
  const canonical = firstNonEmpty($('link[rel="canonical"]').attr("href"));

  const { outline, flat } = buildHeadingsOutline($);

  const bodyClone = $("body").clone();
  bodyClone.find("script,style,noscript").remove();
  const bodyText = normalizeText(bodyClone.text());
  const bodyExcerpt2000 = bodyText.slice(0, 2000);

  const imgs = $("img");
  const altTexts: string[] = [];
  let withAlt = 0;
  let missingAlt = 0;
  imgs.each((_, el) => {
    const alt = ($(el).attr("alt") ?? "").trim();
    if (alt) {
      withAlt += 1;
      altTexts.push(alt);
    } else {
      missingAlt += 1;
    }
  });

  const jsonLdCount = $('script[type="application/ld+json"]').length;
  const jsonLdPresent = jsonLdCount > 0;

  let robotsStatus: number | null = null;
  let robotsExists = false;
  let robotsUrl = "";
  try {
    const u = new URL(requestedUrl);
    robotsUrl = `${u.origin}/robots.txt`;
    const robotsRes = await fetchStatus(robotsUrl, timeoutMs, (import.meta as any).env.VITE_CORS_PROXY);
    robotsStatus = robotsRes.status;
    robotsExists = robotsRes.status >= 200 && robotsRes.status < 300;
  } catch (err) {
    console.log("[scanner] robots.txt check failed", err);
  }

  const siteContext: SiteContext = {
    url: {
      inputUrl: raw,
      requestedUrl,
      finalUrl: effectiveFinalUrl,
      usedProxy,
      fetchedAtISO: new Date().toISOString(),
    },
    meta: {
      title,
      description: metaDescription,
      keywords: metaKeywords,
      canonical,
    },
    content: {
      headings: {
        outline,
        flat,
      },
      bodyExcerpt2000,
    },
    accessibility: {
      images: {
        total: imgs.length,
        withAlt,
        missingAlt,
      },
      altTexts,
    },
    technical: {
      robotsTxt: { url: robotsUrl, exists: robotsExists, status: robotsStatus },
      hasCanonical: Boolean((canonical ?? "").trim()),
      jsonLd: { present: jsonLdPresent, count: jsonLdCount },
    },
  };

  return { siteContext };
}

/**
 * Extrage URL-uri din sitemap.xml
 */
async function extractUrlsFromSitemap(baseUrl: string, timeoutMs: number, proxyBase?: string): Promise<string[]> {
  const urls: string[] = [];
  
  try {
    // Încearcă sitemap.xml standard
    const sitemapUrl = `${baseUrl}/sitemap.xml`;
    const sitemapResponse = await fetchHtml(sitemapUrl, timeoutMs, proxyBase);
    const $ = load(sitemapResponse.html);
    
    $('url > loc').each((_, element) => {
      const url = $(element).text().trim();
      if (url && url.startsWith(baseUrl)) {
        urls.push(url);
      }
    });
    
    // Dacă nu găsește în sitemap.xml, încearcă sitemap_index.xml
    if (urls.length === 0) {
      try {
        const indexUrl = `${baseUrl}/sitemap_index.xml`;
        const indexResponse = await fetchHtml(indexUrl, timeoutMs, proxyBase);
        const $index = load(indexResponse.html);
        
        $index('sitemap > loc').each((_, element) => {
          const sitemapUrl = $(element).text().trim();
          urls.push(sitemapUrl);
        });
      } catch (err) {
        console.log('[scanner] sitemap_index.xml not found', err);
      }
    }
  } catch (err) {
    console.log('[scanner] sitemap extraction failed', err);
  }
  
  return urls;
}

/**
 * Calculează SEO score pentru o pagină
 */
function calculateSEOScore(page: PageSummary): number {
  let score = 100;
  
  // Penalizări pentru probleme SEO
  if (!page.title) score -= 20;
  if (!page.hasH1) score -= 15;
  if (!page.hasMetaDescription) score -= 15;
  if (!page.hasCanonical) score -= 10;
  if (!page.hasJsonLd) score -= 10;
  if (page.imageAltMissing > 0) score -= Math.min(page.imageAltMissing * 2, 20);
  if (page.wordCount < 300) score -= 10;
  
  return Math.max(0, score);
}

/**
 * Scanează o singură pagină și returnează un sumar
 */
async function scanPageSummary(url: string, timeoutMs: number, proxyBase?: string): Promise<PageSummary> {
  try {
    const response = await fetchHtml(url, timeoutMs, proxyBase);
    const $ = load(response.html);
    
    const title = $('title').text().trim() || null;
    const description = $('meta[name="description"]').attr('content')?.trim() || null;
    const canonical = $('link[rel="canonical"]').attr('href')?.trim() || null;
    const hasJsonLd = $('script[type="application/ld+json"]').length > 0;
    const hasH1 = $('h1').length > 0;
    
    // Numără cuvinte din body
    const bodyText = $('body').text();
    const wordCount = bodyText.split(/\s+/).filter(word => word.length > 0).length;
    
    // Verifică imagini fără alt
    const images = $('img');
    let imageAltMissing = 0;
    images.each((_, el) => {
      if (!$(el).attr('alt')?.trim()) {
        imageAltMissing++;
      }
    });
    
    const issues: string[] = [];
    if (!title) issues.push('Lipsă title');
    if (!hasH1) issues.push('Lipsă H1');
    if (!description) issues.push('Lipsă meta description');
    if (!canonical) issues.push('Lipsă canonical');
    if (!hasJsonLd) issues.push('Lipsă JSON-LD');
    if (imageAltMissing > 0) issues.push(`${imageAltMissing} imagini fără alt text`);
    if (wordCount < 300) issues.push('Conținut prea scurt');
    
    const pageSummary: PageSummary = {
      url,
      title,
      description,
      wordCount,
      hasH1,
      hasMetaDescription: !!description,
      hasCanonical: !!canonical,
      hasJsonLd,
      imageAltMissing,
      seoScore: 0, // Will be calculated below
      issues
    };
    
    pageSummary.seoScore = calculateSEOScore(pageSummary);
    
    return pageSummary;
  } catch (error) {
    console.error(`[scanner] Failed to scan page ${url}:`, error);
    
    // Return page summary with errors
    return {
      url,
      title: null,
      description: null,
      wordCount: 0,
      hasH1: false,
      hasMetaDescription: false,
      hasCanonical: false,
      hasJsonLd: false,
      imageAltMissing: 0,
      seoScore: 0,
      issues: ['Eroare la scanare']
    };
  }
}

/**
 * Scanează strategic site-ul complet cu sitemap
 */
export async function scanSiteStrategic(raw: string, options: ScanOptions = {}): Promise<SiteScanResult> {
  const {
    proxyBase,
    timeoutMs = 15000,
    maxPages = 20,
    scanSitemap = true
  } = options;
  
  // Mai întâi scanează pagina principală pentru context
  const singlePageResult = await scanWebsite(raw, { proxyBase, timeoutMs });
  const baseUrl = new URL(singlePageResult.siteContext.url.finalUrl).origin;
  
  const pages: PageSummary[] = [];
  let totalPages = 1;
  let totalIssues = 0;
  
  // Adaugă pagina principală
  const mainPageSummary = await scanPageSummary(singlePageResult.siteContext.url.finalUrl, timeoutMs, proxyBase);
  pages.push(mainPageSummary);
  totalIssues += mainPageSummary.issues.length;
  
  // Încearcă să extragă URL-uri din sitemap
  let urlsToScan: string[] = [];
  
  if (scanSitemap) {
    try {
      urlsToScan = await extractUrlsFromSitemap(baseUrl, timeoutMs, proxyBase);
      console.log(`[scanner] Found ${urlsToScan.length} URLs in sitemap`);
    } catch (error) {
      console.log('[scanner] Sitemap scan failed, using fallback');
    }
  }
  
  // Dacă nu găsește sitemap, folosește crawling basic
  if (urlsToScan.length === 0) {
    try {
      const response = await fetchHtml(baseUrl, timeoutMs, proxyBase);
      const $ = load(response.html);
      
      $('a[href]').each((_, element) => {
        const href = $(element).attr('href');
        if (href) {
          try {
            const fullUrl = new URL(href, baseUrl).toString();
            // Doar pagini interne, nu fișiere
            if (fullUrl.startsWith(baseUrl) && 
                !fullUrl.includes('#') && 
                !fullUrl.match(/\.(pdf|jpg|jpeg|png|gif|zip)$/i)) {
              urlsToScan.push(fullUrl);
            }
          } catch {
            // Skip invalid URLs
          }
        }
      });
    } catch (error) {
      console.log('[scanner] Fallback crawling failed');
    }
  }
  
  // Elimină duplicate și URL-ul principal
  urlsToScan = [...new Set(urlsToScan)]
    .filter(url => url !== singlePageResult.siteContext.url.finalUrl)
    .slice(0, maxPages - 1); // -1 because we already have main page
  
  totalPages = Math.min(urlsToScan.length + 1, maxPages);
  
  // Scanează paginile concurent (max 3 simultan pentru a nu copleși serverul)
  const batchSize = 3;
  for (let i = 0; i < urlsToScan.length; i += batchSize) {
    const batch = urlsToScan.slice(i, i + batchSize);
    const batchPromises = batch.map(url => scanPageSummary(url, timeoutMs, proxyBase));
    
    try {
      const batchResults = await Promise.allSettled(batchPromises);
      batchResults.forEach((result) => {
        if (result.status === 'fulfilled') {
          pages.push(result.value);
          totalIssues += result.value.issues.length;
        }
      });
    } catch (error) {
      console.error('[scanner] Batch scan failed:', error);
    }
    
    // Small delay between batches
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  // Calculează economii estimate (50€ per oră * 2 ore per pagină cu probleme)
  const pagesWithIssues = pages.filter(p => p.issues.length > 0).length;
  const estimatedSavings = pagesWithIssues * 100; // 100€ per page with issues
  
  return {
    siteContext: singlePageResult.siteContext,
    pages,
    totalPages,
    scannedPages: pages.length,
    estimatedSavings,
    totalIssues
  };
}

