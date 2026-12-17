import Link from "next/link";
import Icon from "@/components/ui/Icon";

const BASE =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed";

// Class strings are taken from the Stitch designs.
export const buttonVariants = {
  primary: "px-4 py-2 min-h-11 rounded bg-primary text-on-primary text-label-lg shadow-sm hover:opacity-95",
  "primary-md": "px-4 py-2 min-h-10 rounded bg-primary text-on-primary text-label-md hover:opacity-95",
  "primary-sm": "px-3.5 py-2 min-h-10 rounded bg-primary text-on-primary text-label-md hover:opacity-95",
  "action-primary": "px-3.5 py-2 min-h-[44px] rounded bg-primary text-on-primary text-label-lg shadow-sm hover:opacity-95",
  "action-outline":
    "px-3.5 py-2 min-h-[44px] rounded border border-light-outline-strong bg-light-surface text-light-on-surface text-label-lg hover:bg-light-surface-subtle",
  "primary-lg": "px-5 py-2.5 min-h-11 rounded bg-primary text-on-primary text-label-lg shadow-sm hover:opacity-95",
  soft: "px-4 py-2.5 min-h-11 rounded bg-primary-light text-on-primary-light text-label-lg hover:opacity-95",
  outline:
    "px-4 py-2 min-h-11 rounded border border-light-outline-strong bg-light-surface text-label-lg text-light-on-surface hover:bg-light-surface-subtle",
  "outline-md":
    "px-4 py-2.5 min-h-11 rounded border border-light-outline-strong bg-light-surface text-label-lg text-light-on-surface hover:bg-light-surface-subtle",
  "outline-sm":
    "px-3.5 py-2 min-h-10 rounded border border-light-outline-strong bg-light-surface text-label-md text-light-on-surface hover:bg-light-surface-subtle",
  danger: "px-4 py-2 min-h-11 rounded bg-danger text-on-danger text-label-lg hover:opacity-95",
  "danger-sm": "px-3.5 py-2 min-h-10 rounded bg-danger text-on-danger text-label-md hover:opacity-95",
  "danger-outline":
    "px-4 py-2 min-h-11 rounded border border-danger text-danger bg-light-surface text-label-lg hover:bg-danger-container",
  ai: "px-3.5 py-2 min-h-[44px] rounded bg-ai-surface text-on-ai-surface border border-ai-border text-label-lg hover:bg-info-container",
  ghost:
    "px-3 py-2 min-h-10 rounded text-light-on-surface-subtle text-label-md hover:bg-light-surface-subtle hover:text-light-on-surface",
};

/**
 * Visual button. Renders a Next <Link> when `href` is set, otherwise a
 * <button type="button"> (pass type="submit" for form submit buttons).
 */
export default function Button({
  variant = "primary",
  icon,
  iconClassName = "w-4 h-4",
  href,
  className = "",
  children,
  ...props
}) {
  const classes = `${BASE} ${buttonVariants[variant] ?? variant} ${className}`.trim();
  const content = (
    <>
      {icon ? <Icon name={icon} className={iconClassName} /> : null}
      {children != null ? <span>{children}</span> : null}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} {...props}>
      {content}
    </button>
  );
}
