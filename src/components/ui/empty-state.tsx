import * as React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-8 sm:p-10 rounded-xl border border-dashed border-border bg-card/60 max-w-md mx-auto space-y-3.5",
        className
      )}
    >
      <div className="w-11 h-11 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shadow-2xs">
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <h3 className="font-semibold text-sm text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed max-w-xs">{description}</p>
      </div>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
