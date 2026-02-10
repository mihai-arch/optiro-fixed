import { PageLayout } from "@/components/layout/PageLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const blogPosts = [
  {
    id: 1,
    title: "Cum să-ți optimizezi site-ul pentru AI Search în 2024",
    description: "Descoperă strategiile esențiale pentru a-ți face site-ul vizibil în rezultatele generate de ChatGPT, Perplexity și alte motoare AI.",
    category: "GEO",
    date: "28 Ian 2024",
    readTime: "8 min",
    image: "/placeholder.svg",
  },
  {
    id: 2,
    title: "SEO vs GEO: Ce este mai important pentru business-ul tău?",
    description: "Analiză completă a diferențelor dintre SEO tradițional și noua disciplină de Generative Engine Optimization.",
    category: "Strategie",
    date: "25 Ian 2024",
    readTime: "12 min",
    image: "/placeholder.svg",
  },
  {
    id: 3,
    title: "10 Greșeli SEO pe care le fac companiile românești",
    description: "Învață din cele mai comune erori de optimizare și cum să le eviți pentru a-ți crește vizibilitatea online.",
    category: "SEO",
    date: "20 Ian 2024",
    readTime: "10 min",
    image: "/placeholder.svg",
  },
  {
    id: 4,
    title: "Ghid complet: Schema Markup pentru site-uri românești",
    description: "Cum să implementezi date structurate corect pentru a-ți îmbunătăți prezența în rezultatele căutării.",
    category: "Tehnic",
    date: "15 Ian 2024",
    readTime: "15 min",
    image: "/placeholder.svg",
  },
  {
    id: 5,
    title: "Core Web Vitals: Optimizare pentru 2024",
    description: "Tot ce trebuie să știi despre metricile de performanță Google și cum să-ți îmbunătățești scorul.",
    category: "Performanță",
    date: "10 Ian 2024",
    readTime: "7 min",
    image: "/placeholder.svg",
  },
  {
    id: 6,
    title: "Cum crește AI vizibilitatea brandurilor în căutări",
    description: "Studii de caz și statistici despre impactul optimizării pentru motoarele AI asupra business-urilor.",
    category: "GEO",
    date: "5 Ian 2024",
    readTime: "9 min",
    image: "/placeholder.svg",
  },
];

const Blog = () => {
  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Blog OptiRO.ai</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Articole, ghiduri și studii de caz despre SEO, GEO și optimizarea pentru motoarele AI.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map((post) => (
            <Card key={post.id} className="group hover:shadow-lg transition-all duration-300 overflow-hidden">
              <div className="aspect-video bg-muted relative overflow-hidden">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <Badge className="absolute top-4 left-4" variant="secondary">
                  {post.category}
                </Badge>
              </div>
              <CardHeader>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {post.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {post.readTime}
                  </span>
                </div>
                <CardTitle className="group-hover:text-primary transition-colors line-clamp-2">
                  {post.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="line-clamp-3 mb-4">
                  {post.description}
                </CardDescription>
                <Link
                  to="#"
                  className="inline-flex items-center text-primary font-medium hover:gap-2 transition-all"
                >
                  Citește mai mult
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-muted-foreground">
            Mai multe articole vor fi publicate în curând. Abonează-te pentru notificări!
          </p>
        </div>
      </div>
    </PageLayout>
  );
};

export default Blog;
