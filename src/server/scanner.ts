import { load } from "cheerio";

// Backend-only HTML fetching direct (fără proxy)
async function fetchHtmlBackend(url: string, timeoutMs: number = 10000): Promise<{ html: string; finalUrl: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ro-RO,ro;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    const finalUrl = response.url || url;

    return { html, finalUrl };
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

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

export type ScanResult = {
  siteContext: SiteContext;
};

export type ScanOptions = {
  timeoutMs?: number;
};

export type ScanErrorCode = "INVALID_URL" | "HTTP" | "UNKNOWN";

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
    new URL(requestedUrl);
  } catch (e) {
    throw new ScannerError("INVALID_URL", "URL invalid. Exemplu: https://exemplu.ro", e);
  }

  const timeoutMs = options.timeoutMs ?? 10000;

  console.log(`🔍 [scanner] Backend scan pentru: ${requestedUrl}`);

  // Backend-only: fetch direct fără proxy
  const { html, finalUrl } = await fetchHtmlBackend(requestedUrl, timeoutMs);

  console.log(`✅ [scanner] HTML primit: ${html.length} chars`);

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

  // Backend-only: robots.txt check fără proxy
  let robotsStatus: number | null = null;
  let robotsExists = false;
  try {
    const u = new URL(requestedUrl);
    const robotsUrl = `${u.origin}/robots.txt`;
    await fetchHtmlBackend(robotsUrl, 5000);
    robotsStatus = 200; // Dacă am primit HTML, considerăm că există
    robotsExists = true;
  } catch (err) {
    console.log("[scanner] robots.txt check failed", err);
    robotsStatus = null;
    robotsExists = false;
  }

  const siteContext: SiteContext = {
    url: {
      inputUrl: raw,
      requestedUrl,
      finalUrl,
      usedProxy: false, // Backend nu folosește proxy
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
      robotsTxt: { url: `${new URL(requestedUrl).origin}/robots.txt`, exists: robotsExists, status: robotsStatus },
      hasCanonical: Boolean(canonical),
      jsonLd: { present: jsonLdPresent, count: jsonLdCount },
    },
  };

  console.log(`✅ [scanner] Scanare completă pentru: ${finalUrl}`);

  return { siteContext };
}
