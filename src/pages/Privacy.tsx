import { PageLayout } from "@/components/layout/PageLayout";

const Privacy = () => {
  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-bold text-foreground mb-8">Politica GDPR</h1>
        <p className="text-muted-foreground mb-8">Ultima actualizare: Ianuarie 2024</p>

        <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">1. Introducere</h2>
            <p className="text-muted-foreground leading-relaxed">
              OptiRO.ai respectă confidențialitatea datelor dumneavoastră personale și se angajează să le protejeze în conformitate cu Regulamentul General privind Protecția Datelor (GDPR) și legislația română în vigoare.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">2. Datele Colectate</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Colectăm următoarele categorii de date personale:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li><strong>Date de identificare:</strong> nume, adresă de email</li>
              <li><strong>Date tehnice:</strong> adresă IP, tip browser, dispozitiv utilizat</li>
              <li><strong>Date de utilizare:</strong> paginile vizitate, acțiunile efectuate pe platformă</li>
              <li><strong>Date furnizate voluntar:</strong> URL-uri pentru analiză, preferințe de comunicare</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">3. Scopul Prelucrării</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Datele dumneavoastră sunt prelucrate pentru:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li>Furnizarea și îmbunătățirea serviciilor noastre</li>
              <li>Comunicarea cu dumneavoastră referitor la servicii</li>
              <li>Personalizarea experienței pe platformă</li>
              <li>Respectarea obligațiilor legale</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">4. Temeiul Legal</h2>
            <p className="text-muted-foreground leading-relaxed">
              Prelucrăm datele pe baza: consimțământului dumneavoastră, executării contractului de servicii, interesului nostru legitim și obligațiilor legale aplicabile.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">5. Drepturile Dumneavoastră</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Conform GDPR, aveți următoarele drepturi:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li><strong>Dreptul de acces:</strong> să solicitați informații despre datele prelucrate</li>
              <li><strong>Dreptul la rectificare:</strong> să corectați datele inexacte</li>
              <li><strong>Dreptul la ștergere:</strong> să solicitați ștergerea datelor ("dreptul de a fi uitat")</li>
              <li><strong>Dreptul la portabilitate:</strong> să primiți datele într-un format structurat</li>
              <li><strong>Dreptul de opoziție:</strong> să vă opuneți prelucrării în anumite situații</li>
              <li><strong>Dreptul la restricționare:</strong> să limitați prelucrarea datelor</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">6. Securitatea Datelor</h2>
            <p className="text-muted-foreground leading-relaxed">
              Implementăm măsuri tehnice și organizatorice adecvate pentru a proteja datele dumneavoastră împotriva accesului neautorizat, pierderii sau distrugerii. Acestea includ criptarea datelor, controlul accesului și monitorizarea continuă a sistemelor.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">7. Păstrarea Datelor</h2>
            <p className="text-muted-foreground leading-relaxed">
              Păstrăm datele dumneavoastră personale doar atât timp cât este necesar pentru scopurile pentru care au fost colectate sau conform cerințelor legale aplicabile.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">8. Transferul Datelor</h2>
            <p className="text-muted-foreground leading-relaxed">
              Datele dumneavoastră pot fi transferate către furnizori de servicii terți care ne asistă în operarea platformei. Asigurăm că toți partenerii respectă standardele GDPR.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">9. Contact DPO</h2>
            <p className="text-muted-foreground leading-relaxed">
              Pentru exercitarea drepturilor sau întrebări referitoare la protecția datelor, contactați-ne la: <a href="mailto:gdpr@optiro.ai" className="text-primary hover:underline">gdpr@optiro.ai</a>
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">10. Autoritatea de Supraveghere</h2>
            <p className="text-muted-foreground leading-relaxed">
              Aveți dreptul să depuneți o plângere la Autoritatea Națională de Supraveghere a Prelucrării Datelor cu Caracter Personal (ANSPDCP) dacă considerați că drepturile dumneavoastră au fost încălcate.
            </p>
          </section>
        </div>
      </div>
    </PageLayout>
  );
};

export default Privacy;
