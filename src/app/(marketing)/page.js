import Hero from "@/components/landing/Hero";
import LandingNav from "@/components/landing/LandingNav";
import { DemoProof, Features, HowItWorks, LandingFooter, ProblemSection } from "@/components/landing/LandingSections";

export const metadata = { title: "Clinic Decision Memory — Persistent patient memory for clinics" };

export default function LandingPage() {
  return (
    <div className="flex-1">
      <LandingNav />
      <main>
        <Hero />
        <ProblemSection />
        <HowItWorks />
        <Features />
        <DemoProof />
      </main>
      <LandingFooter />
    </div>
  );
}
