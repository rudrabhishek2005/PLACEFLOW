import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  FileSpreadsheet,
  Building2,
  Users,
  Sparkles,
  Award,
  Briefcase,
  GraduationCap,
  TrendingUp,
  Lock,
  ChevronRight,
  FileText,
  MapPin,
  Calendar,
  Check,
  Cpu,
  Flame,
  Zap,
} from "lucide-react";

export const metadata = {
  title: "PlaceFlow - Enterprise Campus Placement & Career Intelligence Platform",
  description:
    "PlaceFlow equips Training & Placement cells to coordinate verified recruitment drives, automate real-time eligibility checks, and empower students to land dream careers without spreadsheet errors.",
};

const STATS = [
  { value: "98.4%", label: "Placement Rate", subtext: "Across participating campuses" },
  { value: "₹48.5 LPA", label: "Highest Package", subtext: "Tier-1 Super Dream offers" },
  { value: "250+", label: "Recruitment Partners", subtext: "MNCs, tech leaders & startups" },
  { value: "0 ms", label: "Eligibility Latency", subtext: "Instant rule verification" },
];

const FEATURED_COMPANIES = [
  { name: "Google", role: "Software Development Engineer", ctc: "₹44.5 LPA", tier: "Super Dream", type: "Product", logo: "G" },
  { name: "Microsoft", role: "Cloud Solution Architect", ctc: "₹42.0 LPA", tier: "Super Dream", type: "Cloud", logo: "M" },
  { name: "Amazon", role: "Applied Scientist / SDE-1", ctc: "₹38.5 LPA", tier: "Super Dream", type: "E-Commerce", logo: "A" },
  { name: "Qualcomm", role: "Hardware & VLSI Design Engineer", ctc: "₹28.0 LPA", tier: "Dream", type: "Semiconductor", logo: "Q" },
  { name: "Cisco", role: "Network Software Engineer", ctc: "₹24.0 LPA", tier: "Dream", type: "Networking", logo: "C" },
  { name: "Deloitte", role: "Technology Consultant", ctc: "₹14.0 LPA", tier: "Core", type: "Consulting", logo: "D" },
];

const PERSONAS = [
  {
    role: "For Students",
    badge: "Career Launchpad",
    icon: GraduationCap,
    tagline: "Your entire campus placement journey, simplified and transparent.",
    points: [
      "Real-Time Eligibility: Instant check against CGPA, active backlogs, and branch criteria before applying.",
      "Live Round Pipeline: Track Online Assessments, Technical Interviews, HR rounds, and final selections in real time.",
      "ATS-Optimized Resumes: Create and tailor role-specific resumes with verified academic marks.",
      "Offer Letter Vault: Instant download of verified offer letters with institutional seal.",
    ],
    cta: "Launch Student Portal",
    href: "/login",
  },
  {
    role: "For Placement Officers (TPO)",
    badge: "Operations Command",
    icon: Briefcase,
    tagline: "Run recruitment season effortlessly at scale. Zero spreadsheets.",
    points: [
      "Automated Drive Coordination: Publish drives with automated CGPA, branch, and backlog gating.",
      "Direct Student Records Editor: Easily update student scores, CGPA, and placement status with one click.",
      "NIRF & NAAC Accreditation: One-click audit-ready Excel reports for NIRF 5.2.1 and NAAC Criterion V.",
      "Attendance & Bulk Selection: Mark attendance via QR or bulk select placed cohorts with auto-unfreeze controls.",
    ],
    cta: "Access TPO Console",
    href: "/login",
  },
  {
    role: "For University Leadership",
    badge: "Institutional Governance",
    icon: ShieldCheck,
    tagline: "Total governance, institutional security, and auditable outcomes.",
    points: [
      "Multi-Tenant Isolation: Complete data boundaries, verified campus email whitelists, and custom branding.",
      "TPO CGPA Lock: Students cannot alter official academic scores; changes require formal verification.",
      "Institutional Placement Analytics: Real-time branch-wise and salary percentile distribution charts.",
      "Enterprise Authentication: Built with Argon2id password hashing, MFA/2FA, and strict role permissions.",
    ],
    cta: "Explore Super Admin",
    href: "/login",
  },
];

const ARCHITECTURE_FEATURES = [
  {
    title: "Instant Eligibility Engine",
    icon: Zap,
    description:
      "Evaluates complex rules instantly: CGPA thresholds, backlog limits, degree & branch compatibility, and dream-offer upgrade policies. Students see exact status before applying.",
  },
  {
    title: "NIRF 5.2.1 & NAAC Analytics",
    icon: FileSpreadsheet,
    description:
      "Generates institutional accreditation tables with branch-wise offer distribution, median CTC percentiles, and auditable Excel sheets aligned with national regulatory standards.",
  },
  {
    title: "Live Round Gatekeeper",
    icon: Award,
    description:
      "Coordinates students through Online Assessments, technical screenings, and partner interviews. Push notifications keep every applicant informed without noisy email threads.",
  },
  {
    title: "Multi-Tenant Campus Workspaces",
    icon: Building2,
    description:
      "Every college operates within an isolated workspace with custom subdomains, distinct institutional branding, and strict email domain validation (e.g. @university.edu).",
  },
  {
    title: "Automated Disciplinary Controls",
    icon: Lock,
    description:
      "Placement officers can freeze unexcused drive absences with scheduled auto-unfreeze timers (24h, 48h, 7d), ensuring compliance with university recruitment codes.",
  },
  {
    title: "Verified Public Resume Links",
    icon: FileText,
    description:
      "Recruiters access secure, stable public resume links and student academic scorecards directly within exported Excel rosters without manual file management.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      {/* ── Sticky Top Navigation ── */}
      <header className="sticky top-0 z-50 w-full glass-surface border-b border-border/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-md group-hover:scale-105 transition-transform">
              P
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-black text-base tracking-tight text-foreground flex items-center gap-1.5">
                PlaceFlow
                <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.2 rounded bg-primary/10 text-primary border border-primary/20">
                  v2.4
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground font-mono hidden sm:block">
                Campus Placement Operating System
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-muted-foreground">
            <a href="#overview" className="hover:text-foreground transition-colors">Overview</a>
            <a href="#drives" className="hover:text-foreground transition-colors">Campus Drives</a>
            <a href="#roles" className="hover:text-foreground transition-colors">Portals &amp; Roles</a>
            <a href="#architecture" className="hover:text-foreground transition-colors">Capabilities</a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors hidden sm:block px-2 py-1"
            >
              Sign In
            </Link>
            <Link href="/login">
              <Button size="sm" className="h-9 px-4 text-xs font-bold gap-1.5 rounded-xl shadow-xs cursor-pointer">
                Launch Portal <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero Section ── */}
        <section id="overview" className="relative pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-border/80 bg-grid-subtle overflow-hidden">
          {/* Subtle Ambient Radial Lighting */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-primary/10 rounded-full blur-[120px] pointer-events-none -z-10" />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold text-primary shadow-xs">
              <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
              <span>The Next-Gen Placement OS for Premier Universities</span>
            </div>

            {/* Headline */}
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground leading-[1.1] max-w-4xl mx-auto">
              Where students land dream careers &amp;{" "}
              <span className="text-gradient-primary">universities run verified drives.</span>
            </h1>

            {/* Subheading */}
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto font-normal">
              PlaceFlow eliminates spreadsheet chaos, automates complex recruitment criteria,
              and empowers students, placement cells, and recruiters with complete transparency.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
              <Link href="/login">
                <Button size="lg" className="h-12 px-7 text-sm font-bold gap-2 rounded-xl shadow-md cursor-pointer hover:scale-[1.02] transition-transform">
                  <GraduationCap className="w-4 h-4" /> Enter Student Portal <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg" className="h-12 px-6 text-sm font-semibold gap-2 rounded-xl border-border bg-card/70 hover:bg-muted shadow-2xs">
                  <Briefcase className="w-4 h-4 text-primary" /> TPO &amp; Admin Console
                </Button>
              </Link>
            </div>

            {/* ── Proof Metrics Ribbon ── */}
            <div className="pt-10 max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4">
              {STATS.map((stat, i) => (
                <div key={i} className="p-4 rounded-2xl bg-card/80 border border-border shadow-xs backdrop-blur-xs">
                  <div className="text-2xl sm:text-3xl font-black text-foreground font-mono tracking-tight text-gradient-primary">
                    {stat.value}
                  </div>
                  <div className="text-xs font-bold text-foreground mt-1">{stat.label}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{stat.subtext}</div>
                </div>
              ))}
            </div>

            {/* ── Live Platform Mockup Window ── */}
            <div className="pt-10 max-w-5xl mx-auto">
              <div className="rounded-2xl border border-border shadow-2xl bg-card overflow-hidden text-left">
                {/* Mockup Window Header */}
                <div className="px-4 py-3 bg-muted/60 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                    <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                    <span className="text-xs font-mono font-medium text-muted-foreground ml-2">
                      PlaceFlow Enterprise • Live Campus Recruiter Feed
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Season Active
                    </span>
                  </div>
                </div>

                {/* Mockup Window Body */}
                <div className="p-5 sm:p-6 space-y-5 bg-card/90">
                  {/* Top Stats Banner inside Mockup */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-muted-foreground font-semibold">Active Eligible Drives</div>
                        <div className="text-xl font-bold font-mono text-primary">18 Companies</div>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                        <Briefcase className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-muted-foreground font-semibold">Student CGPA Verification</div>
                        <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">9.12 / 10.0</div>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-muted-foreground font-semibold">Pipeline Progress</div>
                        <div className="text-xl font-bold font-mono text-foreground">Round 2 • Tech OA</div>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  {/* Sample Live Drive Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {FEATURED_COMPANIES.slice(0, 3).map((comp, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-border bg-background/80 hover:border-primary/50 transition-all space-y-3 shadow-2xs"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary font-black flex items-center justify-center border border-primary/20 text-sm">
                              {comp.logo}
                            </div>
                            <div>
                              <div className="font-bold text-xs text-foreground">{comp.name}</div>
                              <div className="text-[11px] text-muted-foreground truncate max-w-[140px]">{comp.role}</div>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                            {comp.tier}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-border/60">
                          <span className="font-mono font-bold text-primary">{comp.ctc}</span>
                          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Eligible to Apply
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

        {/* ── Featured Campus Recruiter Tiers ── */}
        <section id="drives" className="py-20 border-b border-border bg-muted/20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-primary">
                <Flame className="w-4 h-4" /> Recruitment Partner Spectrum
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
                From Tier-1 Tech Giants to Global Core Leaders
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                PlaceFlow orchestrates recruitment for premier multinational organizations,
                ensuring seamless eligibility verification and instant shortlist coordination.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURED_COMPANIES.map((company, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-card border border-border shadow-xs card-hover-effect space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-muted/80 text-foreground font-black text-base flex items-center justify-center border border-border">
                          {company.logo}
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-foreground">{company.name}</h3>
                          <span className="text-xs text-muted-foreground">{company.type}</span>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                        {company.tier}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-foreground/90">{company.role}</p>
                  </div>

                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-muted-foreground block font-medium">Compensation (CTC)</span>
                      <span className="text-base font-bold font-mono text-primary">{company.ctc}</span>
                    </div>
                    <Link href="/login">
                      <Button size="sm" variant="outline" className="h-8 text-xs font-bold gap-1 rounded-lg">
                        View Role <ChevronRight className="w-3 h-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Tri-Portal Architecture (For Students, TPO, Leadership) ── */}
        <section id="roles" className="py-20 border-b border-border">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-primary">
                <Users className="w-4 h-4" /> Three Dedicated Portals
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
                Engineered for Every Stakeholder
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Whether you are a student tracking interview stages, a TPO coordinating hundreds of candidates,
                or a dean auditing institutional reports, PlaceFlow provides custom-crafted workflows.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {PERSONAS.map((persona, idx) => {
                const Icon = persona.icon;
                return (
                  <div
                    key={idx}
                    className="p-6 rounded-2xl bg-card border border-border shadow-xs card-hover-effect flex flex-col justify-between space-y-6"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                          <Icon className="w-6 h-6" />
                        </div>
                        <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                          {persona.badge}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground">{persona.role}</h3>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{persona.tagline}</p>
                      </div>

                      <ul className="space-y-2.5 pt-2">
                        {persona.points.map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-2.5 text-xs text-foreground/80 leading-relaxed">
                            <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link href={persona.href} className="pt-2">
                      <Button className="w-full h-10 text-xs font-bold rounded-xl gap-1.5 shadow-2xs">
                        {persona.cta} <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Core Platform Capabilities ── */}
        <section id="architecture" className="py-20 border-b border-border bg-muted/20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-primary">
                <Cpu className="w-4 h-4" /> Operational Precision
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
                Deep Capabilities Tailored for Academic Realities
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Engineered specifically for university campus placement operations with high-volume candidates,
                strict regulatory compliance, and multi-round selection pipelines.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {ARCHITECTURE_FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-card border border-border shadow-xs card-hover-effect space-y-2.5"
                  >
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-sm text-foreground">{feat.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{feat.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Ready to Elevate Campus Placement ── */}
        <section className="py-20 lg:py-28 relative overflow-hidden bg-grid-subtle">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-mono font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Next-Gen Placement Architecture
            </div>

            <h2 className="font-heading text-3xl sm:text-5xl font-black text-foreground tracking-tight leading-tight">
              Ready to modernize your campus placement ecosystem?
            </h2>

            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Join leading universities operating on PlaceFlow. Sign in with your institutional credentials
              to begin tracking active recruitment drives.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
              <Link href="/login">
                <Button size="lg" className="h-12 px-8 text-sm font-bold gap-2 rounded-xl shadow-md cursor-pointer hover:scale-[1.02] transition-transform">
                  Enter Placement Portal <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Elevated Modern Footer ── */}
      <footer className="border-t border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 text-xs">
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs">
                  P
                </div>
                <span className="font-heading font-black text-sm text-foreground">PlaceFlow</span>
              </div>
              <p className="text-muted-foreground leading-relaxed max-w-sm text-xs">
                The centralized campus placement operating system powering verified recruitment,
                student eligibility transparency, and institutional accreditation analytics.
              </p>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>All Institutional Services Operational</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-foreground uppercase tracking-wider text-[11px]">Portals</div>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link href="/login" className="hover:text-foreground transition-colors">Student Desk</Link></li>
                <li><Link href="/login" className="hover:text-foreground transition-colors">TPO Console</Link></li>
                <li><Link href="/login" className="hover:text-foreground transition-colors">Super Admin</Link></li>
                <li><Link href="/login" className="hover:text-foreground transition-colors">Recruiter Access</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-foreground uppercase tracking-wider text-[11px]">Features</div>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#drives" className="hover:text-foreground transition-colors">Live Drives</a></li>
                <li><a href="#architecture" className="hover:text-foreground transition-colors">Eligibility Rules</a></li>
                <li><a href="#architecture" className="hover:text-foreground transition-colors">NIRF 5.2.1 Reports</a></li>
                <li><a href="#architecture" className="hover:text-foreground transition-colors">Multi-Tenancy</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-foreground uppercase tracking-wider text-[11px]">Compliance</div>
              <ul className="space-y-2 text-muted-foreground">
                <li><span>Multi-Tenant DB Boundary</span></li>
                <li><span>TPO CGPA Verification Lock</span></li>
                <li><span>Argon2id &amp; 2FA Protection</span></li>
                <li><span>Audit Event Logs</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-muted-foreground">
            <div>© {new Date().getFullYear()} PlaceFlow. All rights reserved. Data strictly isolated per campus.</div>
            <div className="flex items-center gap-4">
              <span className="font-mono">Next.js 16 • Turbopack • Prisma PostgreSQL</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
