import { PageLayout } from "@/components/layout/PageLayout";

const Cookies = () => {
  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-bold text-foreground mb-8">Politica de Cookie-uri</h1>
        <p className="text-muted-foreground mb-8">Ultima actualizare: Ianuarie 2024</p>

        <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">1. Ce sunt Cookie-urile?</h2>
            <p className="text-muted-foreground leading-relaxed">
              Cookie-urile sunt fișiere text mici stocate pe dispozitivul dumneavoastră atunci când vizitați un site web. Acestea ajută site-ul să funcționeze corect, să fie mai sigur, să ofere o experiență mai bună și să înțeleagă cum este utilizat.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">2. Tipuri de Cookie-uri Utilizate</h2>
            
            <div className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg">
                <h3 className="font-semibold text-foreground mb-2">Cookie-uri Esențiale</h3>
                <p className="text-muted-foreground text-sm">
                  Necesare pentru funcționarea de bază a site-ului. Fără acestea, site-ul nu poate funcționa corect.
                </p>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <h3 className="font-semibold text-foreground mb-2">Cookie-uri de Performanță</h3>
                <p className="text-muted-foreground text-sm">
                  Colectează informații anonime despre modul în care vizitatorii utilizează site-ul, ajutându-ne să îl îmbunătățim.
                </p>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <h3 className="font-semibold text-foreground mb-2">Cookie-uri Funcționale</h3>
                <p className="text-muted-foreground text-sm">
                  Permit site-ului să rețină alegerile dumneavoastră (cum ar fi limba sau regiunea) pentru o experiență personalizată.
                </p>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <h3 className="font-semibold text-foreground mb-2">Cookie-uri de Marketing</h3>
                <p className="text-muted-foreground text-sm">
                  Utilizate pentru a urmări vizitatorii pe site-uri și a afișa reclame relevante. Le utilizăm doar cu consimțământul dumneavoastră.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">3. Cookie-uri Terțe</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Utilizăm servicii terțe care pot seta propriile cookie-uri:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li><strong>Google Analytics:</strong> pentru analiza traficului</li>
              <li><strong>Hotjar:</strong> pentru înțelegerea comportamentului utilizatorilor</li>
              <li><strong>Intercom:</strong> pentru chat și suport</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">4. Durata de Stocare</h2>
            <p className="text-muted-foreground leading-relaxed">
              Cookie-urile pot fi "de sesiune" (se șterg când închideți browserul) sau "persistente" (rămân pe dispozitiv pentru o perioadă determinată sau până când le ștergeți manual).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">5. Gestionarea Cookie-urilor</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Puteți controla și gestiona cookie-urile în mai multe moduri:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li>Prin setările browserului dumneavoastră</li>
              <li>Utilizând banner-ul nostru de consimțământ pentru cookie-uri</li>
              <li>Prin instrumente de dezactivare oferite de serviciile terțe</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-4">
              Rețineți că dezactivarea anumitor cookie-uri poate afecta funcționalitatea site-ului.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">6. Setări Browser</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Puteți configura browserul să blocheze sau să vă avertizeze despre cookie-uri:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li><strong>Chrome:</strong> Setări → Confidențialitate și securitate → Cookie-uri</li>
              <li><strong>Firefox:</strong> Opțiuni → Confidențialitate și securitate</li>
              <li><strong>Safari:</strong> Preferințe → Confidențialitate</li>
              <li><strong>Edge:</strong> Setări → Cookie-uri și permisiuni site</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">7. Actualizări ale Politicii</h2>
            <p className="text-muted-foreground leading-relaxed">
              Această politică poate fi actualizată periodic. Vă recomandăm să o consultați regulat pentru a fi la curent cu modul în care utilizăm cookie-urile.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">8. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">
              Pentru întrebări despre cookie-uri, contactați-ne la: <a href="mailto:contact@optiro.ai" className="text-primary hover:underline">contact@optiro.ai</a>
            </p>
          </section>
        </div>
      </div>
    </PageLayout>
  );
};

export default Cookies;
