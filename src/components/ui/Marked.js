import { Fragment } from "react";

const MARKS = {
  allergy: "bg-cat-allergy-bg text-cat-allergy-text",
  medication: "bg-cat-medication-bg text-cat-medication-text",
  decision: "bg-cat-decision-bg text-cat-decision-text",
  reason: "bg-cat-reason-bg text-cat-reason-text",
  followup: "bg-cat-followup-bg text-cat-followup-text",
  owner: "bg-cat-owner-bg text-cat-owner-text",
  context: "bg-cat-context-bg text-cat-context-text",
};

/**
 * Renders note text where fact fragments are highlighted by category.
 * `segments` is an array of strings and `{ mark, text }` objects.
 */
export default function Marked({ segments, className = "px-1.5 py-0.5 rounded font-medium" }) {
  return segments.map((s, i) =>
    typeof s === "string" ? (
      <Fragment key={i}>{s}</Fragment>
    ) : (
      <mark key={i} className={`${MARKS[s.mark]} ${className}`}>
        {s.text}
      </mark>
    ),
  );
}
