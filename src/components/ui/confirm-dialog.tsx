"use client";

import React, { useEffect, useRef } from "react";
import { AlertTriangle, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  itemName?: string;
  description?: string;
  confirmLabel?: string;
  confirmText?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title = "Confirm Deletion",
  itemName,
  description,
  confirmLabel,
  confirmText,
  cancelLabel = "Cancel",
  isLoading = false,
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const finalConfirmLabel = confirmText || confirmLabel || "Delete";
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  // Close helper
  const handleClose = () => {
    if (isLoading) return;
    if (onCancel) onCancel();
    onOpenChange(false);
  };

  const handleConfirm = () => {
    if (isLoading) return;
    onConfirm();
    onOpenChange(false);
  };

  // Keyboard accessibility: Escape cancels, Enter confirms
  useEffect(() => {
    if (!open) return;

    // Auto-focus the confirm button when dialog opens
    const focusTimer = setTimeout(() => {
      confirmBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      } else if (e.key === "Enter" && !e.shiftKey) {
        // Only trigger confirm on Enter if active element is not the cancel button
        if (document.activeElement?.getAttribute("data-cancel-btn") === "true") {
          return;
        }
        e.preventDefault();
        handleConfirm();
      } else if (e.key === "Tab" && dialogRef.current) {
        // Focus trap inside dialog
        const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isLoading]);

  if (!open) return null;

  const defaultDescription = itemName
    ? `Are you sure you want to delete "${itemName}"? This action cannot be undone.`
    : "Are you sure you want to delete this item? This action cannot be undone.";

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in-0 duration-150"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-card text-card-foreground border border-border rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              destructive
                ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                : "bg-primary/10 text-primary border border-primary/20"
            }`}
          >
            {destructive ? <Trash2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
          </div>
          <div className="space-y-1.5 min-w-0">
            <h3 id="confirm-dialog-title" className="text-base font-bold text-foreground tracking-tight">
              {title}
            </h3>
            <p id="confirm-dialog-description" className="text-xs text-muted-foreground leading-relaxed">
              {description || defaultDescription}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            data-cancel-btn="true"
            className="rounded-xl h-10 px-4 text-xs font-semibold cursor-pointer"
          >
            {cancelLabel}
          </Button>

          <Button
            ref={confirmBtnRef}
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className={`rounded-xl h-10 px-5 text-xs font-bold shadow-xs cursor-pointer ${
              destructive
                ? "bg-rose-600 hover:bg-rose-700 text-white border border-rose-600"
                : "bg-primary hover:bg-primary/90 text-primary-foreground"
            }`}
          >
            {isLoading ? (
              <span className="flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting...
              </span>
            ) : (
              finalConfirmLabel
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
