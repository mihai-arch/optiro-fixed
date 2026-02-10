import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const integrations = [
  {
    id: "wordpress",
    name: "WordPress/WooCommerce",
    icon: "🔵",
    instructions: [
      "Instalează plugin-ul OptiRO din Plugins → Add New",
      "Activează plugin-ul și mergi la Settings → OptiRO",
      "Introdu API Key-ul tău și salvează",
    ],
    hasPlugin: true,
  },
  {
    id: "shopify",
    name: "Shopify",
    icon: "🟢",
    instructions: [
      "Mergi în Shopify Admin → Apps → Visit Shopify App Store",
      "Caută 'OptiRO.ai' și instalează aplicația",
      "Conectează-ți contul OptiRO",
    ],
    hasPlugin: true,
  },
  {
    id: "wix",
    name: "Wix",
    icon: "🟣",
    instructions: [
      "Deschide Wix Editor și mergi la Settings",
      "Selectează 'Custom Code' din meniul Tracking & Analytics",
      "Lipește codul de mai jos în secțiunea Head",
    ],
    hasPlugin: false,
  },
  {
    id: "custom",
    name: "Site Custom (Script)",
    icon: "⚙️",
    instructions: [
      "Copiază codul JavaScript de mai jos",
      "Lipește-l în secțiunea <head> a site-ului tău",
      "Salvează și republică site-ul",
    ],
    hasPlugin: false,
  },
];

const codeSnippet = `<!-- OptiRO.ai Optimization Script -->
<script>
  (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'optiro.start':
  new Date().getTime(),event:'optiro.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://cdn.optiro.ai/script.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','optiLayer','YOUR_API_KEY');
</script>`;

export function IntegrationTabs() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Tabs defaultValue="wordpress" className="w-full">
      <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full mb-8 h-auto p-1 bg-slate-100">
        {integrations.map((integration) => (
          <TabsTrigger
            key={integration.id}
            value={integration.id}
            className="flex items-center gap-2 py-3 data-[state=active]:bg-background data-[state=active]:shadow-md"
          >
            <span>{integration.icon}</span>
            <span className="hidden sm:inline">{integration.name}</span>
          </TabsTrigger>
        ))}
      </TabsList>

      <AnimatePresence mode="wait">
        {integrations.map((integration) => (
          <TabsContent key={integration.id} value={integration.id}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="card-elevated p-8"
            >
              <h3 className="text-xl font-semibold text-foreground mb-6 flex items-center gap-3">
                <span className="text-2xl">{integration.icon}</span>
                Integrare {integration.name}
              </h3>

              <div className="space-y-4 mb-8">
                {integration.instructions.map((instruction, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 text-sm font-medium">
                      {index + 1}
                    </div>
                    <p className="text-foreground">{instruction}</p>
                  </div>
                ))}
              </div>

              {integration.hasPlugin ? (
                <Button variant="hero" className="gap-2">
                  <ExternalLink className="w-4 h-4" />
                  Descarcă Plugin
                </Button>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm">
                      <code>{codeSnippet}</code>
                    </pre>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="absolute top-2 right-2 gap-2"
                      onClick={handleCopy}
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copiat!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copiază
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Înlocuiește <code className="bg-slate-100 px-1 rounded">YOUR_API_KEY</code> cu
                    cheia ta API din dashboard.
                  </p>
                </div>
              )}
            </motion.div>
          </TabsContent>
        ))}
      </AnimatePresence>
    </Tabs>
  );
}
