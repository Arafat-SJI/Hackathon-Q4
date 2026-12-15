/**
 * Responsive table. From md up it renders a real <table>; below md every row
 * becomes a stacked card (label over value, like the Stitch mobile screens),
 * so nothing scrolls sideways on a phone.
 *
 * columns: [{ key, label, cell?: (row) => node, className?, mobileHidden?: boolean }]
 *   variant "inline": table sits inside a card (dashboard)
 *   variant "boxed":  table is its own bordered surface (patients list)
 */
export default function DataTable({ columns, rows, rowKey = "id", variant = "inline", caption }) {
  const boxed = variant === "boxed";
  const lastIndex = columns.length - 1;

  const render = (col, row) => (col.cell ? col.cell(row) : row[col.key]);

  const th = (i) => (boxed ? "py-3 px-4 font-medium" : `py-2.5 ${i === lastIndex ? "" : "pr-4"} font-medium`);
  const td = (i) => (boxed ? "py-3.5 px-4" : `py-3 ${i === lastIndex ? "" : "pr-4"}`);

  return (
    <>
      <div
        className={`hidden md:block ${
          boxed ? "bg-light-surface border border-light-outline rounded-lg shadow-sm overflow-x-auto" : "overflow-x-auto"
        }`}
      >
        <table className="w-full text-left border-collapse">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr
              className={`border-b border-light-outline text-label-sm text-light-on-surface-subtle ${
                boxed ? "bg-light-surface-subtle/50" : ""
              }`}
            >
              {columns.map((col, i) => (
                <th key={col.key} className={th(i)}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline text-body-md">
            {rows.map((row) => (
              <tr key={row[rowKey]} className="hover:bg-primary-light/20">
                {columns.map((col, i) => (
                  <td key={col.key} className={`${td(i)} ${col.className ?? ""}`.trim()}>
                    {render(col, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="md:hidden flex flex-col gap-gutter-sm">
        {rows.map((row) => (
          <article
            key={row[rowKey]}
            className="bg-light-surface border border-light-outline rounded-lg p-gutter-md shadow-sm flex flex-col gap-2 min-w-0"
          >
            {columns
              .filter((col) => !col.mobileHidden)
              .map((col) => (
                <div key={col.key} className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-label-sm text-light-on-surface-subtle">{col.label}</span>
                  <div className="text-body-md text-light-on-surface break-words">{render(col, row)}</div>
                </div>
              ))}
          </article>
        ))}
      </div>
    </>
  );
}
