import Link from "next/link";
import Aurora from "@/components/reactbits/Aurora";
import Icon from "@/components/ui/Icon";

/**
 * Two-column layout used by sign in and sign up (Stitch screens 02 and 03):
 * dark brand panel with an aurora on the left, form card on the right.
 * The disclaimer lives in the root footer, so it is not repeated here.
 */
export default function AuthSplit({ badge, headline, description, formWidth = "max-w-md", formPadding = "lg:p-section", extraBlob = false, children }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      <section className="lg:col-span-5 bg-hero-dark text-on-hero-dark p-gutter-lg lg:p-section flex flex-col justify-between gap-gutter-lg relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <Aurora
            colorStops={["#0f766e", "#06b6d4", "#2563eb"]}
            amplitude={0.8}
            blend={0.6}
            speed={0.5}
            height={0.55}
            glow={0.5}
            opacity={0.55}
            mouseInteraction={false}
          />
        </div>
        <div className="hidden md:block absolute -top-20 -left-20 w-96 h-96 rounded-full bg-primary/30 blur-3xl pointer-events-none" />
        {extraBlob ? (
          <div className="hidden md:block absolute bottom-0 right-0 w-80 h-80 rounded-full bg-cyan-accent/20 blur-3xl pointer-events-none" />
        ) : null}
        <Link href="/" className="relative flex items-center gap-gutter-sm">
          <span className="w-9 h-9 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center">
            <Icon name="brain-circuit" className="w-5 h-5" />
          </span>
          <span className="font-title text-title-md text-on-hero-dark">Clinic Decision Memory</span>
        </Link>
        <div className="relative flex flex-col gap-gutter-md max-w-md">
          {badge ? (
            <span className="self-start px-3 py-1 rounded-full bg-dark-surface-subtle border border-dark-outline-strong text-label-sm text-cyan-accent">
              {badge}
            </span>
          ) : null}
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-hero-dark text-balance">
            {headline}
          </h1>
          <p className="text-body-lg text-hero-dark-muted">{description}</p>
        </div>
      </section>
      <main className={`lg:col-span-7 flex items-center justify-center p-gutter-md ${formPadding}`}>
        <div
          className={`w-full ${formWidth} bg-light-surface/90 backdrop-blur-md border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
