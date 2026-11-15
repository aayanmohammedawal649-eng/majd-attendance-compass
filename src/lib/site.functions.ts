import { createServerFn } from "@tanstack/react-start";
import { BUILTIN_IMAGES, SITE_BUCKET } from "./site-images";

export interface PublicSlide { id: string; title: string; description: string; imageUrl: string | null }
export interface PublicSite { schoolName: string; tagline: string | null; logoUrl: string | null; contactPhone: string | null; contactEmail: string | null; slides: PublicSlide[] }

/**
 * Public homepage data: branding + published slides with viewable image links.
 * school_settings and the private site-media bucket are not readable by anonymous
 * visitors, so this server function reads them with the server client and returns
 * only the fields intended for the public homepage (published slides only).
 */
export const getPublicSite = createServerFn({ method: "GET" }).handler(async (): Promise<PublicSite> => {
  const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
  const [{ data: settings }, { data: slides }] = await Promise.all([
    sb.from("school_settings").select("school_name,tagline,logo_path,contact_phone,contact_email").eq("id", true).maybeSingle(),
    sb.from("site_slides").select("id,title,description,image_path,position").eq("is_published", true).order("position"),
  ]);
  const stored = [settings?.logo_path, ...(slides ?? []).map((s) => s.image_path)].filter((p): p is string => !!p && !BUILTIN_IMAGES[p]);
  const signed: Record<string, string> = {};
  if (stored.length) {
    const { data } = await sb.storage.from(SITE_BUCKET).createSignedUrls(stored, 60 * 60 * 24);
    const serverUrl = process.env["SUPABASE_URL"]!.replace(/\/+$/, "");
    const browserUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.replace(/\/+$/, "");
    for (const d of data ?? []) {
      if (d.path && d.signedUrl) signed[d.path] = browserUrl ? d.signedUrl.replace(serverUrl, browserUrl) : d.signedUrl;
    }
  }
  const url = (p: string | null | undefined) => (p ? BUILTIN_IMAGES[p] ?? signed[p] ?? null : null);
  return {
    schoolName: settings?.school_name ?? "Majd International School",
    tagline: settings?.tagline ?? null,
    logoUrl: url(settings?.logo_path),
    contactPhone: settings?.contact_phone ?? null,
    contactEmail: settings?.contact_email ?? null,
    slides: (slides ?? []).map((s) => ({ id: s.id, title: s.title, description: s.description, imageUrl: url(s.image_path) })),
  };
});
