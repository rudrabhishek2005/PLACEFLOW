"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ArrowRight } from "lucide-react";

// ─── Animated letter-reveal hook ────────────────────────────────────────────
function useRevealOnScroll(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

// ─── Letter-by-letter animated text ─────────────────────────────────────────
function AnimatedText({
  text,
  className = "",
  delay = 0,
  visible,
  tag: Tag = "span",
}: {
  text: string;
  className?: string;
  delay?: number;
  visible: boolean;
  tag?: "span" | "h1" | "h2" | "h3" | "p";
}) {
  return (
    <Tag className={className} aria-label={text}>
      {text.split("").map((char, i) => (
        <span
          key={i}
          className="inline-block transition-all duration-300"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(12px)",
            transitionDelay: visible ? `${delay + i * 18}ms` : "0ms",
          }}
          aria-hidden
        >
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </Tag>
  );
}

// ─── Fade-up block ────────────────────────────────────────────────────────────
function FadeUp({
  children,
  delay = 0,
  visible,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  visible: boolean;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(20px)",
        transition: `opacity 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Home() {
  const [heroVisible, setHeroVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setHeroVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const whoSection = useRevealOnScroll(0.1);
  const featuresSection = useRevealOnScroll(0.1);
  const cta = useRevealOnScroll(0.2);

  const personas = [
    {
      role: "Students",
      tagline: "Your entire placement journey in one place.",
      points: [
        "Browse open drives with live eligibility status — no guesswork",
        "Track every interview round: OA, tech, HR, and final offer",
        "Maintain discipline-specific resumes, ATS-optimised per drive",
        "Download and share cryptographically verified offer letters",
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

  const featureList = [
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
        "Targeted announcements to precise cohorts via in-app alerts, email, and optional WhatsApp Business — with per-recipient delivery receipts.",
    },
    {
      title: "Secure Academic Records",
      description:
        "CGPA is TPO-locked and cannot be edited by students. Disciplinary holds, offer hoarding caps, and Argon2id-hashed credentials protect institutional integrity.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary/15 selection:text-primary">

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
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
        <section className="relative pt-20 pb-28 lg:pt-28 lg:pb-36 overflow-hidden border-b border-border">
          {/* Subtle grid */}
          <div
            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(var(--border) 1px, transparent 1px),
                linear-gradient(90deg, var(--border) 1px, transparent 1px)
              `,
              backgroundSize: "48px 48px",
            }}
          />
          {/* Radial glow */}
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] pointer-events-none"
            style={{
              background: "radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.07) 0%, transparent 70%)",
            }}
          />

          <div className="relative max-w-5xl mx-auto px-6">
            <FadeUp visible={heroVisible} delay={0}>
              <div className="flex justify-center mb-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/8 border border-primary/20 text-[11px] font-mono font-semibold uppercase tracking-widest text-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Campus Placement Infrastructure
                </div>
              </div>
            </FadeUp>

            <div className="text-center space-y-6 max-w-4xl mx-auto">
              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[64px] xl:text-7xl font-bold tracking-tight text-foreground leading-[1.04]">
                <AnimatedText
                  text="The operating system"
                  visible={heroVisible}
                  delay={120}
                  className="block"
                />
                <AnimatedText
                  text="for university placements."
                  visible={heroVisible}
                  delay={480}
                  className="block text-primary"
                />
              </h1>

              <FadeUp visible={heroVisible} delay={900}>
                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                  PlaceFlow equips Training &amp; Placement cells to run verified drives,
                  automate eligibility checks, and generate NIRF &amp; NAAC reports —
                  without touching a spreadsheet.
                </p>
              </FadeUp>

              <FadeUp visible={heroVisible} delay={1100}>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <Link href="/login">
                    <Button size="lg" className="h-11 px-7 text-sm font-semibold gap-2 shadow-sm">
                      Enter Your Workspace <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <a href="#features">
                    <Button variant="outline" size="lg" className="h-11 px-6 text-sm font-medium gap-2">
                      Explore Features
                    </Button>
                  </a>
                </div>
              </FadeUp>
            </div>
          </div>
        </section>

        {/* ── Who It's For ── */}
        <section id="who" className="py-20 border-b border-border">
          <div ref={whoSection.ref} className="max-w-5xl mx-auto px-6">
            <FadeUp visible={whoSection.visible} delay={0}>
              <div className="mb-14">
                <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-4">
                  Three portals. One platform.
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground tracking-tight max-w-xl">
                  Built for everyone involved in campus hiring.
                </h2>
              </div>
            </FadeUp>

            <div className="space-y-0">
              {personas.map((persona, i) => (
                <FadeUp key={persona.role} visible={whoSection.visible} delay={i * 120}>
                  <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 md:gap-16 py-10 border-t border-border first:border-t-0">
                    {/* Left — role label */}
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-foreground tracking-tight">
                        {persona.role}
                      </div>
                      <div className="text-xs text-muted-foreground leading-relaxed">
                        {persona.tagline}
                      </div>
                    </div>

                    {/* Right — feature list */}
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3">
                      {persona.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-3 text-sm text-foreground/75">
                          <span className="mt-[5px] shrink-0 w-px h-3 bg-primary block" />
                          <span className="leading-relaxed">{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </FadeUp>
              ))}
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section id="features" className="py-20 border-b border-border bg-muted/20">
          <div ref={featuresSection.ref} className="max-w-5xl mx-auto px-6">
            <FadeUp visible={featuresSection.visible} delay={0}>
              <div className="mb-14">
                <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-4">
                  Platform capabilities
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground tracking-tight max-w-xl">
                  <AnimatedText
                    text="Everything a placement cell needs."
                    visible={featuresSection.visible}
                    delay={80}
                  />
                </h2>
                <p className="mt-3 text-sm text-muted-foreground max-w-lg leading-relaxed">
                  Engineered for the operational realities of large Indian universities —
                  not retrofitted spreadsheet tooling.
                </p>
              </div>
            </FadeUp>

            {/* Table-style feature list */}
            <div className="space-y-0">
              {featureList.map((f, i) => (
                <FadeUp key={f.title} visible={featuresSection.visible} delay={80 + i * 60}>
                  <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 md:gap-16 py-7 border-t border-border">
                    <div className="text-sm font-semibold text-foreground tracking-tight">
                      {f.title}
                    </div>
                    <div className="text-sm text-muted-foreground leading-relaxed">
                      {f.description}
                    </div>
                  </div>
                </FadeUp>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="py-24 lg:py-32">
          <div ref={cta.ref} className="max-w-3xl mx-auto px-6 text-center space-y-6">
            <FadeUp visible={cta.visible} delay={0}>
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                Ready to begin?
              </div>
            </FadeUp>

            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground tracking-tight leading-snug">
              <AnimatedText
                text="Your placement workspace"
                visible={cta.visible}
                delay={80}
                className="block"
              />
              <AnimatedText
                text="is waiting."
                visible={cta.visible}
                delay={560}
                className="block text-primary"
              />
            </h2>

            <FadeUp visible={cta.visible} delay={900}>
              <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                Sign in with your university credentials to access open drives,
                track interview rounds, or manage your institutional placement desk.
              </p>
            </FadeUp>

            <FadeUp visible={cta.visible} delay={1050}>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link href="/login">
                  <Button size="lg" className="h-11 px-8 text-sm font-semibold gap-2 shadow-sm">
                    Enter Placement Portal <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </FadeUp>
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
                Built on Next.js, PostgreSQL, and Prisma ORM. Deployed on AWS Amplify with multi-region data isolation.
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-muted-foreground">
            <div>© {new Date().getFullYear()} PlaceFlow Inc. All university data strictly isolated.</div>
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
