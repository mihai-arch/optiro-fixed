import type { StrategyAnalysis } from '../server/strategy-agent.js';

export interface EmailData {
  url: string;
  email: string;
  strategy: StrategyAnalysis;
  scanDate: string;

  // ✅ Date reale din pipeline (transmise din save-email.ts)
  seoScore?: number;                // 0-100 (strategy.seo_health_score)
  backlinksRelevant?: number;       // nr backlinks site (strategy.backlinks_site)
  competitorBacklinksRange?: string; // ex: "10–18"
  trendsHighlights?: string[];      // ex: ["📈 'parfum femei' – tendință: rising"]
}

function esc(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function scoreLabel(score: number) {
  if (score >= 75) return { label: 'Bun', className: 'success' };
  if (score >= 50) return { label: 'Mediu', className: 'warn' };
  return { label: 'Slab', className: 'danger' };
}

export function generateEmailTemplate(data: EmailData): {
  subject: string;
  htmlContent: string;
  textContent: string;
} {
  const { url, email, strategy, scanDate } = data;

  // ✅ Defensive defaults - toate câmpurile cu fallback
  const geoScore = strategy?.geo_score ?? 0;
  const brandRank = strategy?.brand_authority_rank ?? 'Necunoscut';
  const aiPerception =
    strategy?.strategic_analysis?.ai_perception ?? 'Date insuficiente';
  const criticalGap =
    strategy?.strategic_analysis?.critical_gap ?? 'Analiză în curs';
  const marketPosition = strategy?.strategic_analysis?.market_position ?? '';
  const actionPlan = strategy?.action_plan_top_3 ?? [];

  // ✅ Folosim datele reale transmise din pipeline
  const seoScore = data.seoScore ?? strategy?.seo_health_score ?? 0;
  const backlinksRelevant = data.backlinksRelevant ?? strategy?.backlinks_site ?? 0;
  const competitorRange = data.competitorBacklinksRange ??
    (strategy?.backlinks_competitor_avg
      ? `${Math.max(0, (strategy.backlinks_competitor_avg as number) - 4)}–${(strategy.backlinks_competitor_avg as number) + 4}`
      : '—');
  const trends = data.trendsHighlights ?? [];

  const geoMeta = scoreLabel(geoScore);
  const seoMeta = scoreLabel(seoScore);

  const isAuthorityLow =
    brandRank.includes('Invizibil') ||
    brandRank.includes('Sub-optimizat');

  const subject = 'Raportul tău SEO & AI este gata – OptiRO.ai';

  const htmlContent = `
<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${esc(subject)}</title>
  <style>
    body { margin:0; padding:0; background:#f6f7fb; font-family: Arial, Helvetica, sans-serif; color:#111827; }
    .wrap { max-width: 680px; margin: 0 auto; padding: 18px; }
    .header { background:#111827; color:#fff; border-radius:14px; padding:22px; }
    .header h1 { margin:0 0 6px; font-size:20px; }
    .header p { margin:0; opacity:0.9; font-size:14px; }
    .content { margin-top:14px; background:#fff; border-radius:14px; padding:22px; }
    .muted { color:#6b7280; font-size:13px; }
    .grid { display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-top:12px; }
    .card { border:1px solid #e5e7eb; border-radius:12px; padding:14px; background:#fff; }
    .kpi { font-size:24px; font-weight:700; margin: 6px 0; }
    .pill { display:inline-block; padding:4px 10px; border-radius:999px; font-size:12px; font-weight:700; }
    .success { background:#ecfdf5; color:#065f46; }
    .warn { background:#fffbeb; color:#92400e; }
    .danger { background:#fef2f2; color:#991b1b; }
    .section { margin-top:16px; }
    .section h3 { margin:0 0 8px; font-size:16px; }
    ul { margin: 8px 0 0 18px; padding: 0; }
    li { margin: 6px 0; }
    .divider { height:1px; background:#e5e7eb; margin: 18px 0; }
    .offer { background:#fef3c7; border:1px solid #f59e0b; border-radius:12px; padding:14px; }
    .offer strong { font-size:16px; }
    .note { background:#f9fafb; border:1px dashed #d1d5db; border-radius:12px; padding:14px; }
    .footer { text-align:center; margin-top:14px; color:#6b7280; font-size:12px; }
    @media (max-width:640px){ .grid{ grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <h1>OptiRO.ai &ndash; Raport SEO &amp; GEO pentru ${esc(url)}</h1>
      <p>Data scanării: ${esc(scanDate)}</p>
    </div>

    <div class="content">
      <p>Salut,</p>
      <p>
        Am finalizat analiza <strong>SEO &amp; GEO</strong> pentru site-ul tău folosind OptiRO.ai.
        Raportul combină date reale din:
      </p>
      <ul>
        <li>crawler-ul site-ului tău</li>
        <li>analize AI (cum este înțeles de modele lingvistice)</li>
        <li>tendințe de căutare din Google Trends</li>
      </ul>
      <p class="muted">Mai jos ai un rezumat clar (fără "sfaturi generale").</p>

      <!-- KPI Grid -->
      <div class="grid">
        <div class="card">
          <div class="pill ${seoMeta.className}">SEO Health: ${seoMeta.label}</div>
          <div class="kpi">${seoScore}/100</div>
          <div class="muted">Semnale structurale + conținut care influențează Google.</div>
        </div>

        <div class="card">
          <div class="pill ${geoMeta.className}">GEO (AI visibility): ${geoMeta.label}</div>
          <div class="kpi">${geoScore}/100</div>
          <div class="muted">Cât de bine este "înțeles" de AI-uri (ChatGPT/Perplexity).</div>
        </div>

        <div class="card">
          <div class="pill ${isAuthorityLow ? 'danger' : 'success'}">Autoritate AI percepută</div>
          <div class="kpi">${esc(brandRank)}</div>
          <div class="muted">Cum e poziționat brandul în percepția AI.</div>
        </div>

        <div class="card">
          <div class="pill ${backlinksRelevant === 0 ? 'warn' : 'success'}">Backlink-uri relevante</div>
          <div class="kpi">${backlinksRelevant}</div>
          <div class="muted">Medie competitori: ${esc(competitorRange)}</div>
        </div>
      </div>

      <p class="muted" style="margin-top:10px;">
        Aceste valori influențează direct dacă site-ul tău este <strong>recomandat</strong> sau <strong>ignorat</strong>
        de motoarele de căutare și AI-urile moderne.
      </p>

      <div class="divider"></div>

      <div class="section">
        <h3>🔍 SEO (Search Engine Optimization)</h3>
        <p>
          Analiza SEO indică probleme structurale și de conținut care limitează indexarea și poziționarea în Google.
          OptiRO.ai a identificat semnale care cer optimizare (nu doar "cosmetică").
        </p>
      </div>

      <div class="section">
        <h3>🤖 GEO (Generative Engine Optimization)</h3>
        <p>
          Din perspectiva AI-urilor, site-ul tău este <strong>${esc(aiPerception)}</strong>.
          Obstacolul critic detectat: <strong>${esc(criticalGap)}</strong>.
          ${marketPosition ? `Poziție în piață: <strong>${esc(marketPosition)}</strong>.` : ''}
        </p>
        <p class="muted">
          AI-urile prioritizează claritatea domeniului, consistența informațională și validarea externă.
        </p>
      </div>

      <div class="section">
        <h3>🔗 Backlink-uri (semnale de încredere)</h3>
        <p>
          Backlink-urile funcționează ca semnale de autoritate pentru SEO și ca "validare" pentru AI.
          În acest moment, site-ul tău are <strong>${backlinksRelevant}</strong> backlink-uri relevante detectate,
          în timp ce competitorii sunt în jur de <strong>${esc(competitorRange)}</strong>.
        </p>
      </div>

      ${trends.length ? `
      <div class="section">
        <h3>📈 Tendințe (Google Trends)</h3>
        <ul>
          ${trends.map(t => `<li>${esc(t)}</li>`).join('')}
        </ul>
        <p class="muted">Aceste semnale sunt folosite pentru prioritizarea conținutului și a paginilor cu potențial.</p>
      </div>
      ` : ''}

      ${actionPlan.length ? `
      <div class="section">
        <h3>📌 Priorități detectate (Top 3)</h3>
        <div class="note">
          ${actionPlan.slice(0, 3).map((a, i) => `
            <div style="margin:10px 0;">
              <strong>${i + 1}. ${esc(a.task)}</strong><br/>
              <span class="muted">Impact: ${esc(a.impact)}</span>
            </div>
          `).join('')}
        </div>
      </div>
      ` : ''}

      <div class="divider"></div>

      <div class="section">
        <h3>🧠 Ce face OptiRO.ai diferit</h3>
        <p>
          Toate aceste aspecte <strong>nu trebuie rezolvate manual</strong>.
          OptiRO.ai este construit să:
        </p>
        <ul>
          <li>analizeze continuu site-ul tău (SEO + GEO + Trends)</li>
          <li>propună optimizări concrete, prioritizate</li>
          <li>aplice modificări controlat (cu aprobare)</li>
          <li>urmărească impactul în timp real</li>
        </ul>
      </div>

      <div class="section">
        <h3>🚀 Lansarea versiunii complete</h3>
        <p>
          OptiRO.ai va fi lansat în curând în versiunea completă.
          Atunci vei putea activa optimizări automate și rula un ciclu de
          <strong>optimizare garantată timp de 30 de zile</strong> (monitorizare + ajustări).
        </p>
      </div>

      <div class="offer section">
        <strong>🎁 Ofertă exclusivă pentru abonații newsletterului</strong>
        <p style="margin:10px 0 0;">
          <strong>Plan Start &ndash; 20 lei / prima lună</strong>
          <span class="muted">(preț standard: 100 lei)</span>
        </p>
        <ul>
          <li>optimizări SEO + GEO automate</li>
          <li>monitorizare continuă</li>
          <li>ajustări bazate pe date reale</li>
          <li>garanție de optimizare timp de 30 zile</li>
        </ul>
        <p class="muted" style="margin-top:8px;">
          Promoția va fi trimisă pe email în momentul lansării.
        </p>
      </div>

      <div class="section note">
        <h3 style="margin-top:0;">📩 Ce urmează</h3>
        <p style="margin:0;">
          Nu este necesară nicio acțiune acum.
          Vei primi un email separat la lansare cu accesul la oferta de 20 lei și pașii de activare.
        </p>
      </div>
    </div>

    <div class="footer">
      <p>OptiRO.ai &ndash; prima soluție SEO + GEO pentru eCommerce din România</p>
      <p>Dacă ai întrebări, răspunde direct la acest email.</p>
      <p>&copy; 2026 OptiRO.ai</p>
    </div>
  </div>
</body>
</html>
`.trim();

  const textContent = `
${subject}

Salut,

Am finalizat analiza SEO & GEO pentru site-ul tău folosind OptiRO.ai.

REZUMAT RAPID
- SEO Score general: ${seoScore}/100
- GEO Score (AI visibility): ${geoScore}/100
- Autoritate AI percepută: ${brandRank}
- Backlink-uri relevante detectate: ${backlinksRelevant}
- Medie competitori: ${competitorRange}

SEO
Analiza SEO indică probleme structurale și de conținut care limitează poziționarea în Google.

GEO
Percepție AI: ${aiPerception}
Obstacol critic: ${criticalGap}
${marketPosition ? `Poziție piață: ${marketPosition}` : ''}

BACKLINK-URI
Ai ${backlinksRelevant} backlink-uri relevante detectate; competitorii au ~${competitorRange}.

${trends.length ? `TENDINȚE (Google Trends)\n- ${trends.join('\n- ')}\n` : ''}

${actionPlan.length ? `PRIORITĂȚI DETECTATE (Top 3)\n${actionPlan.slice(0, 3).map((a, i) => `${i + 1}. ${a.task} (Impact: ${a.impact})`).join('\n')}\n` : ''}

CE FACE OptiRO.ai
OptiRO.ai analizează continuu, propune optimizări concrete, aplică modificări controlat,
și urmărește impactul în timp real.

LANSARE + OFERTĂ
Plan Start – 20 lei / prima lună (preț standard: 100 lei)
Promoția va fi trimisă pe email în momentul lansării.
Nu este necesară nicio acțiune acum.

© 2026 OptiRO.ai
`.trim();

  return { subject, htmlContent, textContent };
}
