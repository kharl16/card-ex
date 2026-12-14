export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const EMPTY_INSETS: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Read the device's notch/home-bar insets exposed through the global CSS tokens. */
export function getSafeAreaInsets(): SafeAreaInsets {
  if (typeof window === "undefined" || typeof document === "undefined") return EMPTY_INSETS;

  const styles = window.getComputedStyle(document.documentElement);
  const read = (name: string) => {
    const value = Number.parseFloat(styles.getPropertyValue(name));
    return Number.isFinite(value) ? value : 0;
  };

  return {
    top: read("--safe-area-inset-top"),
    right: read("--safe-area-inset-right"),
    bottom: read("--safe-area-inset-bottom"),
    left: read("--safe-area-inset-left"),
  };
}

/** Keep a draggable control fully inside the touchable part of the viewport. */
export function clampToSafeViewport(
  x: number,
  y: number,
  width: number,
  height: number,
  edge = 12,
) {
  if (typeof window === "undefined") return { x, y };

  const safe = getSafeAreaInsets();
  const minX = Math.max(edge, safe.left);
  const minY = Math.max(edge, safe.top);
  const maxX = Math.max(minX, window.innerWidth - width - Math.max(edge, safe.right));
  const maxY = Math.max(minY, window.innerHeight - height - Math.max(edge, safe.bottom));

  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y)),
  };
}
