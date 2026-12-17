import { Suspense } from "react";
import SearchResults from "@/components/search/SearchResults";
import { SearchSkeleton } from "@/components/ui/Skeleton";
import { getPageContext } from "@/lib/auth/page-context";
import { searchClinic, searchSuggestions } from "@/lib/db/search";

export const metadata = { title: "Search · Clinic Decision Memory" };

async function SearchContent({ searchParams }) {
  const search = await searchParams;
  const ctx = await getPageContext();
  const q = typeof search.q === "string" ? search.q : "";
  const category = typeof search.category === "string" ? search.category : "";
  const [result, suggestions] = await Promise.all([searchClinic(ctx, { q, category }), searchSuggestions(ctx)]);
  return <SearchResults result={result} category={result.q ? category : ""} suggestions={suggestions} />;
}

export default function SearchPage({ searchParams }) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}
