import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium tracking-normal transition-colors border",
  {
    variants: {
      variant: {
        default:
          "border-primary/25 bg-primary/10 text-primary font-semibold",
        secondary:
          "border-border bg-secondary text-secondary-foreground",
        success:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold",
        warning:
          "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold",
        destructive:
          "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold",
        info:
          "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400 font-semibold",
        indigo:
          "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold",
        outline:
          "border-border text-foreground bg-card/60",
      },
      size: {
        default: "text-[11px] px-2 py-0.5",
        sm: "text-[10px] px-1.5 py-0.25",
        lg: "text-xs px-2.5 py-1",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
  VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
