"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X, RotateCcw } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  action?: ToastAction;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, action?: ToastAction, duration?: number) => string;
  removeToast: (id: string) => void;
  toast: {
    success: (message: string, action?: ToastAction, duration?: number) => string;
    error: (message: string, action?: ToastAction, duration?: number) => string;
    info: (message: string, action?: ToastAction, duration?: number) => string;
    action: (message: string, action: ToastAction, duration?: number) => string;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Standalone event-bus to allow calling toast from outside React component tree
type ToastListener = (toast: ToastItem) => void;
const toastListeners = new Set<ToastListener>();

export const toast = {
  success: (message: string, action?: ToastAction, duration = 4000) => {
    const item: ToastItem = { id: `toast-${Date.now()}-${Math.random()}`, message, type: "success", action, duration };
    toastListeners.forEach((l) => l(item));
    return item.id;
  },
  error: (message: string, action?: ToastAction, duration = 5000) => {
    const item: ToastItem = { id: `toast-${Date.now()}-${Math.random()}`, message, type: "error", action, duration };
    toastListeners.forEach((l) => l(item));
    return item.id;
  },
  info: (message: string, action?: ToastAction, duration = 4000) => {
    const item: ToastItem = { id: `toast-${Date.now()}-${Math.random()}`, message, type: "info", action, duration };
    toastListeners.forEach((l) => l(item));
    return item.id;
  },
  action: (message: string, action: ToastAction, duration = 5000) => {
    const item: ToastItem = { id: `toast-${Date.now()}-${Math.random()}`, message, type: "info", action, duration };
    toastListeners.forEach((l) => l(item));
    return item.id;
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", action?: ToastAction, duration = 4500) => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      const newToast: ToastItem = { id, message, type, action, duration };
      setToasts((prev) => [...prev, newToast]);
      return id;
    },
    []
  );

  useEffect(() => {
    const listener: ToastListener = (incoming) => {
      setToasts((prev) => [...prev, incoming]);
    };
    toastListeners.add(listener);
    return () => {
      toastListeners.delete(listener);
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, removeToast, toast }}>
      {children}
      {/* Toast Render Portal */}
      <div className="fixed bottom-5 right-5 z-[99999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none p-4 sm:p-0">
        {toasts.map((t) => (
          <ToastCard key={t.id} item={t} onDismiss={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, item.duration || 4500);
    return () => clearTimeout(timer);
  }, [item, onDismiss]);

  const getIcon = () => {
    switch (item.type) {
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
      case "error":
        return <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-primary shrink-0" />;
    }
  };

  return (
    <div
      role="alert"
      className="pointer-events-auto flex items-center justify-between gap-3 p-3.5 bg-card text-card-foreground border border-border shadow-xl rounded-2xl animate-in slide-in-from-bottom-3 fade-in duration-200 transition-all"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {getIcon()}
        <span className="text-xs font-medium text-foreground truncate">{item.message}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {item.action && (
          <button
            onClick={() => {
              item.action?.onClick();
              onDismiss();
            }}
            className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline px-2 py-1 rounded-lg bg-emerald-500/10 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            {item.action.label}
          </button>
        )}
        <button
          onClick={onDismiss}
          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label="Dismiss toast"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return { toast };
  }
  return context;
}
