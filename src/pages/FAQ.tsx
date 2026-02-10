import { PageLayout } from "@/components/layout/PageLayout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqItems = [
  {
    category: "General",
    questions: [
      {
        question: "Ce este OptiRO.ai?",
        answer: "OptiRO.ai este prima platformă de optimizare SEO + GEO creată special pentru piața din România. Analizăm site-ul tău și îți oferim recomandări personalizate pentru a-ți îmbunătăți vizibilitatea atât în Google, cât și în motoarele AI precum ChatGPT și Perplexity.",
      },
      {
        question: "Ce înseamnă GEO (Generative Engine Optimization)?",
        answer: "GEO este optimizarea pentru motoarele de căutare bazate pe AI (ChatGPT, Perplexity, Claude). Spre deosebire de SEO tradițional, GEO se concentrează pe modul în care AI-ul înțelege și citează conținutul tău în răspunsurile generate.",
      },
      {
        question: "Cum funcționează analiza site-ului?",
        answer: "Introduci URL-ul site-ului tău, iar platforma noastră analizează automat: structura tehnică, meta-datele, accesibilitatea, performanța și modul în care AI percepe brandul tău. Primești un raport detaliat cu scor și recomandări prioritizate.",
      },
    ],
  },
  {
    category: "Pricing & Waitlist",
    questions: [
      {
        question: "Cât costă OptiRO.ai?",
        answer: "Suntem în prezent în faza de beta și oferim acces gratuit pe bază de Waitlist. Înscrie-te pentru a primi raportul tău SEO gratuit și pentru a fi printre primii care vor avea acces la versiunea completă.",
      },
      {
        question: "Ce primesc dacă mă înscriu pe Waitlist?",
        answer: "Primești: un raport SEO + GEO gratuit pentru site-ul tău, acces prioritar la lansarea oficială, prețuri speciale de early-adopter și suport personalizat în perioada beta.",
      },
      {
        question: "Când va fi disponibilă versiunea completă?",
        answer: "Planificăm lansarea oficială pentru Q2 2024. Abonații Waitlist vor primi acces cu 2-4 săptămâni înainte de lansarea publică.",
      },
    ],
  },
  {
    category: "Tehnic",
    questions: [
      {
        question: "Ce tip de site-uri pot fi analizate?",
        answer: "Platforma noastră poate analiza orice site web public: site-uri corporative, magazine online (eCommerce), bloguri, landing pages, platforme SaaS și multe altele.",
      },
      {
        question: "Cât durează o analiză completă?",
        answer: "O analiză standard durează între 30 de secunde și 2 minute, în funcție de dimensiunea și complexitatea site-ului. Pentru site-uri foarte mari (peste 1000 de pagini), analiza poate dura până la 5 minute.",
      },
      {
        question: "Cum măsurați scorul GEO?",
        answer: "Scorul GEO este calculat pe baza mai multor factori: structura datelor (schema markup), claritatea conținutului, autoritatea percepută a brandului, prezența în baze de date AI și calitatea citărilor din surse externe.",
      },
      {
        question: "Datele mele sunt în siguranță?",
        answer: "Absolut. Nu stocăm conținutul site-ului tău, doar metricile de performanță. Toate datele sunt criptate și respectăm standardele GDPR. Poți solicita ștergerea datelor în orice moment.",
      },
    ],
  },
  {
    category: "Suport",
    questions: [
      {
        question: "Cum pot contacta echipa de suport?",
        answer: "Ne poți contacta prin email la contact@optiro.ai sau prin formularul de suport de pe site. Răspundem în maximum 24 de ore în zilele lucrătoare.",
      },
      {
        question: "Oferiți consultanță personalizată?",
        answer: "Da, oferim sesiuni de consultanță 1-on-1 pentru clienții premium. Acestea includ audit detaliat, strategie personalizată și suport în implementare.",
      },
    ],
  },
];

const FAQ = () => {
  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Întrebări Frecvente</h1>
          <p className="text-xl text-muted-foreground">
            Răspunsuri la cele mai comune întrebări despre OptiRO.ai
          </p>
        </div>

        <div className="space-y-8">
          {faqItems.map((category, categoryIndex) => (
            <div key={categoryIndex}>
              <h2 className="text-2xl font-semibold text-foreground mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                {category.category}
              </h2>
              <Accordion type="single" collapsible className="w-full">
                {category.questions.map((item, itemIndex) => (
                  <AccordionItem key={itemIndex} value={`${categoryIndex}-${itemIndex}`}>
                    <AccordionTrigger className="text-left hover:text-primary">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center p-8 bg-muted/50 rounded-2xl">
          <h3 className="text-xl font-semibold text-foreground mb-2">Nu ai găsit răspunsul?</h3>
          <p className="text-muted-foreground mb-4">
            Contactează-ne și îți vom răspunde cât mai curând posibil.
          </p>
          <a href="/support" className="text-primary font-medium hover:underline">
            Mergi la pagina de Suport →
          </a>
        </div>
      </div>
    </PageLayout>
  );
};

export default FAQ;
