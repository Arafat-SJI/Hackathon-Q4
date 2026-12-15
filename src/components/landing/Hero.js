import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/ui/Icon";
import RotatingWord from "@/components/landing/RotatingWord";
import TiltedCard from "@/components/landing/TiltedCard";

const CITE = "inline-flex items-center px-1.5 py-0.5 rounded bg-accent text-on-accent font-mono text-mono-sm";

/** Dark hero with aurora blobs, split headline and the tilted Copilot mockup. */
export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-hero-dark text-on-hero-dark py-section lg:py-20 px-gutter-md lg:px-gutter-xl">
      <div className="hidden md:block absolute inset-0 pointer-events-none overflow-hidden">
        <div className="aurora-blob absolute -top-24 -left-24 w-[520px] h-[520px] rounded-full bg-primary/30 blur-3xl" />
        <div
          className="aurora-blob absolute top-12 right-0 w-[460px] h-[460px] rounded-full bg-cyan-accent/20 blur-3xl"
          style={{ animationDelay: "-4s" }}
        />
        <div
          className="aurora-blob absolute -bottom-32 left-1/3 w-[500px] h-[500px] rounded-full bg-accent/20 blur-3xl"
          style={{ animationDelay: "-8s" }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="inline-flex items-center gap-gutter-sm self-start px-3 py-1.5 rounded-full bg-dark-surface-subtle border border-dark-outline-strong">
            <Icon name="sparkles" className="w-3.5 h-3.5 text-cyan-accent" />
            <span className="text-label-sm text-on-hero-dark">Hackathon Q4 · Context Engineering &amp; Persistent Memory</span>
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-hero-dark text-balance">
            <span className="split-word">Stop rebuilding</span>{" "}
            <span className="split-word text-cyan-accent" style={{ animationDelay: "80ms" }}>
              patient memory
            </span>{" "}
            <span className="split-word" style={{ animationDelay: "160ms" }}>
              at every visit.
            </span>
          </h1>
          <p className="text-body-lg text-hero-dark-muted max-w-prose text-pretty">
            Clinic Decision Memory captures <RotatingWord /> from visit notes, and checks that memory{" "}
            <span className="text-on-hero-dark font-medium">before every AI answer</span>.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-xs">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-gutter-sm px-6 py-3.5 min-h-[48px] rounded bg-primary text-on-primary text-label-lg shadow-lg hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-accent"
            >
              <span>Open the app</span>
              <Icon name="arrow-right" className="w-4 h-4" />
            </Link>
            <a
              href="#demo-proof"
              className="inline-flex items-center justify-center gap-gutter-sm px-6 py-3.5 min-h-[48px] rounded bg-dark-surface-subtle text-on-hero-dark border border-dark-outline-strong text-label-lg hover:bg-dark-surface"
            >
              <Icon name="play-circle" className="w-4 h-4 text-cyan-accent" />
              <span>Watch demo</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <TiltedCard className="bg-dark-surface/90 backdrop-blur-md border border-dark-outline-strong rounded-xl p-gutter-lg shadow-2xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm border-b border-dark-outline pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <Image
                  src="/images/avatar-ayesha.jpg"
                  alt="Ayesha Rahman"
                  width={72}
                  height={72}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div>
                  <p className="text-label-lg text-on-hero-dark">Ayesha Rahman</p>
                  <p className="font-mono text-mono-sm text-hero-dark-muted">P-0012 · 34 y/o Female</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cat-allergy-bg text-cat-allergy-text text-label-sm">
                <Icon name="alert-triangle" className="w-3.5 h-3.5" />
                Allergy: Penicillin
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs px-3 py-2 rounded bg-primary/20 border border-primary/40 text-primary-light text-label-sm">
              <Icon name="shield-check" className="w-4 h-4 text-cyan-accent shrink-0" />
              <span>Memory checked before answering · 4 verified items retrieved</span>
            </div>
            <div className="self-end max-w-[85%] px-4 py-2.5 rounded-lg bg-primary text-on-primary text-body-md">
              Why was Ayesha&apos;s antibiotic changed?
            </div>
            <div className="bg-ai-surface border border-ai-border rounded-lg p-gutter-md flex flex-col gap-gutter-sm text-on-ai-surface">
              <div className="flex items-center gap-1.5 text-accent text-label-sm">
                <Icon name="sparkles" className="w-4 h-4" />
                <span>Copilot · Session B Recall</span>
              </div>
              <p className="text-body-md">
                Dr. Karim switched Ayesha from Amoxicillin to Azithromycin <span className={CITE}>[M1]</span> because of
                a documented Penicillin allergy causing a rash in 2024 <span className={CITE}>[M2]</span>.
              </p>
              <div className="flex flex-wrap gap-gutter-xs pt-1">
                <span className="px-2 py-0.5 rounded-full bg-cat-decision-bg text-cat-decision-text text-label-sm">
                  [M1] Decision · Verified
                </span>
                <span className="px-2 py-0.5 rounded-full bg-cat-allergy-bg text-cat-allergy-text text-label-sm">
                  [M2] Allergy · Verified
                </span>
              </div>
            </div>
          </TiltedCard>
        </div>
      </div>
    </section>
  );
}
