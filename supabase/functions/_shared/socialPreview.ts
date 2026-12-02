export type SocialPreviewCard = {
  full_name: string | null;
  title: string | null;
  company: string | null;
  bio: string | null;
  avatar_url: string | null;
};

const clean = (value: string | null) => value?.trim() || "";

export function getSocialPreview(card: SocialPreviewCard) {
  const name = clean(card.full_name);
  const title = clean(card.title);
  const subtitle = clean(card.company);
  const description = clean(card.bio);
  return {
    name,
    title: [name, title, subtitle].filter(Boolean).join(" — "),
    cardTitle: title,
    company: subtitle,
    subtitle: [title, subtitle].filter(Boolean).join(" • "),
    description,
    avatar: clean(card.avatar_url),
  };
}

export function composedOgImage(
  functionsUrl: string,
  opts: { name: string; subtitle: string; cardTitle?: string; company?: string; description?: string; avatar?: string | null },
): string {
  const params = new URLSearchParams({ v: "2", name: opts.name });
  if (opts.subtitle) params.set("subtitle", opts.subtitle);
  if (opts.cardTitle) params.set("title", opts.cardTitle);
  if (opts.company) params.set("company", opts.company);
  if (opts.description) params.set("description", opts.description);
  if (opts.avatar) params.set("avatar", opts.avatar);
  return `${functionsUrl}/og-image?${params.toString()}`;
}

export function wrapPreviewDescription(text: string): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if ((line ? `${line} ${word}` : word).length > 86 && line) {
      lines.push(line);
      line = "";
    }
    line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.slice(0, 2).map((value, index) => {
    const shortened = value.length > 86 ? value.slice(0, 85) + "…" : value;
    return index === 1 && lines.length > 2 ? shortened.slice(0, 85) + "…" : shortened;
  });
}