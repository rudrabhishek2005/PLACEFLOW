"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Calculator,
  DollarSign,
  TrendingUp,
  ShieldCheck,
  Sparkles,
  PieChart as PieChartIcon,
  HelpCircle,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Building2,
  Coins,
  Receipt,
  Scale,
  Percent,
  Layers,
  Award,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from "recharts";

export default function StudentSalaryCalculatorPage() {
  const { drives } = useAppState();

  // State for CTC & Components in Lakhs (LPA)
  const [totalCtcLpa, setTotalCtcLpa] = useState<number>(18.0);
  const [basePercent, setBasePercent] = useState<number>(65); // 65% of CTC
  const [variablePercent, setVariablePercent] = useState<number>(15); // 15% performance bonus
  const [stockTotalLpa, setStockTotalLpa] = useState<number>(12.0); // Total RSUs over 4 yrs (e.g. 12L = 3L/yr)
  const [vestingYears, setVestingYears] = useState<number>(4);
  const [joiningBonusLpa, setJoiningBonusLpa] = useState<number>(2.0); // First year one-time bonus
  const [taxRegime, setTaxRegime] = useState<"NEW" | "OLD">("NEW");

  // Calculations:
  // Base Pay = (totalCtcLpa * basePercent) / 100
  const annualBase = (totalCtcLpa * basePercent) / 100;
  const annualVariable = (totalCtcLpa * variablePercent) / 100;
  const annualStockVest = stockTotalLpa / vestingYears;

  // Monthly Gross
  const monthlyGross = (annualBase * 100000) / 12;

  // Employee Provident Fund (EPF) = 12% of Basic Salary (Basic is roughly 50% of Base Pay)
  const monthlyBasic = monthlyGross * 0.5;
  const monthlyPf = Math.min(monthlyBasic * 0.12, 1800); // statutory PF or capped
  const annualPf = monthlyPf * 12;

  // Professional Tax ~ 200/mo = 2400/yr
  const annualProfTax = 2400;

  // Taxable Income Calculation under New Tax Regime (FY 2026-27 standard deduction ₹75,000)
  const standardDeduction = 75000;
  const taxableIncome = Math.max(0, annualBase * 100000 + annualVariable * 100000 - standardDeduction);

  // Simplified New Tax Regime Slab Calculation
  let annualIncomeTax = 0;
  if (taxableIncome > 1500000) {
    annualIncomeTax = 150000 + (taxableIncome - 1500000) * 0.3;
  } else if (taxableIncome > 1200000) {
    annualIncomeTax = 90000 + (taxableIncome - 1200000) * 0.2;
  } else if (taxableIncome > 900000) {
    annualIncomeTax = 45000 + (taxableIncome - 900000) * 0.15;
  } else if (taxableIncome > 700000) {
    annualIncomeTax = 20000 + (taxableIncome - 700000) * 0.1;
  } else if (taxableIncome > 300000) {
    annualIncomeTax = (taxableIncome - 300000) * 0.05;
  }
  // Full rebate under 87A if taxable income <= 7 LPA
  if (taxableIncome <= 700000) {
    annualIncomeTax = 0;
  } else {
    // 4% Health & Education cess
    annualIncomeTax = annualIncomeTax * 1.04;
  }

  const monthlyTax = annualIncomeTax / 12;

  // Monthly In-Hand Cash Take Home
  const monthlyInHand = Math.max(0, monthlyGross - monthlyPf - 200 - monthlyTax);
  const annualInHand = monthlyInHand * 12;

  // First Year Total Cash Realized (In Hand + Joining Bonus after ~30% tax)
  const firstYearTotalCash = annualInHand + joiningBonusLpa * 100000 * 0.7;

  // Chart Data for Donut
  const breakdownData = [
    { name: "Monthly In-Hand Cash", value: Math.round(annualInHand), color: "#10b981" },
    { name: "Income Tax (TDS)", value: Math.round(annualIncomeTax), color: "#ef4444" },
    { name: "PF & Retirals", value: Math.round(annualPf + annualProfTax), color: "#f59e0b" },
    { name: "Performance Bonus", value: Math.round(annualVariable * 100000), color: "#6366f1" },
    { name: "Annual RSU Vesting", value: Math.round(annualStockVest * 100000), color: "#8b5cf6" },
  ].filter((item) => item.value > 0);

  const presets = [
    { label: "Core Engg", ctc: 7.0, base: 75, variable: 10, stocks: 0, joining: 0.5 },
    { label: "Product SDE", ctc: 18.0, base: 65, variable: 15, stocks: 12, joining: 2.0 },
    { label: "FinTech Quant", ctc: 32.0, base: 60, variable: 25, stocks: 20, joining: 4.0 },
    { label: "Super Dream", ctc: 45.0, base: 55, variable: 20, stocks: 40, joining: 5.0 },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Visual Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900/40 via-indigo-900/20 to-card border border-emerald-500/20 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold shadow-2xs">
              <Calculator className="w-3.5 h-3.5" />
              <span>Campus CTC Intelligence Studio</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              CTC Package &amp; In-Hand Salary Analyzer
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Understand the real value of your placement offer. Breakdown base salary, RSUs/stock vesting, variable performance incentives, tax deductions, and actual monthly take-home cash.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            {presets.map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setTotalCtcLpa(preset.ctc);
                  setBasePercent(preset.base);
                  setVariablePercent(preset.variable);
                  setStockTotalLpa(preset.stocks);
                  setJoiningBonusLpa(preset.joining);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-card border border-border/80 hover:border-primary/50 text-foreground hover:bg-primary/10 transition-all shadow-xs"
              >
                ₹{preset.ctc}L · {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid: Left Controls + Right Real-time Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Inputs (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="rounded-3xl border-border shadow-md bg-card/90">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-extrabold flex items-center gap-2 text-foreground">
                <Receipt className="w-4 h-4 text-emerald-600" /> Offer Package Breakdown
              </CardTitle>
              <CardDescription className="text-xs">
                Adjust figures based on your company offer letter annexure.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {/* Total Announced CTC */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ctc" className="font-bold text-foreground">
                    Announced Cost-to-Company (CTC)
                  </Label>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                    ₹{totalCtcLpa.toFixed(1)} LPA
                  </span>
                </div>
                <Input
                  id="ctc"
                  type="number"
                  step="0.5"
                  value={totalCtcLpa}
                  onChange={(e) => setTotalCtcLpa(parseFloat(e.target.value) || 0)}
                  className="rounded-xl h-10 font-bold text-foreground"
                />
              </div>

              {/* Base Salary % Slider */}
              <div className="space-y-1.5 p-3 rounded-2xl bg-muted/40 border border-border">
                <div className="flex items-center justify-between">
                  <Label className="font-bold text-foreground">Base Fixed Component</Label>
                  <span className="font-mono font-bold text-foreground">
                    {basePercent}% (₹{annualBase.toFixed(2)} LPA)
                  </span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="100"
                  step="5"
                  value={basePercent}
                  onChange={(e) => setBasePercent(parseInt(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
                <p className="text-[10px] text-muted-foreground">
                  The guaranteed cash portion paid out monthly into your bank account.
                </p>
              </div>

              {/* Performance / Variable % */}
              <div className="space-y-1.5 p-3 rounded-2xl bg-muted/40 border border-border">
                <div className="flex items-center justify-between">
                  <Label className="font-bold text-foreground">Performance / Variable Bonus</Label>
                  <span className="font-mono font-bold text-foreground">
                    {variablePercent}% (₹{annualVariable.toFixed(2)} LPA)
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  step="5"
                  value={variablePercent}
                  onChange={(e) => setVariablePercent(parseInt(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <p className="text-[10px] text-muted-foreground">
                  Disbursed annually subject to company performance and individual appraisal.
                </p>
              </div>

              {/* Stocks / RSUs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="stocks" className="font-bold text-foreground">
                    Total RSUs / Stocks
                  </Label>
                  <Input
                    id="stocks"
                    type="number"
                    step="1"
                    value={stockTotalLpa}
                    onChange={(e) => setStockTotalLpa(parseFloat(e.target.value) || 0)}
                    className="rounded-xl h-9 text-xs"
                    placeholder="e.g. 12"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vesting" className="font-bold text-foreground">
                    Vesting Period
                  </Label>
                  <select
                    id="vesting"
                    value={vestingYears}
                    onChange={(e) => setVestingYears(parseInt(e.target.value))}
                    className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground focus-visible:outline-none"
                  >
                    <option value={1}>1 Year (100%/yr)</option>
                    <option value={3}>3 Years (33%/yr)</option>
                    <option value={4}>4 Years (25%/yr)</option>
                  </select>
                </div>
              </div>

              {/* One-Time Joining Bonus */}
              <div className="space-y-1.5">
                <Label htmlFor="joining" className="font-bold text-foreground">
                  First-Year Joining / Relocation Bonus
                </Label>
                <Input
                  id="joining"
                  type="number"
                  step="0.5"
                  value={joiningBonusLpa}
                  onChange={(e) => setJoiningBonusLpa(parseFloat(e.target.value) || 0)}
                  className="rounded-xl h-9 text-xs"
                  placeholder="e.g. 2.0"
                />
              </div>

              {/* Tax Regime Toggle */}
              <div className="pt-2 flex items-center justify-between border-t border-border">
                <span className="font-bold text-foreground">Tax Regime:</span>
                <div className="flex items-center p-1 rounded-xl bg-muted border border-border">
                  <button
                    type="button"
                    onClick={() => setTaxRegime("NEW")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      taxRegime === "NEW" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    New Regime (FY 26-27)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaxRegime("OLD")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      taxRegime === "OLD" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    Old Regime
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Real-Time Results & Take-Home Visuals (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Main Key Takeaway Hero Card */}
          <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-card to-card border border-emerald-500/30 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Estimated Monthly In-Hand Cash
                </span>
                <div className="text-3xl sm:text-4xl font-black text-foreground mt-1">
                  ₹{Math.round(monthlyInHand).toLocaleString("en-IN")}{" "}
                  <span className="text-sm font-semibold text-muted-foreground">/ month</span>
                </div>
              </div>

              <div className="sm:text-right">
                <span className="text-[11px] font-bold text-muted-foreground block">
                  Net Annual Cash In-Hand
                </span>
                <span className="text-xl font-extrabold text-foreground font-mono">
                  ₹{(annualInHand / 100000).toFixed(2)} Lakhs
                </span>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-border/60 text-xs">
              <div className="p-3 rounded-2xl bg-background/80 border border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Monthly Gross</span>
                <span className="font-extrabold text-foreground">₹{Math.round(monthlyGross).toLocaleString("en-IN")}</span>
              </div>
              <div className="p-3 rounded-2xl bg-background/80 border border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">TDS Tax Deduction</span>
                <span className="font-extrabold text-rose-600">₹{Math.round(monthlyTax).toLocaleString("en-IN")}</span>
              </div>
              <div className="p-3 rounded-2xl bg-background/80 border border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">1st Year Cash Total</span>
                <span className="font-extrabold text-indigo-600">₹{(firstYearTotalCash / 100000).toFixed(2)} Lakhs</span>
              </div>
            </div>
          </div>

          {/* Breakdown Donut & Visual Allocation */}
          <Card className="rounded-3xl border-border shadow-md">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-extrabold flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-indigo-600" /> Annual Compensation Distribution
                </CardTitle>
                <span className="text-xs text-muted-foreground">Values in INR</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-52 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={breakdownData}
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {breakdownData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => `₹${Number(val).toLocaleString("en-IN")}`}
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderRadius: "12px",
                          border: "none",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5 text-xs">
                  {breakdownData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-muted-foreground font-medium">{item.name}</span>
                      </div>
                      <span className="font-extrabold text-foreground font-mono">
                        ₹{(item.value / 100000).toFixed(2)}L
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Advice Callout */}
          <div className="p-4 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 text-xs space-y-1.5">
            <div className="font-extrabold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Placement Cell Salary Advisory
            </div>
            <p className="text-muted-foreground leading-relaxed text-[11px]">
              Companies often quote 4-year cumulative stock grants inside the first-year CTC banner. Always compare offers based on <strong>Annual Guaranteed Base Pay</strong> and <strong>Monthly Net In-Hand</strong> rather than on-paper CTC totals.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
