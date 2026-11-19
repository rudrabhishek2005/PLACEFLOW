"use client";

import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all duration-150 outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-2xs font-semibold",
        secondary:
          "bg-secondary text-secondary-foreground border border-border hover:bg-muted hover:text-foreground",
        outline:
          "border-border bg-card hover:bg-muted hover:border-border text-foreground shadow-2xs",
        ghost:
          "hover:bg-muted hover:text-foreground",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-2xs",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 gap-2 text-xs font-semibold rounded-lg",
        xs: "h-7 gap-1 rounded-md px-2 text-xs",
        sm: "h-8 gap-1.5 rounded-md px-2.5 text-xs font-medium",
        lg: "h-11 px-5 gap-2 text-sm font-semibold rounded-lg",
        icon: "size-9 rounded-lg",
        "icon-xs": "size-7 rounded-md",
        "icon-sm": "size-8 rounded-md",
        "icon-lg": "size-11 rounded-lg",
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
