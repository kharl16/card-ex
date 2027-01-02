// Generates a luxury gold-on-black OG image as SVG, composing the card
// owner's profile photo with a name + title overlay. The avatar is fetched
// server-side and base64-embedded so social crawlers can render it without
// making a second request.

import { fetchPublicRemoteUrl } from "../_shared/urlSafety.ts";
import { isOwnStorageImage } from "./avatarSource.ts";
import { wrapPreviewDescription } from "../_shared/socialPreview.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function getInitials(name: string): string {
  const parts = (name || "")
    .trim()
    .split(/\s+/)
    .filter((p) => /[A-Za-z0-9]/.test(p));
  if (parts.length === 0) return "CE";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function fetchAvatarAsDataUri(url: string): Promise<string | null> {
  // Only photos uploaded to this app are fetched; anything else falls back to initials.
  if (!isOwnStorageImage(url, Deno.env.get("SUPABASE_URL") ?? "")) return null;
  try {
    const res = await fetchPublicRemoteUrl(url, {
      headers: { "User-Agent": "Card-Ex OG Image Composer" },
    }, 0);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    // Cap at ~2MB to keep SVG payload reasonable for crawlers.
    if (buf.byteLength > 2_000_000) return null;
    let binary = "";
    for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);
    const base64 = btoa(binary);
    return `data:${contentType};base64,${base64}`;
  } catch (e) {
    console.warn("avatar fetch failed:", e);
    return null;
  }
}

function buildSvg(opts: {
  initials: string;
  name: string;
  subtitle: string;
  title: string;
  description: string;
  avatarDataUri: string | null;
}): string {
  const { initials, name, title, subtitle, description, avatarDataUri } = opts;
  const safeName = escapeXml(name);
  const safeSub = escapeXml(subtitle);
  const safeTitle = escapeXml(title);
  const safeInit = escapeXml(initials);
  const descriptionLines = wrapPreviewDescription(description);

  const avatarBlock = avatarDataUri
    ? `
    <clipPath id="avatarClip">
      <circle cx="600" cy="245" r="118"/>
    </clipPath>
    <g filter="url(#softShadow)">
      <circle cx="600" cy="245" r="124" fill="#0a0a0a" stroke="url(#gold)" stroke-width="3"/>
      <image href="${avatarDataUri}" x="482" y="127" width="236" height="236"
             preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)"/>
      <circle cx="600" cy="245" r="118" fill="none" stroke="#d4af37" stroke-opacity="0.6" stroke-width="1.5"/>
    </g>`
    : `
    <g filter="url(#softShadow)">
      <circle cx="600" cy="245" r="120" fill="#0a0a0a" stroke="url(#gold)" stroke-width="3"/>
      <circle cx="600" cy="245" r="112" fill="none" stroke="#d4af37" stroke-opacity="0.4" stroke-width="1"/>
      <text x="600" y="245" text-anchor="middle" dominant-baseline="central"
            font-family="Georgia, 'Times New Roman', serif" font-size="96" font-weight="700"
            fill="url(#gold)">${safeInit}</text>
    </g>`;

  // 1200x630 — Facebook/Twitter recommended OG size
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0a0a0a"/>
      <stop offset="50%" stop-color="#1a1410"/>
      <stop offset="100%" stop-color="#050505"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f4d57a"/>
      <stop offset="50%" stop-color="#d4af37"/>
      <stop offset="100%" stop-color="#a8841f"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#d4af37" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#d4af37" stop-opacity="0"/>
    </radialGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="6"/>
      <feOffset dx="0" dy="3"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.5"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#bg)"/>
  <ellipse cx="600" cy="315" rx="500" ry="350" fill="url(#glow)"/>

  <!-- Subtle diagonal pattern lines -->
  <g stroke="#d4af37" stroke-opacity="0.06" stroke-width="1">
    <line x1="0" y1="100" x2="1200" y2="-100"/>
    <line x1="0" y1="300" x2="1200" y2="100"/>
    <line x1="0" y1="500" x2="1200" y2="300"/>
    <line x1="0" y1="700" x2="1200" y2="500"/>
  </g>

  <!-- Gold border frame -->
  <rect x="30" y="30" width="1140" height="570" fill="none" stroke="url(#gold)" stroke-width="2" rx="20"/>
  <rect x="42" y="42" width="1116" height="546" fill="none" stroke="#d4af37" stroke-opacity="0.25" stroke-width="1" rx="16"/>

  <!-- Avatar (photo if available, otherwise initials) -->
  ${avatarBlock}

  <!-- Name -->
  <text x="600" y="430" text-anchor="middle"
        font-family="Georgia, 'Times New Roman', serif" font-size="56" font-weight="600"
        fill="#f5f5f5">${safeName}</text>

  ${safeTitle ? `<text x="600" y="468" text-anchor="middle"
        font-family="Helvetica, Arial, sans-serif" font-size="24"
        fill="#d4af37" opacity="0.9">${safeTitle}</text>` : ""}

  <!-- Subtitle (company, or legacy combined title) -->
  ${
    safeSub
      ? `<text x="600" y="${safeTitle ? 497 : 480}" text-anchor="middle"
        font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="400"
        fill="#d4af37" opacity="0.9">${safeSub}</text>`
      : ""
  }

  ${descriptionLines.map((line, index) => `<text x="600" y="${526 + index * 25}" text-anchor="middle"
        font-family="Helvetica, Arial, sans-serif" font-size="20"
        fill="#f5f5f5" opacity="0.85">${escapeXml(line)}</text>`).join("\n")}

  <!-- Brand mark -->
  <text x="600" y="580" text-anchor="middle"
        font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="600"
        letter-spacing="6" fill="#d4af37" opacity="0.7">CARD-EX • TAGEX.APP</text>
</svg>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const name = url.searchParams.get("name")?.trim() || "Card-Ex";
    const title = url.searchParams.get("title")?.trim() || "";
    const company = url.searchParams.get("company")?.trim() || "";
    const subtitle = title || company ? company : url.searchParams.get("subtitle")?.trim() || "";
    const description = (url.searchParams.get("description")?.trim() || "").slice(0, 2000);
    const initialsParam = url.searchParams.get("initials")?.trim();
    const avatarParam = url.searchParams.get("avatar")?.trim();
    const initials = initialsParam || getInitials(name);

    // Truncate to keep layout tidy.
    const safeName = name.length > 36 ? name.slice(0, 35) + "…" : name;
    const safeSub = subtitle.length > 80 ? subtitle.slice(0, 79) + "…" : subtitle;
    const safeTitle = title.length > 72 ? title.slice(0, 71) + "…" : title;
    const safeInit = initials.slice(0, 3);

    let avatarDataUri: string | null = null;
    if (avatarParam && /^https?:\/\//i.test(avatarParam)) {
      avatarDataUri = await fetchAvatarAsDataUri(avatarParam);
    }

    const svg = buildSvg({
      initials: safeInit,
      name: safeName,
      subtitle: safeSub,
      title: safeTitle,
      description,
      avatarDataUri,
    });

    return new Response(svg, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch (err) {
    console.error("og-image error:", err);
    return new Response("Internal error", { status: 500, headers: corsHeaders });
  }
});
