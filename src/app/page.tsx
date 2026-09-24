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
  ChevronRight,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Header */}
      <header className="border-b border-border/60 backdrop-blur-md sticky top-0 z-50 bg-background/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white font-black text-lg shadow-md">
              P
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-foreground via-foreground/90 to-muted-foreground bg-clip-text">
              PlaceFlow
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-xs">
                Log In
              </Button>
            </Link>
            <Link href="/login">
              <Button size="sm" className="text-xs gap-1.5 shadow-sm">
                Sign In <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 md:pt-28 md:pb-24 border-b border-border/40">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.15),rgba(255,255,255,0))]" />
        
        <div className="max-w-5xl mx-auto px-6 text-center relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 shadow-xs animate-in fade-in slide-in-from-bottom-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            White-Label Campus Placement Management SaaS
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.1]">
            Next-Gen Placement Automation for{" "}
            <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Top Universities
            </span>
          </h1>

          <p className="text-base sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Multi-tenant SaaS with real-time candidate pipelines, automated eligibility screening, bulk cohort onboarding, and accreditation-ready analytics.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Link href="/login">
              <Button size="lg" className="gap-2 shadow-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
                <Building2 className="w-4 h-4" /> Placement Officer Portal
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="gap-2 shadow-xs">
                <GraduationCap className="w-4 h-4 text-emerald-600" /> Student Portal
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="secondary" className="gap-2 shadow-xs">
                <Shield className="w-4 h-4 text-purple-600" /> Super Admin
              </Button>
            </Link>
          </div>

          {/* Social Proof Badges */}
          <div className="pt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Multi-Tenant Subdomain Isolation
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Real PostgreSQL & Prisma Schema
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 1-Click Candidate Pipeline Mover
            </span>
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section className="py-20 max-w-7xl mx-auto px-6 space-y-12">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <h2 className="text-3xl font-extrabold tracking-tight">Engineered for 100% Placement Efficiency</h2>
          <p className="text-sm text-muted-foreground">
            Designed specifically for college placement deans, students, and recruiters.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold">Multi-Tenant University Workspaces</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Every college gets an isolated workspace with custom subdomains (e.g. <code>amrita.placeflow.in</code>), university colors, and verified email domain security.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold">Live Auto-Eligibility Screening</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Automated rules engine verifies candidate CGPA, branch, active backlogs, and quotas in real-time, eliminating manual verification overhead.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold">NAAC & Accreditation Analytics</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Instant visual reporting for branch-wise placement percentages, offer sector breakdowns, package distributions, and 1-click CSV exports.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border mt-auto py-8 text-center text-xs text-muted-foreground">
        <p>© 2026 PlaceFlow. Campus Placement Management SaaS Platform.</p>
      </footer>
    </div>
  );
}
