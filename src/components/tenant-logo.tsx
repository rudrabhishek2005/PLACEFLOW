"use client";

import React, { useState } from "react";
import { Building2 } from "lucide-react";

interface TenantLogoProps {
  name: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function TenantLogo({
  name,
  logoUrl,
  primaryColor = "#4f46e5",
  size = "md",
  className = "",
}: TenantLogoProps) {
  const [hasError, setHasError] = useState(false);

  React.useEffect(() => {
    setHasError(false);
  }, [logoUrl]);

  // Size mappings
  const sizeClasses = {
    sm: "w-8 h-8 rounded-lg text-xs",
    md: "w-10 h-10 rounded-xl text-sm",
    lg: "w-12 h-12 rounded-xl text-base",
    xl: "w-16 h-16 rounded-2xl text-xl",
  };

  const initial = (name || "University").charAt(0).toUpperCase();
  const themeColor = primaryColor || "#4f46e5";

  const cleanLogoUrl = logoUrl && typeof logoUrl === "string" && logoUrl.trim().length > 0 ? logoUrl.trim() : null;

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center border bg-card shadow-sm transition-all duration-300 hover:shadow-md ${sizeClasses[size]} ${className}`}
      style={{ 
        borderColor: `${themeColor}40`,
        boxShadow: `0 2px 8px -2px ${themeColor}25`,
      }}
    >
      {cleanLogoUrl && !hasError ? (
        <img
          src={cleanLogoUrl}
          alt={name || "College Logo"}
          className="w-full h-full object-contain p-1.5 transition-transform duration-300 hover:scale-105"
          onError={() => setHasError(true)}
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center text-white font-extrabold select-none shadow-inner tracking-wide"
          style={{ 
            background: `linear-gradient(135deg, ${themeColor}, ${themeColor}dd)` 
          }}
        >
          {initial || <Building2 className="w-1/2 h-1/2 text-white" />}
        </div>
      )}
    </div>
  );
}
