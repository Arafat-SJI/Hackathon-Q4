import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";

const TONES = {
  primary: { badge: "bg-primary-light text-primary", code: "text-primary" },
  danger: { badge: "bg-danger-container text-danger", code: "text-danger" },
};

/** Centered standalone message used by the 404 and access-denied screens. */
export default function StatusPage({
  tone = "primary",
  icon,
  code,
  title,
  children,
  actionHref = "/dashboard",
  actionLabel = "Back to dashboard",
  secondaryHref,
  secondaryLabel,
}) {
  const t = TONES[tone];
  return (
    <main className="flex-1 flex flex-col items-center justify-center p-gutter-md text-center">
      <div className="w-full max-w-md bg-light-surface border border-light-outline rounded-lg p-gutter-xl shadow-sm flex flex-col items-center gap-gutter-md">
        <span className={`w-16 h-16 rounded-full ${t.badge} flex items-center justify-center`}>
          <Icon name={icon} className="w-8 h-8" />
        </span>
        <span className={`font-mono text-mono-sm ${t.code}`}>{code}</span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">{title}</h1>
        <p className="text-body-md text-light-on-surface-subtle">{children}</p>
        <Button variant="primary-lg" icon="arrow-left" href={actionHref}>
          {actionLabel}
        </Button>
        {secondaryHref ? (
          <Button variant="ghost" href={secondaryHref}>
            {secondaryLabel}
          </Button>
        ) : null}
      </div>
    </main>
  );
}
