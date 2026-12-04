/** Set (or clear, with null) a template's photographic card background without touching the rest of its theme. */
export function applyTemplateBackground(layout: Record<string, unknown> | null | undefined, url: string | null) {
  const base = layout ?? {};
  const theme = { ...((base.theme as Record<string, unknown>) ?? {}) };
  if (url) {
    if (theme.backgroundType !== "photo") theme.previousBackgroundType = theme.backgroundType ?? "solid";
    theme.backgroundType = "photo";
    theme.backgroundPhotoUrl = url;
  } else {
    if (theme.backgroundType === "photo") theme.backgroundType = theme.previousBackgroundType ?? "solid";
    delete theme.previousBackgroundType;
    delete theme.backgroundPhotoUrl;
  }
  return { ...base, theme } as Record<string, unknown> & { theme: Record<string, unknown> };
}
