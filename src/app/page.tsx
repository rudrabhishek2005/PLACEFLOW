import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  GraduationCap,
  Building2,
  CheckCircle2,
  FileCheck,
  ShieldCheck,
  Layers,
  ChevronRight,
  FileText,
  Clock,
  ArrowUpRight,
  SlidersHorizontal,
  Lock,
  ExternalLink,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary/10 selection:text-primary">
      {/* Precision Top Navigation Bar */}
      <header className="sticky top-0 z-50 w-full bg-background/90 backdrop-blur-xs border-b border-border">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-2xs">
              P
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-bold text-sm tracking-tight text-foreground leading-none">
                PlaceFlow
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">
                Campus OS
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-muted-foreground">
            <a href="#pipeline" className="hover:text-foreground transition-colors">
              Pipeline Ledger
            </a>
            <a href="#eligibility" className="hover:text-foreground transition-colors">
              Eligibility Engine
            </a>
            <a href="#compliance" className="hover:text-foreground transition-colors">
              Audit &amp; Accreditation
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1"
            >
              Sign In
            </Link>
            <Link href="/login">
              <Button size="sm" className="h-8 px-3.5 text-xs font-semibold gap-1.5 shadow-2xs">
                Enter Portal <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Asymmetric Hero Section */}
        <section className="pt-14 pb-20 lg:pt-20 lg:pb-28 border-b border-border">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-start">
              
              {/* Left Column: Authoritative Editorial Statement */}
              <div className="lg:col-span-7 space-y-6 pt-2">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-[11px] font-mono tracking-wider uppercase text-muted-foreground bg-muted border border-border">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                  Institutional Recruitment Infrastructure
                </div>

                <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.08]">
                  The modern operating system for university placements.
                </h1>

                <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                  PlaceFlow equips training &amp; placement cells to coordinate verified recruitment drives,
                  automate branch and backlog eligibility criteria, and broadcast real-time selection rounds
                  without spreadsheet errors.
                </p>

                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link href="/login">
                    <Button size="lg" className="h-11 px-6 text-xs font-semibold gap-2 shadow-2xs">
                      Enter Placement Workspace <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <a href="#pipeline">
                    <Button variant="outline" size="lg" className="h-11 px-5 text-xs font-semibold gap-1.5">
                      Explore Architecture
                    </Button>
                  </a>
                </div>

                {/* Key Technical Guarantees */}
                <div className="pt-6 grid grid-cols-3 gap-4 border-t border-border">
                  <div>
                    <div className="font-mono text-base font-bold text-foreground">0 ms</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Automated Eligibility Check</div>
                  </div>
                  <div>
                    <div className="font-mono text-base font-bold text-foreground">100%</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Multi-Tenant Isolation</div>
                  </div>
                  <div>
                    <div className="font-mono text-base font-bold text-foreground">Audit-Ready</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">NIRF &amp; NAAC Reports</div>
                  </div>
                </div>
              </div>

              {/* Right Column: Architectural Live Placement Ledger Preview */}
              <div id="pipeline" className="lg:col-span-5">
                <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
                  {/* Ledger Card Chrome */}
                  <div className="px-4 py-3 bg-muted/50 border-b border-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="font-mono text-[11px] font-semibold text-foreground">
                        CAMPUS RECRUITMENT LEDGER
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      AUTONOMOUS ENGINE
                    </span>
                  </div>

                  {/* Drive Entry 1 (Active Interview Stage) */}
                  <div className="p-4 border-b border-border space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-foreground">Goldman Sachs</span>
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary text-primary-foreground">
                            DREAM PLUS
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Summer Analyst &bull; Full-Time Technology Track
                        </div>
                      </div>
                      <div className="font-mono text-xs font-bold text-foreground text-right">
                        ₹24.0 LPA
                      </div>
                    </div>

                    {/* Criteria Check Result */}
                    <div className="p-2.5 rounded-lg bg-muted/60 border border-border/80 font-mono text-[11px] space-y-1">
                      <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span>CRITERIA VERIFIED: ELIGIBLE</span>
                        <span>PASS</span>
                      </div>
                      <div className="text-muted-foreground text-[10px]">
                        Cutoff: CGPA &ge; 7.50 &bull; 0 Active Backlogs &bull; CSE / IT / ECE
                      </div>
                    </div>

                    {/* Stage Timeline */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-foreground">Technical Round 2</span>
                        <span className="text-muted-foreground text-[10px]">Shortlist Broadcasted</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        <div className="h-1.5 rounded-xs bg-emerald-600" />
                        <div className="h-1.5 rounded-xs bg-emerald-600" />
                        <div className="h-1.5 rounded-xs bg-foreground" />
                        <div className="h-1.5 rounded-xs bg-muted" />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-muted-foreground">
                        <span>OA Test</span>
                        <span>Tech 1</span>
                        <span className="font-semibold text-foreground">Tech 2</span>
                        <span>Offer</span>
                      </div>
                    </div>
                  </div>

                  {/* Drive Entry 2 (Registration Stage) */}
                  <div className="p-4 bg-background/50 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-foreground">Microsoft</span>
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground border border-border">
                            DREAM
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Software Engineering &bull; Cloud &amp; AI
                        </div>
                      </div>
                      <div className="font-mono text-xs font-bold text-foreground text-right">
                        ₹32.0 LPA
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Eligible to Apply
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        Deadline: 48h Remaining
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Structural Metrics Ribbon */}
        <section className="py-12 border-b border-border bg-card">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 divide-y sm:divide-y-0 sm:divide-x divide-border">
              <div className="space-y-1">
                <div className="font-mono text-xs text-muted-foreground uppercase tracking-wider">01 &bull; Precision</div>
                <div className="font-heading text-lg font-bold text-foreground">Automated Rule Engine</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Eliminates ineligible applications at click-time using direct academic records.
                </p>
              </div>

              <div className="space-y-1 sm:pl-8 pt-6 sm:pt-0">
                <div className="font-mono text-xs text-muted-foreground uppercase tracking-wider">02 &bull; Governance</div>
                <div className="font-heading text-lg font-bold text-foreground">Tier Policy Caps</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Configurable 200% Dream upgrade rules prevent offer hoarding across departments.
                </p>
              </div>

              <div className="space-y-1 lg:pl-8 pt-6 lg:pt-0">
                <div className="font-mono text-xs text-muted-foreground uppercase tracking-wider">03 &bull; Security</div>
                <div className="font-heading text-lg font-bold text-foreground">Argon2id &amp; Audit Logs</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Isolated institutional tenants with zero credential crossover or data leakage.
                </p>
              </div>

              <div className="space-y-1 lg:pl-8 pt-6 lg:pt-0">
                <div className="font-mono text-xs text-muted-foreground uppercase tracking-wider">04 &bull; Reporting</div>
                <div className="font-heading text-lg font-bold text-foreground">Accreditation Exports</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  One-click official reports formatted for NIRF, NAAC, and university governance.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Section 1: The Automated Eligibility Engine */}
        <section id="eligibility" className="py-20 lg:py-24 border-b border-border">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              
              <div className="lg:col-span-6 space-y-5">
                <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  [ VERIFICATION ENGINE ]
                </div>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
                  Stop verifying eligibility by hand in Excel spreadsheets.
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  University placement drives fail when students apply to roles they don&apos;t qualify for.
                  PlaceFlow checks every rule before the student can click apply: active backlogs,
                  history of backlogs, minimum CGPA, gender policies, and department eligibility.
                </p>

                <div className="space-y-3 pt-2 text-xs">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-md bg-muted border border-border flex items-center justify-center text-foreground font-mono font-bold text-[10px] shrink-0 mt-0.5">
                      ✓
                    </div>
                    <div>
                      <strong className="text-foreground">Lock Direct CGPA Editing:</strong> Students cannot alter their CGPA. Adjustments require official mark sheet uploads verified by the TPO.
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-md bg-muted border border-border flex items-center justify-center text-foreground font-mono font-bold text-[10px] shrink-0 mt-0.5">
                      ✓
                    </div>
                    <div>
                      <strong className="text-foreground">Multiple Resumes per Discipline:</strong> Students maintain tailored technical, product, and core engineering resumes in one profile.
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-md bg-muted border border-border flex items-center justify-center text-foreground font-mono font-bold text-[10px] shrink-0 mt-0.5">
                      ✓
                    </div>
                    <div>
                      <strong className="text-foreground">Disciplinary Holds:</strong> Instant student freeze capability to restrict drive visibility for academic or conduct violations.
                    </div>
                  </div>
                </div>
              </div>

              {/* Engine Architecture Simulation Card */}
              <div className="lg:col-span-6">
                <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      RULE EXECUTION SIMULATOR
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                      STATUS: PASS
                    </span>
                  </div>

                  <div className="space-y-2.5 font-mono text-xs">
                    <div className="flex items-center justify-between p-2.5 rounded bg-muted/40 border border-border">
                      <span className="text-muted-foreground">Criterion: Minimum CGPA</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">8.75 &ge; 7.50 [OK]</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-muted/40 border border-border">
                      <span className="text-muted-foreground">Criterion: Active Backlogs</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">0 == 0 [OK]</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-muted/40 border border-border">
                      <span className="text-muted-foreground">Criterion: Eligible Branch</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">CSE &isin; [CSE, ECE] [OK]</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-muted/40 border border-border">
                      <span className="text-muted-foreground">Criterion: Offer Upgrade Tier</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">₹24L &gt; 2.0x ₹8L [OK]</span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs border-t border-border">
                    <span className="text-muted-foreground">System Decision:</span>
                    <span className="font-mono font-bold text-xs text-foreground bg-primary/10 px-2.5 py-1 rounded border border-primary/20">
                      APPLICATION PERMITTED
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Feature Section 2: Audit Readiness & Compliance */}
        <section id="compliance" className="py-20 lg:py-24 border-b border-border bg-card">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              
              <div className="lg:col-span-6 order-2 lg:order-1">
                <div className="rounded-xl border border-border bg-background p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-primary" />
                      <span className="font-mono text-xs font-semibold text-foreground">
                        OFFICIAL PLACEMENT AUDIT LEDGER
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      EXPORT READY
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                      <div className="font-semibold text-foreground">NIRF Metric 5.2.1 Placement Report</div>
                      <div className="text-muted-foreground text-[11px]">
                        Aggregates median CTC, verified offer letters, and department-wise placement percentages.
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                      <div className="font-semibold text-foreground">NAAC Criterion V Student Progression</div>
                      <div className="text-muted-foreground text-[11px]">
                        Verifiable student placement proofs with timestamped recruiter acceptance logs.
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                      <div className="font-semibold text-foreground">Recruiter Engagement Dossier</div>
                      <div className="text-muted-foreground text-[11px]">
                        Complete history of participating corporate recruiters, interview rounds, and selection ratios.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
                <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  [ ACCREDITATION &amp; GOVERNANCE ]
                </div>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
                  Audit-ready institutional records, generated on demand.
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every year, placement officers spend weeks compiling placement reports for NIRF, NAAC,
                  and board reviews. PlaceFlow maintains an immutable record of every student application,
                  round selection, and verified offer letter.
                </p>

                <div className="pt-2">
                  <Link href="/login">
                    <Button size="sm" className="h-9 px-4 text-xs font-semibold gap-1.5 shadow-2xs">
                      Sign In to Review Records <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Action Callout */}
        <section className="py-20 lg:py-24">
          <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Ready to access your campus portal?
            </h2>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
              Log in with your official university credentials to view open placement drives,
              track recruitment rounds, or manage your institutional placement desk.
            </p>
            <div className="pt-2 flex justify-center">
              <Link href="/login">
                <Button size="lg" className="h-11 px-7 text-xs font-semibold gap-2 shadow-xs">
                  Enter Placement Workspace <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Crisp Institutional Footer */}
      <footer className="border-t border-border bg-card text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12 space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="space-y-3">
              <div className="font-mono text-xs font-bold text-foreground uppercase tracking-wider">
                Product
              </div>
              <ul className="space-y-2 text-xs">
                <li><Link href="/login" className="hover:text-foreground">Campus Portal</Link></li>
                <li><a href="#pipeline" className="hover:text-foreground">Recruitment Ledger</a></li>
                <li><a href="#eligibility" className="hover:text-foreground">Eligibility Engine</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono text-xs font-bold text-foreground uppercase tracking-wider">
                Workspaces
              </div>
              <ul className="space-y-2 text-xs">
                <li><Link href="/login" className="hover:text-foreground">Student Desk</Link></li>
                <li><Link href="/login" className="hover:text-foreground">Campus TPO Portal</Link></li>
                <li><Link href="/login" className="hover:text-foreground">System Administration</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono text-xs font-bold text-foreground uppercase tracking-wider">
                Compliance
              </div>
              <ul className="space-y-2 text-xs">
                <li><a href="#compliance" className="hover:text-foreground">NIRF Data Export</a></li>
                <li><a href="#compliance" className="hover:text-foreground">NAAC Criterion V</a></li>
                <li><a href="#compliance" className="hover:text-foreground">Institutional Multi-Tenancy</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono text-xs font-bold text-foreground uppercase tracking-wider">
                Security
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                Multi-tenant architecture powered by PostgreSQL, Prisma ORM, and Argon2id cryptographic hashing.
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
            <div>
              &copy; {new Date().getFullYear()} PlaceFlow Inc. All university data strictly isolated.
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              <span>Production Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
