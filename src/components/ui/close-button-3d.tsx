import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSafeAreaInsets } from "@/lib/safeArea";

export interface CloseButton3DProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Screen-reader label. Default: "Close". */
  label?: string;
}

/**
 * The one standard close (X) button used by every window, viewer and panel:
 * a 44px obsidian circle with a gold ring and gold X that presses down when
 * tapped. It has no size or colour variants so every close button looks and
 * behaves the same.
 *
 * The visible circle is an inner element, so a caller can pass transparent
 * padding through `className` (e.g. `p-1.5 -m-1.5` on phones) to grow the
 * tappable area without changing the 44px circle or its position.
 */
export const CloseButton3D = React.forwardRef<HTMLButtonElement, CloseButton3DProps>(
  ({ className, label = "Close", ...props }, ref) => {
    const buttonRef = React.useRef<HTMLButtonElement>(null);
    React.useImperativeHandle(ref, () => buttonRef.current!);
    React.useLayoutEffect(() => {
      const button = buttonRef.current;
      if (!button || getComputedStyle(button).position !== "absolute") return;
      const windowRoot = button.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]');
      if (!windowRoot) return;
      let x = 0;
      let y = 0;
      let frame = 0;
      const pin = () => {
        const rect = button.getBoundingClientRect();
        const root = windowRoot.getBoundingClientRect();
        const viewport = window.visualViewport;
        const safe = getSafeAreaInsets();
        const left = Math.max(root.left + 12, (viewport?.offsetLeft || 0) + safe.left + 12);
        const top = Math.max(root.top + 12, (viewport?.offsetTop || 0) + safe.top + 12);
        const right = Math.min(root.right - 12, (viewport?.offsetLeft || 0) + (viewport?.width || window.innerWidth) - safe.right - 12);
        const bottom = Math.min(root.bottom - 12, (viewport?.offsetTop || 0) + (viewport?.height || window.innerHeight) - safe.bottom - 12);
        // Remove the previous correction to recover the natural position.
        // CSS translate leaves the existing press/hover transform unchanged.
        const naturalX = rect.left - x;
        const naturalY = rect.top - y;
        x = Math.max(left, Math.min(right - rect.width, naturalX)) - naturalX;
        y = Math.max(top, Math.min(bottom - rect.height, naturalY)) - naturalY;
        button.style.translate = `${x}px ${y}px`;
      };
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(pin);
      };
      pin();
      const observer = new ResizeObserver(schedule);
      observer.observe(windowRoot);
      observer.observe(button);
      document.addEventListener("scroll", schedule, true);
      window.addEventListener("resize", schedule);
      windowRoot.addEventListener("animationend", schedule);
      window.visualViewport?.addEventListener("resize", schedule);
      window.visualViewport?.addEventListener("scroll", schedule);
      return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        document.removeEventListener("scroll", schedule, true);
        window.removeEventListener("resize", schedule);
        windowRoot.removeEventListener("animationend", schedule);
        window.visualViewport?.removeEventListener("resize", schedule);
        window.visualViewport?.removeEventListener("scroll", schedule);
        button.style.translate = "";
      };
    }, []);
    return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      title={label}
      data-close-button
      className={cn(
        "group isolate inline-flex shrink-0 items-center justify-center rounded-full",
        "m-0 p-0",
        "transition-[transform,box-shadow] duration-150 ease-out",
        "hover:-translate-y-0.5",
        "active:translate-y-[3px]",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
        "z-[60] opacity-100",
      )}
      {...props}
    >
      <span
        data-close-circle
        aria-hidden="true"
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
          "border border-primary/60 bg-gradient-to-b from-card to-background text-primary",
          "shadow-[0_4px_0_0_hsl(var(--primary)/0.35),0_6px_14px_hsl(var(--background)/0.6)]",
          "transition-all duration-150 ease-out",
          "group-hover:border-primary group-hover:shadow-[0_5px_0_0_hsl(var(--primary)/0.45),0_10px_20px_hsl(var(--background)/0.7)]",
          "group-active:shadow-[0_1px_0_0_hsl(var(--primary)/0.3),0_2px_6px_hsl(var(--background)/0.5)]",
        )}
      >
        <X className="h-5 w-5 shrink-0" strokeWidth={2.5} />
      </span>
      <span className="sr-only">{label}</span>
    </button>
    );
  },
);
CloseButton3D.displayName = CloseButton3D.displayName;
