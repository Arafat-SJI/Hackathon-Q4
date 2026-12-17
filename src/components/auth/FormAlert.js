import Icon from "@/components/ui/Icon";

// Inline form feedback using the existing status tokens.
export default function FormAlert({ tone = "danger", icon, children }) {
  if (!children) return null;
  const isDanger = tone === "danger";
  return (
    <div
      role={isDanger ? "alert" : "status"}
      className={
        isDanger
          ? "p-3 rounded-md bg-danger-container border border-danger/20 text-danger text-body-md flex items-center gap-2"
          : "p-3 rounded-md bg-success-container border border-success/20 text-on-success-container text-body-md flex items-center gap-2"
      }
    >
      <Icon name={icon ?? (isDanger ? "alert-circle" : "mail-check")} className="w-4 h-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
