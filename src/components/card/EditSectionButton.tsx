import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  onClick: () => void;
  /** Shows a plus for a section that has nothing in it yet. */
  empty?: boolean;
  className?: string;
}

/** The labeled button shown above each card section while the owner is editing. */
export default function EditSectionButton({ label, onClick, empty, className }: Props) {
  const Icon = empty ? Plus : Pencil;
  return (
    <div className={cn("flex justify-center px-6 py-2", className)}>
      <Button
        type="button"
        variant="outline"
        onClick={onClick}
        className="min-h-11 gap-2 rounded-full border-dashed border-primary/70 bg-background/90 px-5 font-semibold text-primary shadow-lg backdrop-blur"
      >
        <Icon className="h-4 w-4" aria-hidden />
        {label}
      </Button>
    </div>
  );
}
