const TONES = {
  neutral: "bg-light-surface-subtle text-light-on-surface-subtle",
  success: "bg-success-container text-on-success-container",
  warning: "bg-warning-container text-on-warning-container",
  danger: "bg-danger-container text-on-danger-container",
  info: "bg-info-container text-on-info-container",
  primary: "bg-primary-light text-on-primary-light",
  accent: "bg-accent text-on-accent",
  surface: "bg-light-surface text-danger",
  // Memory categories
  allergy: "bg-cat-allergy-bg text-cat-allergy-text",
  medication: "bg-cat-medication-bg text-cat-medication-text",
  decision: "bg-cat-decision-bg text-cat-decision-text",
  reason: "bg-cat-reason-bg text-cat-reason-text",
  followup: "bg-cat-followup-bg text-cat-followup-text",
  owner: "bg-cat-owner-bg text-cat-owner-text",
  context: "bg-cat-context-bg text-cat-context-text",
};

/** Rounded pill used for status, category and counts. */
export default function Badge({ tone = "neutral", size = "md", className = "", children }) {
  const pad = size === "sm" ? "px-2 py-0.5" : "px-2.5 py-0.5";
  return (
    <span className={`${pad} rounded-full ${TONES[tone] ?? TONES.neutral} text-label-sm ${className}`.trim()}>
      {children}
    </span>
  );
}

export { TONES as badgeTones };
