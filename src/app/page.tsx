import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ArrowRight, CheckCircle2, ShieldCheck, FileSpreadsheet, Building2, Users } from "lucide-react";

export const metadata = {
  title: "PlaceFlow - The Operating System for University Placements",
  description: "PlaceFlow equips Training & Placement cells to coordinate verified recruitment drives, automate eligibility checks, and broadcast selection rounds without spreadsheet errors.",
};

const PERSONAS = [
  {
    role: "Students",
    tagline: "Your entire placement journey in one place.",
    points: [
      "Browse open drives with live eligibility status — no guesswork",
      "Track every interview round: OA, tech, HR, and final offer",
      "Maintain discipline-specific resumes, ATS-optimised per drive",
      "Download and share verified offer letters",
    ],
  },
  {
    role: "Placement Officers",
    tagline: "Run drives at scale. Zero spreadsheets.",
    points: [
      "Create verified drives with auto-eligibility rule enforcement",
      "Freeze CGPA records and enforce disciplinary holds instantly",
      "Generate NIRF 5.2.1 and NAAC Criterion V reports on demand",
      "Broadcast shortlists and announcements to precise cohorts",
    ],
  },
  {
    role: "Super Admins",
    tagline: "Govern the platform across all institutions.",
    points: [
      "Provision fully isolated university workspaces",
      "Define allowed email domains and eligible branches per tenant",
      "Manage all roles across the multi-tenant platform",
      "Monitor system health, audit logs, and access events",
    ],
  },
];

const FEATURES = [
  {
    title: "Instant Eligibility Engine",
    description:
      "Rules evaluate in real time — CGPA thresholds, active backlogs, branch filters, offer upgrade caps. Students see their status before they can even click Apply.",
  },
  {
    title: "NIRF & NAAC Analytics",
    description:
      "One-click accreditation reports: branch-wise offer distribution, median salary percentiles, and audit-ready Excel exports aligned to NIRF 5.2.1 and NAAC Criterion V.",
  },
  {
    title: "Multi-Tenant Workspaces",
    description:
      "Every university gets an isolated subdomain, verified email domain whitelist, and an independent data boundary. Zero crossover between institutions.",
  },
  {
    title: "Live Round Tracking",
    description:
      "Students and officers monitor OA, tech rounds, HR, and final offers in a single pipeline. Shortlist broadcasts update in real time — no email chains.",
  },
  {
    title: "Broadcast & Notifications",
    description:
      "Targeted announcements to precise cohorts via in-app alerts, email, and direct notifications with per-recipient delivery receipts.",
  },
  {
    title: "Secure Academic Records",
    description:
      "CGPA is TPO-locked and cannot be edited by students. Disciplinary holds, offer caps, and encrypted credentials protect institutional integrity.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary/15 selection:text-primary">
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 w-full bg-background/95 border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shadow-2xs select-none">
              P
            </div>
            <span className="font-heading font-bold text-sm tracking-tight text-foreground">
              PlaceFlow
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#who" className="hover:text-foreground transition-colors">Who It&apos;s For</a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:block"
            >
              Sign In
            </Link>
            <Link href="/login">
              <Button size="sm" className="h-8 px-3.5 text-xs font-semibold gap-1.5">
                Get Started <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero ── */}
        <section className="relative pt-16 pb-24 lg:pt-24 lg:pb-32 border-b border-border">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex justify-center mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/8 border border-primary/20 text-[11px] font-mono font-semibold uppercase tracking-widest text-primary">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Campus Placement Infrastructure
              </div>
            </div>

            <div className="text-center space-y-6 max-w-4xl mx-auto">
              <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.08]">
                The operating system <br />
                <span className="text-primary">for university placements.</span>
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                PlaceFlow equips Training &amp; Placement cells to run verified recruitment drives,
                automate eligibility checks, and generate NIRF &amp; NAAC reports —
                without spreadsheet errors.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link href="/login">
                  <Button size="lg" className="h-11 px-7 text-sm font-semibold gap-2 shadow-xs">
                    Enter Placement Workspace <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button variant="outline" size="lg" className="h-11 px-6 text-sm font-medium gap-2">
                    Explore Architecture
                  </Button>
                </a>
              </div>
            </div>

            {/* Clean Proof Metrics Bar */}
            <div className="mt-14 pt-8 border-t border-border grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-2xl font-black tracking-tight text-foreground font-mono">0 ms</div>
                <div className="text-xs text-muted-foreground mt-0.5">Automated Eligibility Check</div>
              </div>
              <div>
                <div className="text-2xl font-black tracking-tight text-foreground font-mono">100%</div>
                <div className="text-xs text-muted-foreground mt-0.5">Multi-Tenant Isolation</div>
              </div>
              <div>
                <div className="text-2xl font-black tracking-tight text-foreground font-mono">Audit-Ready</div>
                <div className="text-xs text-muted-foreground mt-0.5">NIRF &amp; NAAC Reports</div>
              </div>
              <div>
                <div className="text-2xl font-black tracking-tight text-foreground font-mono">Live Roster</div>
                <div className="text-xs text-muted-foreground mt-0.5">Interview Round Gates</div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Who It's For ── */}
        <section id="who" className="py-20 border-b border-border">
          <div className="max-w-5xl mx-auto px-6">
            <div className="mb-12">
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-3">
                Three portals. One platform.
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground tracking-tight max-w-xl">
                Built for everyone involved in campus hiring.
              </h2>
            </div>

            <div className="space-y-0">
              {PERSONAS.map((persona) => (
                <div key={persona.role} className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6 md:gap-16 py-8 border-t border-border first:border-t-0">
                  <div className="space-y-1">
                    <div className="text-base font-bold text-foreground tracking-tight">
                      {persona.role}
                    </div>
                    <div className="text-xs text-muted-foreground leading-relaxed">
                      {persona.tagline}
                    </div>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3">
                    {persona.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-sm text-foreground/80">
                        <span className="mt-1.5 shrink-0 w-1.5 h-1.5 rounded-full bg-primary block" />
                        <span className="leading-relaxed">{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section id="features" className="py-20 border-b border-border bg-muted/20">
          <div className="max-w-5xl mx-auto px-6">
            <div className="mb-12">
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-3">
                Platform capabilities
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground tracking-tight max-w-xl">
                Everything a placement cell needs.
              </h2>
              <p className="mt-2 text-sm text-muted-foreground max-w-lg leading-relaxed">
                Engineered for the operational realities of Indian universities —
                not retrofitted spreadsheet tooling.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {FEATURES.map((f) => (
                <div key={f.title} className="p-6 rounded-2xl bg-card border border-border space-y-2">
                  <div className="text-sm font-bold text-foreground tracking-tight flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    {f.title}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {f.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="py-20 lg:py-28">
          <div className="max-w-3xl mx-auto px-6 text-center space-y-5">
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              Institutional Access
            </div>

            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground tracking-tight leading-snug">
              Your placement workspace is ready.
            </h2>

            <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
              Sign in with your university credentials to access open drives,
              track interview rounds, or manage your institutional placement desk.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link href="/login">
                <Button size="lg" className="h-11 px-8 text-sm font-semibold gap-2 shadow-xs">
                  Enter Placement Portal <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-xs">
            <div className="space-y-3">
              <div className="font-semibold text-foreground text-xs uppercase tracking-wider">Product</div>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link href="/login" className="hover:text-foreground transition-colors">Student Portal</Link></li>
                <li><Link href="/login" className="hover:text-foreground transition-colors">TPO Dashboard</Link></li>
                <li><Link href="/login" className="hover:text-foreground transition-colors">Super Admin</Link></li>
              </ul>
            </div>
            <div className="space-y-3">
              <div className="font-semibold text-foreground text-xs uppercase tracking-wider">Features</div>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground transition-colors">Eligibility Engine</a></li>
                <li><a href="#features" className="hover:text-foreground transition-colors">NIRF / NAAC Reports</a></li>
                <li><a href="#features" className="hover:text-foreground transition-colors">Round Tracking</a></li>
              </ul>
            </div>
            <div className="space-y-3">
              <div className="font-semibold text-foreground text-xs uppercase tracking-wider">Compliance</div>
              <ul className="space-y-2 text-muted-foreground">
                <li><span>Multi-Tenant Isolation</span></li>
                <li><span>CGPA Lock &amp; Audit Logs</span></li>
                <li><span>Argon2id Credential Hashing</span></li>
              </ul>
            </div>
            <div className="space-y-3">
              <div className="font-semibold text-foreground text-xs uppercase tracking-wider">Platform</div>
              <div className="text-muted-foreground leading-relaxed">
                Built on Next.js, PostgreSQL, and Prisma ORM with strict multi-tenant isolation.
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-muted-foreground">
            <div>© {new Date().getFullYear()} PlaceFlow. All university data strictly isolated.</div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block" />
              <span>Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
