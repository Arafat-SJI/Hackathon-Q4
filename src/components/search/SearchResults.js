import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import { searchResults, searchSummary } from "@/data/global";
import { getPatient } from "@/data/patients";

/** Cross-patient memory search results (Stitch screen 23). */
export default function SearchResults() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-5xl w-full mx-auto flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-1 text-caption text-light-on-surface-subtle">
        <span>{searchSummary.count}</span>
        <span>Recent: {searchSummary.recent.map((r) => `\u201C${r}\u201D`).join(", ")}</span>
      </div>

      {searchResults.map((group) => {
        const patient = getPatient(group.patientId);
        return (
          <section
            key={group.patientId}
            className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline pb-2">
              <div className="flex items-center gap-2.5">
                <Avatar person={patient} size="xs" />
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface">{patient.name}</h2>
                  <p className="font-mono text-mono-sm text-light-on-surface-subtle">{patient.code}</p>
                </div>
              </div>
              <Link href={`/patients/${patient.id}/memory`} className="text-label-md text-primary hover:underline">
                Open Memory Panel
              </Link>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {group.items.map((item) => (
                <div
                  key={item.category}
                  className="p-3 rounded-md bg-light-background border border-light-outline flex flex-col gap-1"
                >
                  <div className="flex items-center gap-2">
                    <Badge tone={item.tone} size="sm">
                      {item.category}
                    </Badge>
                    <Badge tone="success" size="sm">
                      Verified
                    </Badge>
                  </div>
                  <p className="text-body-md text-light-on-surface">
                    {item.parts.map((p, i) =>
                      typeof p === "string" ? (
                        p
                      ) : (
                        <mark key={i} className="bg-primary-light text-on-primary-light px-1 rounded">
                          {p.hit}
                        </mark>
                      ),
                    )}
                  </p>
                  <span className="text-caption text-light-on-surface-subtle">{item.source}</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
