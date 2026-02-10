import { PageLayout } from "@/components/layout/PageLayout";

const Terms = () => {
  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-bold text-foreground mb-8">Termeni și Condiții</h1>
        <p className="text-muted-foreground mb-8">Ultima actualizare: Ianuarie 2024</p>

        <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">1. Introducere</h2>
            <p className="text-muted-foreground leading-relaxed">
              Bine ați venit la OptiRO.ai! Acești Termeni și Condiții guvernează utilizarea platformei noastre de optimizare SEO și GEO. Prin accesarea sau utilizarea serviciilor noastre, sunteți de acord cu acești termeni.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">2. Definiții</h2>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li><strong>"Platforma"</strong> se referă la OptiRO.ai și toate serviciile asociate.</li>
              <li><strong>"Utilizator"</strong> se referă la orice persoană care accesează sau utilizează Platforma.</li>
              <li><strong>"Servicii"</strong> include analiza SEO, optimizarea GEO și rapoartele generate.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">3. Utilizarea Serviciilor</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Serviciile noastre sunt destinate utilizării legale și etice. Utilizatorii se angajează să:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li>Furnizeze informații corecte și actualizate</li>
              <li>Nu utilizeze platforma pentru activități ilegale sau dăunătoare</li>
              <li>Respecte drepturile de proprietate intelectuală ale terților</li>
              <li>Nu încerce să compromită securitatea platformei</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">4. Contul de Utilizator</h2>
            <p className="text-muted-foreground leading-relaxed">
              Pentru a accesa anumite funcționalități, este necesară crearea unui cont. Sunteți responsabil pentru păstrarea confidențialității credențialelor și pentru toate activitățile desfășurate sub contul dumneavoastră.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">5. Proprietate Intelectuală</h2>
            <p className="text-muted-foreground leading-relaxed">
              Toate drepturile de proprietate intelectuală asupra platformei și conținutului acesteia aparțin OptiRO.ai. Utilizatorii primesc o licență limitată, non-exclusivă pentru utilizarea personală a serviciilor.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">6. Limitarea Răspunderii</h2>
            <p className="text-muted-foreground leading-relaxed">
              OptiRO.ai nu garantează rezultate specifice în urma utilizării serviciilor. Platforma este furnizată "așa cum este", iar utilizatorii își asumă riscurile asociate utilizării.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">7. Modificări ale Termenilor</h2>
            <p className="text-muted-foreground leading-relaxed">
              Ne rezervăm dreptul de a modifica acești termeni în orice moment. Utilizatorii vor fi notificați despre modificările semnificative prin email sau prin afișarea unui anunț pe platformă.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">8. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">
              Pentru întrebări referitoare la acești termeni, ne puteți contacta la: <a href="mailto:contact@optiro.ai" className="text-primary hover:underline">contact@optiro.ai</a>
            </p>
          </section>
        </div>
      </div>
    </PageLayout>
  );
};

export default Terms;
