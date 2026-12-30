import { getCardBackgroundPhoto } from "@/lib/cardBackgroundPhoto";
import { getActiveTheme, type CardTheme } from "@/lib/theme";

/** Mount outside the scrolling content; contained hosts must be positioned and clipped. */
export default function CardPhotoBackground({ theme, coverUrl, contained = false }: {
  theme: unknown;
  coverUrl?: string | null;
  contained?: boolean;
}) {
  const photo = getCardBackgroundPhoto(getActiveTheme(theme as CardTheme), coverUrl);
  if (!photo) return null;
  return (
    <div aria-hidden="true" data-testid="card-photo-background"
      className={`card-photographic-backdrop ${contained ? "card-photographic-backdrop--contained" : "card-photographic-backdrop--viewport"}`}>
      <div className="card-photographic-scene" style={{ backgroundImage: `url(${JSON.stringify(photo)})` }} />
    </div>
  );
}