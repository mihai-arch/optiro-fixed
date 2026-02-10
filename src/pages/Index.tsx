import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/landing/HeroSection";
import { ProblemSection } from "@/components/landing/ProblemSection";
import { DifferentiatorSection } from "@/components/landing/DifferentiatorSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <HeroSection />
        <HowItWorksSection />
        <ProblemSection />
        <DifferentiatorSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
