"use client";

import React, { useState, useEffect } from "react";
import { useAppState } from "@/lib/store-context";
import {
  ShieldCheck,
  PlusCircle,
  Trash2,
  Edit3,
  Award,
  Sparkles,
  Scale,
  AlertTriangle,
  Save,
  CheckCircle2,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";

interface PolicyTier {
  id: string;
  tier: string;
  ctcRange: string;
  minCtcLpa: number;
  maxCtcLpa: number;
  stipendMin: string;
  maxOffers: number;
  upgradeRule: string;
  color: string;
}

interface InstitutionalRules {
  maxOffersAllowed: number;
  dreamUpgradeMultiplierPercent: number;
  standingBacklogsAllowedDefault: number;
  historyOfBacklogsStrict: boolean;
  absenteeismDebarmentDays: number;
  verificationWindowOpen: boolean;
}

export default function AdminPoliciesPage() {
  const { activeTenant } = useAppState();
  const [tiers, setTiers] = useState<PolicyTier[]>([]);
  const [rules, setRules] = useState<InstitutionalRules>({
    maxOffersAllowed: 2,
    dreamUpgradeMultiplierPercent: 200,
    standingBacklogsAllowedDefault: 0,
    historyOfBacklogsStrict: false,
    absenteeismDebarmentDays: 14,
    verificationWindowOpen: true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<PolicyTier | null>(null);
  const [formData, setFormData] = useState({
    tier: "",
    ctcRange: "",
    minCtcLpa: "8.0",
    maxCtcLpa: "15.0",
    stipendMin: "₹25,000 / month",
    maxOffers: "1",
    upgradeRule: "",
    color: "border-indigo-500/30 bg-indigo-500/5 text-indigo-600",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchPolicies = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/policies");
      const json = await res.json();
      if (json.success && json.data) {
        setTiers(json.data.tiers || []);
        if (json.data.rules) setRules(json.data.rules);
      }
    } catch (e) {
      console.error("Failed to load policies:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const openCreateModal = () => {
    setEditingTier(null);
    setFormData({
      tier: "",
      ctcRange: "",
      minCtcLpa: "12.0",
      maxCtcLpa: "25.0",
      stipendMin: "₹35,000 / month",
      maxOffers: "1",
      upgradeRule: "Can apply with at least 50% enhancement over existing offer.",
      color: "border-purple-500/30 bg-purple-500/5 text-purple-600",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (tier: PolicyTier) => {
    setEditingTier(tier);
    setFormData({
      tier: tier.tier,
      ctcRange: tier.ctcRange,
      minCtcLpa: String(tier.minCtcLpa),
      maxCtcLpa: String(tier.maxCtcLpa),
      stipendMin: tier.stipendMin,
      maxOffers: String(tier.maxOffers),
      upgradeRule: tier.upgradeRule,
      color: tier.color,
    });
    setIsModalOpen(true);
  };

  const handleTierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      if (editingTier) {
        // PATCH
        const res = await fetch("/api/policies", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tierId: editingTier.id,
            tierUpdates: {
              tier: formData.tier,
              ctcRange: formData.ctcRange,
              minCtcLpa: parseFloat(formData.minCtcLpa),
              maxCtcLpa: parseFloat(formData.maxCtcLpa),
              stipendMin: formData.stipendMin,
              maxOffers: parseInt(formData.maxOffers) || 1,
              upgradeRule: formData.upgradeRule,
              color: formData.color,
            },
          }),
        });
        const json = await res.json();
        if (json.success) {
          setFeedbackMsg("Tier updated successfully!");
          fetchPolicies();
          setIsModalOpen(false);
        } else {
          setFeedbackMsg(json.error || "Update failed.");
        }
      } else {
        // POST
        const res = await fetch("/api/policies", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const json = await res.json();
        if (json.success) {
          setFeedbackMsg("New policy tier added successfully!");
          fetchPolicies();
          setIsModalOpen(false);
        } else {
          setFeedbackMsg(json.error || "Creation failed.");
        }
      }
    } catch (e: any) {
      setFeedbackMsg(e.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTier = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove policy tier:\n"${name}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/policies?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        setTiers((prev) => prev.filter((t) => t.id !== id));
        setFeedbackMsg("Tier removed successfully.");
      } else {
        alert(json.error || "Failed to delete tier.");
      }
    } catch (e) {
      alert("Error deleting tier.");
    }
  };

  const handleSaveRules = async () => {
    setIsSubmitting(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/policies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rulesUpdates: rules }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedbackMsg("Institutional placement rules saved successfully!");
      } else {
        setFeedbackMsg(json.error || "Failed to save rules.");
      }
    } catch (e: any) {
      setFeedbackMsg(e.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-amber-600/10 via-indigo-600/5 to-background border border-amber-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-600 text-white shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Placement Policy & Rules Desk</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Configure CTC tier bands, the 200% Dream Upgrade multiplier, offer caps, and disciplinary rules for {activeTenant.name}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={openCreateModal}
            className="bg-amber-600 hover:bg-amber-700 text-white text-xs gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" /> Add Placement Tier
          </Button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> {feedbackMsg}
          </span>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Section 1: Active Placement Tiers */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2 text-foreground">
              <Award className="w-4 h-4 text-amber-600" /> Active Placement Tiers
            </h2>
            <p className="text-xs text-muted-foreground">
              Tiers dictate student upgrade eligibility and offer constraints.
            </p>
          </div>
        </div>

        {tiers.length === 0 ? (
          <div className="py-8">
            <EmptyState
              icon={Award}
              title="No Placement Tiers Defined"
              description="Configure salary brackets (e.g. Core, Dream, Super Dream) and upgrade multipliers to regulate multiple offers."
              action={
                <Button size="sm" onClick={openCreateModal} className="rounded-xl text-xs gap-1.5 shadow-md">
                  <PlusCircle className="w-4 h-4" /> Add Placement Tier
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {tiers.map((tier) => (
              <Card key={tier.id} className={`rounded-2xl border ${tier.color} shadow-xs relative group`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-black">{tier.tier}</CardTitle>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-background/80 border border-border">
                      Max {tier.maxOffers} Offer
                    </span>
                  </div>
                  <CardDescription className="text-xl font-extrabold text-foreground mt-1">
                    {tier.ctcRange}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-background/70 border border-border">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                      Min Internship Stipend
                    </span>
                    <span className="font-semibold text-foreground">{tier.stipendMin}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                      Upgrade Policy
                    </span>
                    <p className="text-muted-foreground leading-relaxed text-[11px]">{tier.upgradeRule}</p>
                  </div>

                  {/* Placement Officer Actions */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(tier)}
                      className="text-xs gap-1 h-7"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteTier(tier.id, tier.tier)}
                      className="text-xs gap-1 h-7 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-500/20"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Global Institutional Placement Rules */}
      <Card className="rounded-2xl border-border shadow-xs">
        <CardHeader>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" /> Global Placement Regulations & Multipliers
          </CardTitle>
          <CardDescription className="text-xs">
            These parameters govern the automated eligibility engine and student portal rules.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
              <label className="font-bold text-foreground block">
                Maximum Offers Allowed per Student
              </label>
              <Input
                type="number"
                min={1}
                max={5}
                value={rules.maxOffersAllowed}
                onChange={(e) =>
                  setRules({ ...rules, maxOffersAllowed: parseInt(e.target.value) || 1 })
                }
                className="text-xs bg-background"
              />
              <span className="text-[10px] text-muted-foreground block">
                Standard university ceiling is 2 offers.
              </span>
            </div>

            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
              <label className="font-bold text-foreground block">
                Dream Offer CTC Multiplier (%)
              </label>
              <Input
                type="number"
                min={100}
                max={500}
                step={10}
                value={rules.dreamUpgradeMultiplierPercent}
                onChange={(e) =>
                  setRules({
                    ...rules,
                    dreamUpgradeMultiplierPercent: parseInt(e.target.value) || 200,
                  })
                }
                className="text-xs bg-background"
              />
              <span className="text-[10px] text-muted-foreground block">
                200% requires the new CTC to be at least double the existing offer.
              </span>
            </div>

            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
              <label className="font-bold text-foreground block">
                Absenteeism Debarment Window (Days)
              </label>
              <Input
                type="number"
                min={0}
                max={90}
                value={rules.absenteeismDebarmentDays}
                onChange={(e) =>
                  setRules({ ...rules, absenteeismDebarmentDays: parseInt(e.target.value) || 14 })
                }
                className="text-xs bg-background"
              />
              <span className="text-[10px] text-muted-foreground block">
                Debarment duration applied to unexcused no-shows.
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-muted/10">
            <div className="space-y-0.5">
              <span className="font-bold text-foreground block">Academic Proof Verification Window</span>
              <p className="text-[11px] text-muted-foreground">
                When enabled, students can upload semester mark sheets to request CGPA corrections.
              </p>
            </div>
            <input
              type="checkbox"
              checked={rules.verificationWindowOpen}
              onChange={(e) => setRules({ ...rules, verificationWindowOpen: e.target.checked })}
              className="w-4 h-4 rounded text-primary"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveRules}
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Institutional Regulations
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Tier Dialog Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editingTier ? "Edit Policy Tier Band" : "Add New Placement Tier"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Define the package range and upgrade conditions for this category.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleTierSubmit} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Tier Name *</label>
              <Input
                required
                value={formData.tier}
                onChange={(e) => setFormData({ ...formData, tier: e.target.value })}
                placeholder="e.g. Tier 1 · Super Dream"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">CTC Range Text *</label>
              <Input
                required
                value={formData.ctcRange}
                onChange={(e) => setFormData({ ...formData, ctcRange: e.target.value })}
                placeholder="e.g. Above ₹18.00 LPA"
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Min CTC (LPA)</label>
                <Input
                  type="number"
                  step="0.1"
                  required
                  value={formData.minCtcLpa}
                  onChange={(e) => setFormData({ ...formData, minCtcLpa: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Max CTC (LPA)</label>
                <Input
                  type="number"
                  step="0.1"
                  required
                  value={formData.maxCtcLpa}
                  onChange={(e) => setFormData({ ...formData, maxCtcLpa: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Min Internship Stipend</label>
                <Input
                  value={formData.stipendMin}
                  onChange={(e) => setFormData({ ...formData, stipendMin: e.target.value })}
                  placeholder="₹30,000 / month"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Max Offers Permitted</label>
                <Input
                  type="number"
                  min={1}
                  max={3}
                  value={formData.maxOffers}
                  onChange={(e) => setFormData({ ...formData, maxOffers: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Upgrade Condition Rule</label>
              <textarea
                rows={2}
                value={formData.upgradeRule}
                onChange={(e) => setFormData({ ...formData, upgradeRule: e.target.value })}
                placeholder="Can apply if placed in Tier 2/3 with 200% jump..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5"
              >
                {editingTier ? "Save Tier" : "Create Tier"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
