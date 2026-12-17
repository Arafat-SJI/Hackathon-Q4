import PatientsList from "@/components/patients/PatientsList";
import { getPageContext } from "@/lib/auth/page-context";
import { listPatients } from "@/lib/db/patients";

export const metadata = { title: "Patients · Clinic Decision Memory" };

const VALID_FILTERS = ["allergies", "review", "overdue"];

export default async function PatientsPage({ searchParams }) {
  const sp = await searchParams;
  const query = typeof sp.q === "string" ? sp.q : "";
  const filters = (typeof sp.filter === "string" ? sp.filter : "").split(",").filter((f) => VALID_FILTERS.includes(f));

  const ctx = await getPageContext();
  const result = await listPatients(ctx, { query, filters, page: sp.page });

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <PatientsList {...result} query={query} filters={filters} />
    </main>
  );
}
