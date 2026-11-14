import slide1 from "@/assets/seed/slide-1.jpg";
import slide2 from "@/assets/seed/slide-2.jpg";
import slide3 from "@/assets/seed/slide-3.jpg";

/** Photos bundled with the site; slides seeded with these use "builtin/..." paths. */
export const BUILTIN_IMAGES: Record<string, string> = {
  "builtin/slide-1.jpg": slide1,
  "builtin/slide-2.jpg": slide2,
  "builtin/slide-3.jpg": slide3,
};

export const SITE_BUCKET = "site-media";
export const isBuiltin = (path: string | null | undefined) => !!path && path.startsWith("builtin/");

/** Shrinks an uploaded photo in the browser before upload (max width, JPEG/PNG). */
export async function prepareImage(file: File, opts: { maxWidth: number; type: "image/jpeg" | "image/png" }): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Please choose a JPG, PNG or WebP image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That image is too large (over 15 MB).");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, opts.maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, opts.type, 0.85));
  if (!blob) throw new Error("Could not process that image.");
  if (blob.size > 5 * 1024 * 1024) throw new Error("Image is still over 5 MB after resizing; try a smaller photo.");
  return blob;
}
