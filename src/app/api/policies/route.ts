import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

let policyTiersStore: PolicyTier[] = [];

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

    // Broadcast policy tier addition notification to students
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", status: "ACTIVE" },
        select: { id: true, tenantId: true },
      });
      if (students.length > 0) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: s.tenantId,
            title: `📜 New Placement Policy Tier: ${newTier.tier}`,
            message: `CTC Range: ${newTier.ctcRange}. Upgrade rule: ${newTier.upgradeRule}.`,
            type: "INFO",
            link: "/student/policies",
          })),
        });
      }
    } catch (notifErr) {
      console.error("Failed to persist policy tier notification:", notifErr);
    }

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

    // Broadcast policy update notification to students
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", status: "ACTIVE" },
        select: { id: true, tenantId: true },
      });
      if (students.length > 0) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: s.tenantId,
            title: `📜 Placement Policy Rules Updated`,
            message: `Campus placement guidelines, offer caps, or eligibility rules were updated by the Placement Cell.`,
            type: "INFO",
            link: "/student/policies",
          })),
        });
      }
    } catch (notifErr) {
      console.error("Failed to persist policy update notification:", notifErr);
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
