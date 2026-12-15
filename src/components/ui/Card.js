const VARIANTS = {
  default: "bg-light-surface border border-light-outline rounded-lg shadow-sm",
  ai: "bg-ai-surface border border-ai-border rounded-lg",
  subtle: "bg-light-background border border-light-outline rounded-md",
  warning: "bg-warning-container border border-warning/30 rounded-lg",
  danger: "bg-danger-container border border-danger/30 rounded-lg",
};

const PADDING = {
  none: "",
  sm: "p-3",
  md: "p-gutter-md",
  lg: "p-gutter-lg",
};

/** Surface container. `as` lets you render <section>, <article>, <aside>... */
export default function Card({
  as: Tag = "div",
  variant = "default",
  padding = "lg",
  className = "",
  children,
  ...props
}) {
  return (
    <Tag className={`${VARIANTS[variant]} ${PADDING[padding]} ${className}`.trim()} {...props}>
      {children}
    </Tag>
  );
}

/** Card with the standard "title + link" heading row. */
export function SectionCard({ title, action, children, className = "", variant = "default", icon }) {
  return (
    <Card as="section" variant={variant} className={`flex flex-col gap-gutter-md ${className}`.trim()}>
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-light-on-surface">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  );
}
