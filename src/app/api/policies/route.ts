import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export interface PolicyTier {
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

export interface InstitutionalRules {
  maxOffersAllowed: number;
  dreamUpgradeMultiplierPercent: number; // e.g. 200
  standingBacklogsAllowedDefault: number;
  historyOfBacklogsStrict: boolean;
  absenteeismDebarmentDays: number;
  verificationWindowOpen: boolean;
}

let policyTiersStore: PolicyTier[] = [
  {
    id: "tier-1",
    tier: "Tier 1 · Super Dream",
    ctcRange: "Above ₹15.00 LPA",
    minCtcLpa: 15.0,
    maxCtcLpa: 100.0,
    stipendMin: "₹50,000 / month",
    maxOffers: 1,
    upgradeRule: "Can apply even if placed in Tier 2 or Tier 3 (subject to 200% CTC jump)",
    color: "border-amber-500/30 bg-amber-500/5 text-amber-600",
  },
  {
    id: "tier-2",
    tier: "Tier 2 · Dream",
    ctcRange: "₹8.00 LPA to ₹15.00 LPA",
    minCtcLpa: 8.0,
    maxCtcLpa: 15.0,
    stipendMin: "₹25,000 / month",
    maxOffers: 1,
    upgradeRule: "Can apply if placed in Tier 3 Core with a minimum 50% package enhancement",
    color: "border-indigo-500/30 bg-indigo-500/5 text-indigo-600",
  },
  {
    id: "tier-3",
    tier: "Tier 3 · Core & Mass",
    ctcRange: "Up to ₹8.00 LPA",
    minCtcLpa: 0.0,
    maxCtcLpa: 8.0,
    stipendMin: "₹15,000 / month",
    maxOffers: 1,
    upgradeRule: "Initial campus offer benchmark. Upon selection, barred from other Tier 3 drives.",
    color: "border-emerald-500/30 bg-emerald-500/5 text-emerald-600",
  },
];

let institutionalRulesStore: InstitutionalRules = {
  maxOffersAllowed: 2,
  dreamUpgradeMultiplierPercent: 200,
  standingBacklogsAllowedDefault: 0,
  historyOfBacklogsStrict: false,
  absenteeismDebarmentDays: 14,
  verificationWindowOpen: true,
};

// GET /api/policies - List tiers and global rules
export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      data: {
        tiers: policyTiersStore,
        rules: institutionalRulesStore,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/policies - Placement Officer adds a new policy tier band
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      tier,
      ctcRange,
      minCtcLpa = 10.0,
      maxCtcLpa = 20.0,
      stipendMin = "₹30,000 / month",
      maxOffers = 1,
      upgradeRule = "Standard university guidelines apply.",
      color = "border-blue-500/30 bg-blue-500/5 text-blue-600",
    } = body;

    if (!tier || !ctcRange) {
      return NextResponse.json(
        { success: false, error: "Tier name and CTC range are required." },
        { status: 400 }
      );
    }

    const newTier: PolicyTier = {
      id: `tier_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tier,
      ctcRange,
      minCtcLpa: parseFloat(minCtcLpa),
      maxCtcLpa: parseFloat(maxCtcLpa),
      stipendMin,
      maxOffers: parseInt(maxOffers) || 1,
      upgradeRule,
      color,
    };

    policyTiersStore.push(newTier);

    return NextResponse.json(
      {
        success: true,
        message: "Policy tier added successfully!",
        data: newTier,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/policies - Placement Officer edits a tier or updates institutional rules
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { tierId, tierUpdates, rulesUpdates } = body;

    if (tierId && tierUpdates) {
      const index = policyTiersStore.findIndex((t) => t.id === tierId);
      if (index === -1) {
        return NextResponse.json({ success: false, error: "Tier not found." }, { status: 404 });
      }
      policyTiersStore[index] = { ...policyTiersStore[index], ...tierUpdates };
    }

    if (rulesUpdates) {
      institutionalRulesStore = { ...institutionalRulesStore, ...rulesUpdates };
    }

    return NextResponse.json({
      success: true,
      message: "Placement policies updated successfully.",
      data: {
        tiers: policyTiersStore,
        rules: institutionalRulesStore,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/policies - Placement Officer deletes a tier
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Tier ID is required." }, { status: 400 });
    }

    if (policyTiersStore.length <= 1) {
      return NextResponse.json(
        { success: false, error: "Cannot delete the only remaining placement tier." },
        { status: 400 }
      );
    }

    policyTiersStore = policyTiersStore.filter((t) => t.id !== id);

    return NextResponse.json({
      success: true,
      message: "Policy tier deleted successfully.",
      data: policyTiersStore,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
