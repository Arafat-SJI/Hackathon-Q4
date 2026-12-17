// Form controls styled like the Stitch designs. Uncontrolled inputs (defaultValue /
// defaultChecked) so server-rendered markup is valid without handlers; forms read
// values from FormData on submit.

export const inputClass =
  "w-full min-h-11 px-3 py-2 rounded border border-light-outline-strong bg-light-surface text-body-md text-light-on-surface placeholder:text-light-on-surface-subtle/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none";

/** `error` (optional) shows a validation message under the control. */
export function Field({ label, hint, error, className = "", children }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`.trim()}>
      <span className="text-label-md text-light-on-surface">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="text-caption text-danger">
          {error}
        </span>
      ) : hint ? (
        <span className="text-caption text-light-on-surface-subtle">{hint}</span>
      ) : null}
    </label>
  );
}

export function TextInput({ className = "", mono = false, ...props }) {
  return <input className={`${inputClass} ${mono ? "font-mono text-mono-sm" : ""} ${className}`.trim()} {...props} />;
}

/** options: strings, or { value, label } objects. */
export function Select({ options, className = "", ...props }) {
  return (
    <select className={`${inputClass} ${className}`.trim()} {...props}>
      {options.map((o) =>
        typeof o === "string" ? (
          <option key={o}>{o}</option>
        ) : (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ),
      )}
    </select>
  );
}

export function Textarea({ rows = 3, className = "", ...props }) {
  return <textarea rows={rows} className={`${inputClass} min-h-0 ${className}`.trim()} {...props} />;
}

export function Checkbox({ label, children, className = "", ...props }) {
  return (
    <label className={`flex items-start gap-gutter-sm text-body-md text-light-on-surface ${className}`.trim()}>
      <input type="checkbox" className="mt-0.5 rounded text-primary focus:ring-primary" {...props} />
      <span>{label ?? children}</span>
    </label>
  );
}
