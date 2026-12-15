import SpotlightCard from "@/components/reactbits/SpotlightCard";

const SURFACES = {
  default: { surface: "var(--color-light-surface)", border: "var(--color-light-outline)", glow: "#0f766e" },
  ai: { surface: "var(--color-ai-surface)", border: "var(--color-ai-border)", glow: "#2563eb" },
  background: { surface: "var(--color-light-background)", border: "var(--color-light-outline)", glow: "#0f766e" },
};

/**
 * React Bits SpotlightCard dressed with the clinic tokens: a light surface,
 * 1px outline and a soft teal spotlight that follows the pointer.
 */
export default function SpotCard({ tone = "default", className = "", children }) {
  const t = SURFACES[tone];
  return (
    <SpotlightCard
      theme="light"
      spotlightColor={t.glow}
      intensity={0.12}
      spotlightSize={320}
      className={`rounded-lg ${className}`}
      style={{
        "--spotlight-card-surface": t.surface,
        "--spotlight-card-border": t.border,
        "--spotlight-card-shadow": tone === "ai" ? "none" : "0 1px 2px rgba(15, 23, 42, 0.06)",
      }}
    >
      {children}
    </SpotlightCard>
  );
}
