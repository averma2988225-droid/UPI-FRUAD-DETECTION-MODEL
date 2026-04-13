import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: "default" | "danger" | "warning" | "success";
  className?: string;
}

const variantStyles = {
  default: "text-foreground",
  danger: "fraud-high",
  warning: "fraud-medium",
  success: "fraud-low",
};

const iconBgStyles = {
  default: "bg-secondary",
  danger: "bg-fraud-high/10",
  warning: "bg-fraud-medium/10",
  success: "bg-fraud-low/10",
};

export function StatCard({ title, value, subtitle, icon: Icon, variant = "default", className }: StatCardProps) {
  return (
    <div className={cn(
      "bg-card rounded-xl p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.06),0_1px_2px_-1px_rgba(0,0,0,0.06)] transition-shadow duration-200 hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.08)]",
      className
    )}>
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <p className={cn("text-2xl font-semibold tracking-tight tabular-nums", variantStyles[variant])}>
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div className={cn("p-2.5 rounded-lg", iconBgStyles[variant])}>
          <Icon className={cn("w-5 h-5", variantStyles[variant])} />
        </div>
      </div>
    </div>
  );
}
