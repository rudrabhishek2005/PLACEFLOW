"use client";

import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-xs shadow-primary/20 hover:bg-primary/90 hover:shadow-md hover:shadow-primary/25",
        outline:
          "border-border/80 bg-background hover:bg-muted hover:text-foreground shadow-2xs hover:shadow-xs",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-muted/70 hover:text-foreground",
        destructive:
          "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 hover:bg-rose-500/20 hover:border-rose-500/30",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4 gap-2 text-sm rounded-xl",
        xs: "h-7 gap-1 rounded-lg px-2 text-xs",
        sm: "h-9 gap-1.5 rounded-lg px-3 text-xs font-semibold",
        lg: "h-12 px-6 gap-2 text-base font-bold rounded-2xl",
        icon: "size-11 rounded-xl",
        "icon-xs": "size-7 rounded-lg",
        "icon-sm": "size-9 rounded-lg",
        "icon-lg": "size-12 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends ButtonPrimitive.Props,
    VariantProps<typeof buttonVariants> {
  preventDoubleClick?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      onClick,
      preventDoubleClick = true,
      disabled,
      ...props
    },
    ref
  ) => {
    const isLockedRef = React.useRef(false);

    const handleClick = React.useCallback(
      async (e: any) => {
        if (!onClick) return;
        if (preventDoubleClick) {
          if (isLockedRef.current) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          isLockedRef.current = true;
          try {
            const result: any = onClick(e);
            if (result && typeof result.then === "function") {
              await result;
            }
          } finally {
            // Auto release after 350ms to protect from double-clicks while feeling instantaneous
            setTimeout(() => {
              isLockedRef.current = false;
            }, 350);
          }
        } else {
          onClick(e);
        }
      },
      [onClick, preventDoubleClick]
    );

    return (
      <ButtonPrimitive
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        onClick={onClick ? handleClick : undefined}
        disabled={disabled}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";

export { Button, buttonVariants }
