import { queryOptions, useQuery } from "@tanstack/react-query";
import { getPublicSite } from "@/lib/site.functions";
import logo from "@/assets/majd-logo.png.asset.json";

export const siteQuery = queryOptions({ queryKey: ["site"], queryFn: () => getPublicSite(), staleTime: 5 * 60 * 1000 });

/** School name + logo (falls back to the original logo). */
export function useBranding() {
  const { data } = useQuery(siteQuery);
  return { schoolName: data?.schoolName ?? "Majd International School", logoUrl: data?.logoUrl ?? logo.url, site: data };
}
