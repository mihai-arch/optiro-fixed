# OptiRO.ai – Data Flow Bug Report & Fix Summary

## Problemele identificate și fix-urile aplicate

---

### BUG #1 – LLM-ul nu calcula `seo_health_score` și backlinks
**Fișier:** `src/server/strategy-agent.ts`  
**Problemă:** Prompt-ul trimis la Groq cerea doar `geo_score`, `brand_authority_rank`, și `action_plan_top_3`. Câmpurile `seo_health_score`, `backlinks_site`, `backlinks_competitor_avg`, `ai_verdict`, `ai_quote` **nu apăreau în structura JSON cerută**, deci LLM-ul nu le returna niciodată.  
**Fix:** Am extins structura JSON cerută în prompt să includă toate câmpurile necesare, cu instrucțiuni clare de calcul pentru fiecare.

---

### BUG #2 – Cache citea coloana greșită din Supabase
**Fișier:** `api/scan.ts`  
**Problemă:** Când răspundea din cache (24h), codul folosea `cachedAnalysis.brand_authority` (câmp inexistent). Coloana corectă în schema Supabase este `brand_authority_rank`. Deci toate răspunsurile din cache returnau `undefined` pentru autoritate.  
**Fix:** Corectat la `cachedAnalysis.brand_authority_rank` + adăugate toate câmpurile noi în obiectul returnat din cache.

---

### BUG #3 – Frontend afișa date greșite în Card-urile "Backlinks" și "Autoritate AI"
**Fișier:** `src/components/landing/HeroSection.tsx`  
**Problemă:**  
- **Card Backlinks:** Folosea `external_insights.ai_consensus.calculated_average` ca număr de backlinks ale site-ului și `external_insights.ai_consensus.openai_gpt4.score` (scor AI, 0-100) ca media competitorilor. Complet greșit – ambele sunt scoruri AI, nu numere de backlinks.  
- **Card Autoritate AI:** Era hardcodat cu textul "Scăzută" și "❌ Nu este perceput ca sursă de referință" indiferent de date.  
**Fix:**  
- Card Backlinks → folosește acum `strategy.backlinks_site` și `strategy.backlinks_competitor_avg`  
- Card Autoritate AI → afișează valoarea reală din `strategy.brand_authority_rank` cu culori dinamice (verde/galben/roșu)

---

### BUG #4 – `UPDATE` în Supabase eșua silențios
**Fișier:** `api/save-email.ts`  
**Problemă:** Codul folosea `.update().eq('url', ...).order('created_at', ...).limit(1)`. **Supabase nu suportă `.order()` și `.limit()` pe operațiuni `.update()`** – ele sunt ignorate, iar update-ul se executa pe TOATE înregistrările cu acel URL sau eșua. Datele din email nu erau salvate în Supabase.  
**Fix:** Acum face mai întâi un `SELECT` pentru a găsi `id`-ul cel mai recent, apoi face `UPDATE .eq('id', ...)`. Dacă nu găsește înregistrare existentă, face `INSERT`.

---

### BUG #5 – `send-report.ts` nu trimitea email la utilizatorul corect
**Fișier:** `api/send-report.ts`  
**Problemă:** API-ul primea `email` în body, dar apela `emailService.generateSEORReport()` fără să paseze emailul. Emailul era trimis mereu la adresa hardcodată `enciumihai123@gmail.com` din `WaitlistEmailService`.  
**Fix:** Înlocuit cu `emailService.generateAndSendReport(siteContext, email)` care pasează corect emailul utilizatorului.

---

### BUG #6 – Email template nu primea datele reale
**Fișier:** `api/save-email.ts` + `src/utils/email-template.ts`  
**Problemă:** `save-email.ts` apela `generateEmailTemplate({ url, email, strategy, scanDate })` **fără** `seoScore`, `backlinksRelevant`, `competitorBacklinksRange`, sau `trendsHighlights`. Email template-ul vechi nici nu accepta aceste câmpuri. Rezultat: email-ul afișa `0/100` pentru SEO Score și `0` pentru backlinks.  
**Fix:**  
- `save-email.ts` acum calculează și transmite toate câmpurile reale  
- `email-template.ts` înlocuit cu versiunea completă care acceptă toate câmpurile și le folosește cu fallback la datele din `strategy`

---

### BUG #7 – Câmpuri noi din LLM nu erau salvate în Supabase
**Fișier:** `api/scan.ts`  
**Problemă:** `backlinks_site` și `backlinks_competitor_avg` returnat de LLM nu era salvat nicăieri în baza de date.  
**Fix:** Salvate în coloana JSONB `external_insights` (câmpuri `backlinks_site` și `backlinks_competitor_avg`), de unde pot fi citite ulterior.

---

## Diagrama fluxului corect de date

```
User → [HeroSection] → POST /api/scan
         ↓
    scanWebsite() → siteContext
         ↓
    ExternalInsightAgent.getInsights() → externalInsights (trends, AI benchmark)
         ↓
    analyzeSiteStrategy(siteContext, externalInsights) → strategy {
      geo_score, seo_health_score, brand_authority_rank,
      backlinks_site, backlinks_competitor_avg,
      strategic_analysis { ai_perception, critical_gap, market_position },
      action_plan_top_3, ai_verdict, ai_quote
    }
         ↓
    INSERT into site_analyses (toate câmpurile) ← FIX #7
         ↓
    Return { siteContext, strategy } → Frontend
         ↓
    [HeroSection] afișează 5 carduri cu date reale ← FIX #3
         ↓
    User introduce email → POST /api/save-email
         ↓
    generateEmailTemplate({ ...strategy, seoScore, backlinksRelevant, ... }) ← FIX #6
         ↓
    Resend.send(email) → Inbox utilizator
         ↓
    SELECT id WHERE url=... → UPDATE by id ← FIX #4
```

---

## Câmpuri noi în StrategyAnalysis (returnate de LLM)

| Câmp | Tip | Descriere |
|------|-----|-----------|
| `seo_health_score` | `number` | Scor SEO tehnic 0-100 |
| `backlinks_site` | `number` | Estimare backlinks site analizat |
| `backlinks_competitor_avg` | `number` | Media backlinks competitori din nișă |
| `ai_verdict` | `string` | Verdict scurt al AI-ului |
| `ai_quote` | `string` | Citat în stilul unui model AI |
| `strategic_analysis.market_position` | `string` | Poziția în piață (câmp nou) |

---

## Ce NU s-a schimbat
- Schema Supabase rămâne identică (nu ai nevoie de migrare)
- Logica de crawling (`scanner.ts`) – nemodificată
- Logica de fallback pentru 403 – nemodificată
- Sistemul de cache 24h – nemodificat (doar fixat bug-ul de câmp)
- Stilizarea UI – nemodificată (doar logica datelor din carduri)
