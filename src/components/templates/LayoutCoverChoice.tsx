import { useId } from "react";

interface Props {
  keepCover: boolean;
  onChange: (keep: boolean) => void;
  currentCover?: string | null;
  layoutCover?: string | null;
  allCards?: boolean;
  disabled?: boolean;
}

export function LayoutCoverChoice({ keepCover, onChange, currentCover, layoutCover, allCards, disabled }: Props) {
  const name = useId();
  return <fieldset className="space-y-3" disabled={disabled}>
    <legend className="text-sm font-semibold text-primary">Cover photo</legend>
    {[
      { keep: true, title: "Keep my current cover photo", photo: allCards ? null : currentCover, detail: allCards ? "Each card keeps its own cover, even during linked updates." : "Your cover stays unchanged, even during linked updates." },
      { keep: false, title: "Use this layout’s cover photo", photo: layoutCover, detail: layoutCover ? "Use the layout cover and follow its future linked updates." : "This layout has no cover photo." },
    ].map(option => <label key={String(option.keep)} className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 ${keepCover === option.keep ? "border-primary bg-primary/10" : "border-primary/25"} ${!option.keep && !layoutCover ? "opacity-50" : "cursor-pointer"}`}>
      <input type="radio" aria-label={option.title} name={name} checked={keepCover === option.keep} onChange={() => onChange(option.keep)} disabled={disabled || (!option.keep && !layoutCover)} className="h-4 w-4 shrink-0 accent-primary" />
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{option.title}</span><span className="mt-1 block text-xs text-muted-foreground">{option.detail}</span></span>
      {option.photo && <img src={option.photo} alt={option.keep ? "Your current cover" : "Layout cover"} className="h-12 w-16 shrink-0 rounded-md object-cover" />}
    </label>)}
  </fieldset>;
}