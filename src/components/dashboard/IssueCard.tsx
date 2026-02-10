import { motion } from "framer-motion";
import { AlertCircle, AlertTriangle, Info, ChevronRight } from "lucide-react";

interface IssueCardProps {
  title: string;
  description: string;
  severity: "high" | "medium" | "low";
  index: number;
}

export function IssueCard({ title, description, severity, index }: IssueCardProps) {
  const severityConfig = {
    high: {
      icon: AlertCircle,
      bg: "bg-destructive/10",
      border: "border-destructive/20",
      iconColor: "text-destructive",
      label: "Critic",
    },
    medium: {
      icon: AlertTriangle,
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      iconColor: "text-amber-500",
      label: "Important",
    },
    low: {
      icon: Info,
      bg: "bg-primary/10",
      border: "border-primary/20",
      iconColor: "text-primary",
      label: "Sugestie",
    },
  };

  const config = severityConfig[severity];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 * index }}
      className={`card-elevated card-hover p-5 border ${config.border}`}
    >
      <div className="flex items-start gap-4">
        <div className={`w-10 h-10 rounded-lg ${config.bg} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-5 h-5 ${config.iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-foreground">{title}</h3>
            <span className={`text-xs px-2 py-0.5 rounded-full ${config.bg} ${config.iconColor}`}>
              {config.label}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
      </div>
    </motion.div>
  );
}
