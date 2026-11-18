import Link from "next/link";
import { Compass, Briefcase, Home, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 sm:p-6 text-center select-none">
      {/* Background ambient decorative shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl -z-10" />
      </div>

      <div className="max-w-md w-full space-y-6 animate-in fade-in-50 zoom-in-95 duration-300">
        {/* Animated Badge Icon */}
        <div className="w-20 h-20 rounded-3xl bg-primary/10 border-2 border-primary/20 text-primary mx-auto flex items-center justify-center shadow-lg shadow-primary/15">
          <Compass className="w-10 h-10 animate-spin" style={{ animationDuration: "12s" }} />
        </div>

        {/* Text Heading & Friendly Copy */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25">
            Error 404 • Page Not Found
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-foreground tracking-tight">
            Lost in the Campus Hallways?
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The page or placement drive you&apos;re looking for might have been archived, moved, or doesn&apos;t exist. Let&apos;s get you back on track!
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link href="/student" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto h-11 px-5 rounded-xl font-bold text-xs gap-2 shadow-md shadow-primary/25">
              <Home className="w-4 h-4" /> Go to Dashboard
            </Button>
          </Link>
          <Link href="/student/drives" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto h-11 px-5 rounded-xl font-bold text-xs gap-2">
              <Briefcase className="w-4 h-4" /> Explore Drives <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>

        {/* Quick Footer hint */}
        <div className="pt-6 border-t border-border/60 text-xs text-muted-foreground">
          Need assistance? Contact your{" "}
          <Link href="/student/enquiries" className="text-primary font-semibold hover:underline">
            Campus Placement Cell
          </Link>
          .
        </div>
      </div>
    </div>
  );
}
