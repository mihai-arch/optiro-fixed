import { useState } from "react";
import { Mail, ArrowRight, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function WaitlistBanner() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setIsSubmitted(true);
      setEmail("");
    }
  };

  return (
    <div className="bg-primary/10 border-t border-primary/20">
      <div className="container mx-auto px-4 py-6">
        {isSubmitted ? (
          <div className="flex items-center justify-center gap-2 text-primary">
            <Check className="w-5 h-5" />
            <span className="font-medium">Te-ai înscris cu succes pe Waitlist!</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="flex items-center gap-2 text-foreground">
              <Mail className="w-5 h-5 text-primary" />
              <span className="font-medium">Vrei raportul tău SEO gratuit?</span>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Input
                type="email"
                placeholder="email@exemplu.ro"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full sm:w-64 bg-background"
                required
              />
              <Button type="submit" size="sm" className="whitespace-nowrap">
                Înscrie-te pe Waitlist
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
