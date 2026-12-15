/** In-page heading row (below the sticky top bar). */
export default function PageHeader({ title, description, actions, as: Tag = "h2", className = "" }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-gutter-sm ${className}`.trim()}>
      <div>
        <Tag className="font-headline text-headline-md text-light-on-surface">{title}</Tag>
        {description ? <p className="text-body-md text-light-on-surface-subtle">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-gutter-sm">{actions}</div> : null}
    </div>
  );
}
