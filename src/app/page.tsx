import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ArrowRight,
  GraduationCap,
  Building2,
  CheckCircle2,
  Bell,
  FileText,
  ShieldCheck,
  Zap,
  Target,
  Calendar,
  Lock,
  ChevronRight,
} from "lucide-react";

export default function Home() {
  const steps = [
    {
      num: "01",
      title: "Sign In with University ID",
      desc: "Log in using your official campus account. Your branch, batch, and academic profile are already synced.",
      icon: GraduationCap,
      color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    },
    {
      num: "02",
      title: "Check Eligibility in 1 Tap",
      desc: "No guessing required. The platform automatically checks your CGPA and backlog criteria for every open drive.",
      icon: Target,
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    },
    {
      num: "03",
      title: "Track Rounds & Offers",
      desc: "Receive real-time alerts for online assessments, technical rounds, interview schedules, and final selections.",
      icon: Zap,
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    },
  ];

  const features = [
    {
      title: "Smart Eligibility Engine",
      desc: "Instantly checks company criteria against your CGPA, academic history, and department requirements before you apply.",
      icon: CheckCircle2,
      badge: "Automation",
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      title: "Live Round Tracking",
      desc: "Follow your application status from pre-placement talks and aptitude tests to technical interviews and HR rounds.",
      icon: Bell,
      badge: "Real-Time",
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    },
    {
      title: "Multi-Resume Locker",
      desc: "Store multiple resumes tailored for different tracks like Software Engineering, Data, Product, or Core Engineering.",
      icon: FileText,
      badge: "Profile",
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Official Campus Notices",
      desc: "Get all verified schedule updates, venue details, and shortlist releases directly from your college placement office.",
      icon: Calendar,
      badge: "Direct Broadcast",
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      title: "Zero Spam & Verified Data",
      desc: "Every opportunity is posted and approved directly by your university placement team with verified criteria.",
      icon: ShieldCheck,
      badge: "Verified",
      color: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    },
    {
      title: "Secure Campus Workspaces",
      desc: "Multi-tenant architecture ensures each college and university has its own isolated records, policies, and drive rules.",
      icon: Lock,
      badge: "Security",
      color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      {/* Friendly Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-primary/10 via-accent/5 to-transparent blur-3xl opacity-80" />
        <div className="absolute bottom-1/3 -right-20 w-[400px] h-[400px] bg-emerald-500/5 blur-3xl" />
      </div>

      {/* Modern Youthful Navbar */}
      <header className="sticky top-0 z-50 w-full bg-background/85 backdrop-blur-md border-b border-border/60 transition-colors">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-xs transition-transform group-hover:scale-105">
              <img src="/logo.png?v=2" alt="PlaceFlow" className="w-6 h-6 rounded-lg object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg tracking-tight text-foreground leading-tight">
                PlaceFlow
              </span>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Campus Portal
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <Link href="/login" className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2 py-1">
              Sign In
            </Link>
            <Link href="/login">
              <Button size="sm" className="h-10 px-4 rounded-xl font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:scale-[1.02] text-xs sm:text-sm">
                Enter Portal <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-16 pb-16 sm:pt-24 sm:pb-24 px-5 sm:px-8 text-center max-w-4xl mx-auto space-y-8">
          {/* Friendly pill badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 shadow-xs">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Campus placement management made simple</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-foreground leading-[1.12]">
            Your campus placements,{" "}
            <span className="bg-gradient-to-r from-primary via-indigo-600 to-emerald-500 bg-clip-text text-transparent">
              without the chaos.
            </span>
          </h1>

          {/* Subtext */}
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed font-medium">
            Find eligible campus drives, apply in 1 tap, track recruitment rounds in real time, and manage your placement journey in one clean hub.
          </p>

          {/* Single Clear Primary CTA */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto h-12 px-7 rounded-2xl font-bold text-sm bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-[1.02]">
                Go to Placement Portal <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>

          {/* Reassurance pills */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Instant Eligibility Checks
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Live Shortlist Updates
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Official University System
            </span>
          </div>
        </section>

        {/* Realistic Interactive Interface Preview (No Fake Stats / No Fake Logos) */}
        <section className="max-w-5xl mx-auto px-5 sm:px-8 pb-20">
          <div className="rounded-3xl p-4 sm:p-6 bg-card border border-border/80 shadow-xl overflow-hidden space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/60 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                <span className="ml-2 font-mono text-[11px] text-muted-foreground">Student Workspace Preview</span>
              </div>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                ● Live Campus Drive Tracking
              </span>
            </div>

            {/* Preview Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
              <div className="p-4 rounded-2xl bg-background/60 border border-border/70 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">1. Application Phase</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20">Open</span>
                </div>
                <div className="font-bold text-sm text-foreground">Drive Registration</div>
                <p className="text-xs text-muted-foreground">Review job role details, eligibility criteria, and select your tailored resume with 1 tap.</p>
              </div>

              <div className="p-4 rounded-2xl bg-background/60 border border-border/70 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">2. Assessment &amp; Interviews</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 border border-purple-500/20">In Progress</span>
                </div>
                <div className="font-bold text-sm text-foreground">Round Progress</div>
                <p className="text-xs text-muted-foreground">Track test slots, technical interview timings, venue updates, and live round shortlists.</p>
              </div>

              <div className="p-4 rounded-2xl bg-background/60 border border-border/70 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">3. Selection</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">Offer</span>
                </div>
                <div className="font-bold text-sm text-foreground">Final Confirmation</div>
                <p className="text-xs text-muted-foreground">Receive official offer letters, accept selections, and view your placement record.</p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section (3 Clean Steps) */}
        <section className="py-20 bg-muted/30 border-y border-border/60">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-12">
            <div className="text-center space-y-3 max-w-xl mx-auto">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">How PlaceFlow Works</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                Three simple steps to your next opportunity
              </h2>
              <p className="text-sm text-muted-foreground">
                Designed to make campus hiring transparent, fair, and stress-free.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div key={idx} className="p-6 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4 hover:border-primary/40 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-bold ${step.color}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-2xl font-black text-muted-foreground/30">{step.num}</span>
                    </div>
                    <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed font-medium">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Key Features Grid */}
        <section className="py-24 max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Built For Campus Success</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Everything students and placement teams need
            </h2>
            <p className="text-sm text-muted-foreground">
              Built specifically for modern universities handling hundreds of placement drives.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className="p-6 rounded-3xl bg-card border border-border/80 shadow-xs space-y-3.5 hover:border-primary/40 transition-all hover:scale-[1.01]">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${feat.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border/60">
                      {feat.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-foreground">{feat.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed font-medium">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Role Portal Cards */}
        <section className="py-16 bg-muted/20 border-t border-border/60">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Choose your portal to get started
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
              <Link href="/login" className="p-6 rounded-3xl bg-card border border-border/80 hover:border-primary/50 shadow-xs transition-all hover:scale-[1.02] group">
                <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="font-bold text-base text-foreground">Student Portal</div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Apply for drives, upload resumes, track recruitment stages, and check eligibility criteria.
                </p>
              </Link>

              <Link href="/login" className="p-6 rounded-3xl bg-card border border-border/80 hover:border-primary/50 shadow-xs transition-all hover:scale-[1.02] group">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="font-bold text-base text-foreground">Placement Officer (TPO)</div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Post new placement drives, set branch and CGPA filters, schedule rounds, and publish shortlists.
                </p>
              </Link>
            </div>
          </div>
        </section>

        {/* Final CTA Banner */}
        <section className="py-20 max-w-5xl mx-auto px-5 sm:px-8 text-center">
          <div className="rounded-3xl p-8 sm:p-14 bg-gradient-to-br from-primary/10 via-card to-background border border-primary/20 shadow-xl space-y-6">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Ready to start your placement journey?
            </h2>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto">
              Sign in with your university credentials and take control of your career steps today.
            </p>
            <Link href="/login" className="inline-block">
              <Button size="lg" className="h-12 px-8 rounded-2xl font-bold text-sm bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/25 transition-transform hover:scale-105">
                Sign In to PlaceFlow <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Clean Modern Footer */}
      <footer className="border-t border-border/60 py-8 bg-background text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src="/logo.png?v=2" alt="PlaceFlow" className="w-5 h-5 rounded object-contain" />
            <span className="font-bold text-foreground">PlaceFlow</span>
            <span>— Campus Placement Management System</span>
          </div>
          <div className="flex items-center gap-4 text-muted-foreground">
            <Link href="/login" className="hover:text-foreground transition-colors">Sign In</Link>
            <span>•</span>
            <Link href="/reset-password" className="hover:text-foreground transition-colors">Reset Password</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
