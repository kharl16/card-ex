const STORAGE_ORIGIN = "https://lorowpouhpjjxembvwyi.supabase.co";
const BRAND_ORIGIN = "https://tagex.app";

/** Only public objects are eligible; never turn signed/private URLs into public links. */
export function getPhotoShareUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (url.origin !== STORAGE_ORIGIN) {
      return url.hostname.endsWith(".supabase.co") ? null : url.href;
    }
    const prefix = ["/storage/v1/object/public/", "/storage/v1/render/image/public/"]
      .find((candidate) => url.pathname.startsWith(candidate));
    if (!prefix || url.searchParams.has("token")) return null;
    const objectPath = url.pathname.slice(prefix.length);
    if (!objectPath.includes("/")) return null;
    return `${BRAND_ORIGIN}/storage/${objectPath}`;
  } catch {
    return null;
  }
}

/** A SPA fallback or redirect is not a working media proxy. Check before the share tap. */
export async function isBrandedPhotoAvailable(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: "HEAD", redirect: "error" });
    return response.ok && !response.redirected &&
      (response.headers.get("content-type") || "").toLowerCase().startsWith("image/");
  } catch {
    return false;
  }
}