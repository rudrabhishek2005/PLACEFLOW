"use client";

import React, { useState, useEffect } from "react";
import { Sun, Moon, Laptop } from "lucide-react";
import { useTheme, type Theme } from "@/components/theme-provider";

interface ThemeToggleProps {
  className?: string;
  variant?: "compact" | "segmented" | "text";
  showLabel?: boolean;
}

export function ThemeToggle({
  className = "",
  variant = "compact",
  showLabel = false,
}: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, toggleTheme, mounted } = useTheme();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Avoid layout shift before mount
  if (!hasMounted) {
    if (variant === "segmented") {
      return (
        <div className={`inline-flex items-center gap-1 p-1 rounded-xl bg-muted border border-border ${className}`}>
          <div className="h-7 w-20 rounded-lg bg-card/50 animate-pulse" />
          <div className="h-7 w-20 rounded-lg bg-card/50 animate-pulse" />
          <div className="h-7 w-20 rounded-lg bg-card/50 animate-pulse" />
        </div>
      );
    }
    return (
      <div
        className={`w-9 h-9 rounded-xl border border-border bg-card/50 flex items-center justify-center opacity-60 ${className}`}
      >
        <Moon className="w-4 h-4 text-muted-foreground" />
      </div>
    );
  }

  if (variant === "segmented") {
    const options: { value: Theme; label: string; icon: typeof Sun }[] = [
      { value: "light", label: "Light", icon: Sun },
      { value: "dark", label: "Dark", icon: Moon },
      { value: "system", label: "System", icon: Laptop },
    ];

    return (
      <div
        className={`inline-flex items-center p-1 rounded-xl bg-muted border border-border ${className}`}
        role="radiogroup"
        aria-label="Theme selector"
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const isActive = theme === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => setTheme(opt.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                isActive
                  ? "bg-card text-foreground shadow-xs border border-border font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-card/40"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? "text-primary" : ""}`} />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === "text") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer shadow-2xs ${className}`}
        title={`Current: ${resolvedTheme === "dark" ? "Dark" : "Light"} theme. Click to switch.`}
      >
        {resolvedTheme === "dark" ? (
          <>
            <Sun className="w-3.5 h-3.5 text-primary animate-in spin-in-90 duration-200" />
            <span>Light Theme</span>
          </>
        ) : (
          <>
            <Moon className="w-3.5 h-3.5 text-primary animate-in spin-in-90 duration-200" />
            <span>Dark Theme</span>
          </>
        )}
      </button>
    );
  }

  // Default: compact icon button
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`relative p-2 rounded-xl border border-border/80 bg-card hover:bg-muted hover:border-primary/50 text-foreground transition-all cursor-pointer shadow-2xs group flex items-center justify-center ${className}`}
    >
      <div className="relative w-4 h-4 flex items-center justify-center">
        {isDark ? (
          <Sun className="w-4 h-4 text-primary transition-transform group-hover:rotate-45 duration-200" />
        ) : (
          <Moon className="w-4 h-4 text-primary transition-transform group-hover:-rotate-12 duration-200" />
        )}
      </div>
      {showLabel && (
        <span className="text-xs font-semibold ml-2 text-foreground">
          {isDark ? "Light" : "Dark"}
        </span>
      )}
    </button>
  );
}
