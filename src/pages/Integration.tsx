import { motion } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { IntegrationTabs } from "@/components/integration/IntegrationTabs";
import { HelpCircle, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const Integration = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-32 pb-24">
        <div className="container mx-auto px-4">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
              Integrare <span className="text-gradient">în 2 minute</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Conectează OptiRO.ai la site-ul tău și începe să optimizezi automat.
              Suportăm toate platformele populare.
            </p>
          </motion.div>

          {/* Integration Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="max-w-3xl mx-auto mb-16"
          >
            <IntegrationTabs />
          </motion.div>

          {/* Help Section */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto"
          >
            <div className="card-elevated p-8 text-center">
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mx-auto mb-4">
                <HelpCircle className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-2">
                Ai nevoie de ajutor?
              </h2>
              <p className="text-muted-foreground mb-6">
                Echipa noastră de suport din România te poate ajuta cu integrarea.
                Răspundem în maxim 2 ore în timpul programului.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="hero" className="gap-2">
                  <MessageCircle className="w-4 h-4" />
                  Chat Live
                </Button>
                <Button variant="outline" className="gap-2">
                  Programează un Apel
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Integration;
