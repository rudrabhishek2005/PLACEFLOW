import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Briefcase,
  Building2,
  GraduationCap,
  Shield,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BarChart3,
  Users,
  Layers,
  TrendingUp,
  Award,
  Zap,
  Check,
  Globe,
  FileCheck,
  QrCode,
  Flame,
  Star,
  ShieldCheck,
  Clock,
  ChevronRight,
  Compass,
} from "lucide-react";

export default function Home() {
  const hiringCompanies = [
    { name: "Google", role: "Software Engineer", ctc: "45.0 LPA", tag: "Dream", logoBg: "bg-red-500/10 text-red-600" },
    { name: "Microsoft", role: "Cloud Solutions Eng", ctc: "42.5 LPA", tag: "Dream", logoBg: "bg-blue-500/10 text-blue-600" },
    { name: "Amazon", role: "SDE-1 (AWS)", ctc: "38.0 LPA", tag: "Dream", logoBg: "bg-amber-500/10 text-amber-600" },
    { name: "NVIDIA", role: "AI Architecture Intern", ctc: "35.0 LPA", tag: "Core", logoBg: "bg-emerald-500/10 text-emerald-600" },
    { name: "Adobe", role: "Product Developer", ctc: "32.0 LPA", tag: "Product", logoBg: "bg-rose-500/10 text-rose-600" },
    { name: "Zoho", role: "Full Stack Engineer", ctc: "12.5 LPA", tag: "IT Services", logoBg: "bg-yellow-500/10 text-yellow-600" },
    { name: "Cisco", role: "Network Engineer", ctc: "18.0 LPA", tag: "Networking", logoBg: "bg-cyan-500/10 text-cyan-600" },
    { name: "Goldman Sachs", role: "Quantitative Analyst", ctc: "28.0 LPA", tag: "FinTech", logoBg: "bg-indigo-500/10 text-indigo-600" },
  ];

  const highlights = [
    { label: "Placement Success Rate", value: "94.8%", sub: "Across All Engineering Cohorts" },
    { label: "Highest Package Offered", value: "₹45.0 LPA", sub: "Google Cloud SDE Track" },
    { label: "Active Tech Recruiters", value: "250+", sub: "Fortune 500 & Startups" },
    { label: "Instant Auto-Verification", value: "0 ms", sub: "Automated CGPA Rules Engine" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20 selection:text-primary relative overflow-hidden">
      {/* Dynamic Ambient Mesh Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-indigo-500/15 via-purple-500/10 to-transparent blur-[130px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 -right-40 w-96 h-96 bg-cyan-500/10 blur-[130px] pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 -left-40 w-96 h-96 bg-emerald-500/10 blur-[130px] pointer-events-none -z-10" />

      {/* Top Header */}
      <header className="border-b border-border/70 backdrop-blur-xl sticky top-0 z-50 bg-background/80 supports-[backdrop-filter]:bg-background/60 shadow-2xs">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group transition-transform hover:opacity-90">
            <img src="/logo.png?v=2" alt="PlaceFlow Logo" className="w-9 h-9 rounded-xl object-cover shadow-md ring-2 ring-primary/20" />
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text">
                PlaceFlow
              </span>
              <span className="hidden sm:inline-flex text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                Next-Gen SaaS
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-xs font-semibold hover:bg-muted/80 rounded-xl">
                Sign In
              </Button>
            </Link>
            <Link href="/login">
              <Button size="sm" className="text-xs font-bold gap-1.5 shadow-md shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground px-4 rounded-xl transition-all hover:scale-[1.02]">
                Launch Workspaces <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-16 md:pt-24 md:pb-24">
        <div className="max-w-5xl mx-auto px-6 text-center space-y-7 relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/30 shadow-xs backdrop-blur-md animate-in fade-in slide-in-from-bottom-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
            <span>Autonomous Placement &amp; Career Automation Platform</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.12]">
            Transform Campus Hiring into an{" "}
            <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Elevated Experience
            </span>
          </h1>

          {/* Subtext */}
          <p className="text-base sm:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed font-medium">
            Multi-tenant university placement cloud with instant eligibility verification, real-time candidate round tracking, multi-resume library, and live recruitment analytics.
          </p>

          {/* 1-Click Role Direct Launch Cards */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-3xl mx-auto text-left">
            <Link href="/login" className="group p-4 rounded-2xl border border-indigo-500/30 bg-card/90 hover:bg-indigo-500/10 hover:border-indigo-500/60 shadow-sm transition-all hover:scale-[1.02] cursor-pointer">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Building2 className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
              </div>
              <div className="font-bold text-sm text-foreground">Placement Officer (TPO)</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Post drives, schedule rounds &amp; shortlists</div>
            </Link>

            <Link href="/login" className="group p-4 rounded-2xl border border-emerald-500/30 bg-card/90 hover:bg-emerald-500/10 hover:border-emerald-500/60 shadow-sm transition-all hover:scale-[1.02] cursor-pointer">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <GraduationCap className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
              </div>
              <div className="font-bold text-sm text-foreground">Student Portal</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">1-click apply, resumes &amp; offer tracking</div>
            </Link>

            <Link href="/login" className="group p-4 rounded-2xl border border-purple-500/30 bg-card/90 hover:bg-purple-500/10 hover:border-purple-500/60 shadow-sm transition-all hover:scale-[1.02] cursor-pointer">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                  <Shield className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-purple-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
              </div>
              <div className="font-bold text-sm text-foreground">Super Administrator</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Multi-college tenant &amp; user control</div>
            </Link>
          </div>

          {/* Social Proof Trust Badges */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-5 text-xs text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Multi-Tenant Subdomain Isolation
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> PostgreSQL &amp; Prisma Security
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Instant Email &amp; WhatsApp Broadcasts
            </span>
          </div>
        </div>

        {/* Live Placement Metrics Bar */}
        <div className="mt-12 max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {highlights.map((h, i) => (
              <div key={i} className="p-4 rounded-2xl bg-card/80 border border-border/80 shadow-xs backdrop-blur-md text-center space-y-1">
                <div className="text-2xl sm:text-3xl font-black text-foreground bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent">
                  {h.value}
                </div>
                <div className="text-xs font-bold text-foreground">{h.label}</div>
                <div className="text-[10px] text-muted-foreground">{h.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Platform Live Dashboard Showcase Preview */}
        <div className="mt-12 max-w-6xl mx-auto px-6">
          <div className="relative rounded-3xl p-3 sm:p-4 bg-gradient-to-b from-border/80 via-card to-card border border-border shadow-2xl overflow-hidden backdrop-blur-2xl">
            {/* Top Bar of Preview */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-border/70 mb-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                <span className="ml-2 font-mono text-[11px] bg-muted px-2 py-0.5 rounded text-foreground">placeflow.in/student/dashboard</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-bold text-emerald-600">Season 2025-26 Active</span>
              </div>
            </div>

            {/* Mock Dashboard Interior */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-2">
              {/* Left Column: Key Campus Stats */}
              <div className="lg:col-span-4 space-y-3">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-card to-card border border-indigo-500/20 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Highest CTC Secured
                  </div>
                  <div className="text-3xl font-black text-foreground mt-1">₹45.0 LPA</div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" /> Google Cloud SDE Offer
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-card to-card border border-emerald-500/20 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Cohort Placement Rate
                  </div>
                  <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">94.8%</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    1,420 of 1,500 students placed
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/10 via-card to-card border border-purple-500/20 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                    Active Recruiting Drives
                  </div>
                  <div className="text-3xl font-black text-foreground mt-1">42 Live Drives</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Tier-1, Tier-2 &amp; Dream Opportunities
                  </div>
                </div>
              </div>

              {/* Right Column: Live Candidate Hiring Pipeline */}
              <div className="lg:col-span-8 p-5 rounded-2xl bg-card border border-border space-y-4">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm text-foreground flex items-center gap-2">
                    <Flame className="w-4 h-4 text-primary" /> Live Recruitment Drives &amp; Selection Pipeline
                  </div>
                  <span className="text-[11px] text-muted-foreground">Auto-Screening Active</span>
                </div>

                <div className="space-y-2.5">
                  {hiringCompanies.slice(0, 4).map((comp, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-muted/40 border border-border/80 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg ${comp.logoBg} font-bold flex items-center justify-center shrink-0`}>
                          {comp.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-foreground flex items-center gap-1.5">
                            {comp.name}
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-600 font-bold border border-amber-500/30">
                              {comp.tag}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground">{comp.role}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-foreground font-mono bg-secondary px-2.5 py-1 rounded-full border border-border">
                          ₹{comp.ctc}
                        </span>
                        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                          <Check className="w-3 h-3" /> Eligible
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Top Campus Hiring Partners Marquee */}
      <section className="py-12 border-y border-border/60 bg-muted/20">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-6">
          <p className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
            Trusted by Top Recruiters &amp; Global Tech Innovators
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
            {["Google", "Microsoft", "Amazon", "NVIDIA", "Adobe", "Zoho", "Cisco", "Goldman Sachs", "Deloitte", "Oracle"].map((company, i) => (
              <span key={i} className="text-base sm:text-lg font-black tracking-tight text-foreground/70 hover:text-primary transition-colors">
                {company}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section className="py-20 max-w-7xl mx-auto px-6 space-y-12">
        <div className="text-center space-y-2.5 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
            <Zap className="w-3.5 h-3.5" /> High-Performance Architecture
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Engineered for 100% Placement Success</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            A comprehensive suite tailored for campus placement officers, university students, and recruiting managers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 rounded-3xl bg-card border border-border/80 hover:border-indigo-500/50 transition-all shadow-sm glow-card space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-inner">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">Multi-Tenant University Workspaces</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Every college gets dedicated subdomain isolation (e.g. <code>amrita.placeflow.in</code>), custom crest branding, theme colors, and verified academic email domain security.
            </p>
          </div>

          <div className="p-7 rounded-3xl bg-card border border-border/80 hover:border-emerald-500/50 transition-all shadow-sm glow-card space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">Live Auto-Eligibility Engine</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Real-time rules engine instantly evaluates student CGPA, branch, active backlogs, and college offer limits, eliminating thousands of hours of manual verification.
            </p>
          </div>

          <div className="p-7 rounded-3xl bg-card border border-border/80 hover:border-amber-500/50 transition-all shadow-sm glow-card space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">NIRF &amp; NAAC Accreditation Analytics</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Generate 1-click official placement reports with branch-wise offer distribution, median salary percentiles, sector breakdowns, and exportable Excel spreadsheets.
            </p>
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="pb-20 max-w-7xl mx-auto px-6">
        <div className="relative rounded-3xl p-8 sm:p-12 bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-emerald-900/30 border border-primary/30 shadow-2xl text-center space-y-6 overflow-hidden">
          <div className="absolute top-0 right-1/4 w-72 h-72 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-foreground">
            Ready to Modernize Your Campus Placements?
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Join leading universities delivering effortless hiring operations for students and Fortune 500 recruiters.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link href="/login">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-2 px-6 rounded-xl shadow-lg shadow-primary/25">
                Launch PlaceFlow Workspaces <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border mt-auto py-8 text-center text-xs text-muted-foreground bg-background/80">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src="/logo.png?v=2" alt="PlaceFlow" className="w-5 h-5 rounded object-cover" />
            <span className="font-bold text-foreground">PlaceFlow</span>
            <span>— Campus Placement Management SaaS</span>
          </div>
          <p>© 2026 PlaceFlow Inc. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
