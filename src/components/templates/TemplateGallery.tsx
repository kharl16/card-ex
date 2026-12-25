import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Palette, Sparkles, Globe, Users, Lock, Eye, Image, Pencil, Check, Trash2, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { useTemplates, CardTemplate, TemplateVisibility } from "@/hooks/useTemplates";
import { TemplatePreviewDialog } from "./TemplatePreviewDialog";
import { EditTemplateDialog } from "./EditTemplateDialog";
import { useAuth, PERMANENT_SUPER_ADMIN_EMAIL } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { CardProductImage } from "@/lib/theme";
import { TEMPLATE_INDUSTRIES, industryLabel, filterByIndustry } from "@/lib/templateIndustries";

// Helper to get image count from template layout_data
const getTemplateImageCount = (template: CardTemplate): number => {
  const layoutData = template.layout_data as { productImages?: CardProductImage[] } | null;
  return layoutData?.productImages?.length ?? 0;
};

const visibilityConfig: Record<TemplateVisibility, { label: string; icon: React.ReactNode; variant: "default" | "secondary" | "outline" }> = {
  global: { label: "Global", icon: <Globe className="h-3 w-3" />, variant: "default" },
  team: { label: "Team", icon: <Users className="h-3 w-3" />, variant: "secondary" },
  private: { label: "Private", icon: <Lock className="h-3 w-3" />, variant: "outline" },
};

interface TemplateGalleryProps {
  onSelectTemplate: (template: CardTemplate) => void;
  onBuildFromScratch: () => void;
  loading?: boolean;
  currentLayout?: { id: string | null; name: string | null };
}

export function TemplateGallery({
  onSelectTemplate,
  onBuildFromScratch,
  loading: externalLoading,
  currentLayout,
}: TemplateGalleryProps) {
  const { templates, loading, deleteTemplate } = useTemplates();
  const { user, isAdmin } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<CardTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<CardTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<CardTemplate | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [industry, setIndustry] = useState<string>("all");

  const canManageLayouts = isAdmin && user?.email?.toLowerCase() === PERMANENT_SUPER_ADMIN_EMAIL;

  const handleSelect = (template: CardTemplate) => {
    setSelectedId(template.id);
    onSelectTemplate(template);
  };

  const handlePreview = (e: React.MouseEvent, template: CardTemplate) => {
    e.stopPropagation();
    setPreviewTemplate(template);
  };

  const handleEdit = (e: React.MouseEvent, template: CardTemplate) => {
    e.stopPropagation();
    setEditingTemplate(template);
  };

  const handleDelete = (e: React.MouseEvent, template: CardTemplate) => {
    e.stopPropagation();
    setDeletingTemplate(template);
  };

  const confirmDelete = async () => {
    if (!deletingTemplate || !canManageLayouts) return;
    setIsDeleting(true);
    const success = await deleteTemplate(deletingTemplate.id);
    setIsDeleting(false);
    if (success) {
      // Toast with undo hint (templates are gone — make user aware)
      toast.info("Template deleted. This cannot be undone.");
      if (selectedId === deletingTemplate.id) setSelectedId(null);
      setDeletingTemplate(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeId = currentLayout?.id;
  const activeName = templates.find(template => template.id === activeId)?.name || currentLayout?.name || "Custom design";

  const renderActionButtons = (template: CardTemplate) => (
    <div className="flex w-full flex-nowrap items-center gap-1">
      <Button variant="outline" className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm" disabled={externalLoading}
        onClick={(e) => { e.stopPropagation(); handleSelect(template); }}>
        <Check className="h-4 w-4" />Apply
      </Button>
      {canManageLayouts && <>
        <Button variant="ghost" className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm" onClick={(e) => handleEdit(e, template)}>
          <Pencil className="h-4 w-4" />Edit
        </Button>
        <Button variant="ghost" className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm text-destructive hover:text-destructive hover:bg-destructive/10" onClick={(e) => handleDelete(e, template)}>
          <Trash2 className="h-4 w-4" />Delete
        </Button>
      </>}
      <Button variant="ghost" className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm" onClick={(e) => handlePreview(e, template)}>
        <Eye className="h-4 w-4" />View
      </Button>
    </div>
  );

  return (
    <div className="space-y-8">
      {currentLayout && <p role="status" aria-live="polite" className="text-sm text-muted-foreground">Current layout: <span className="font-semibold text-foreground">{activeName}</span></p>}
      {/* Build from scratch option */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card
          className={cn(
            "glass-shimmer group isolate cursor-pointer border-primary/60 bg-gradient-to-br from-primary/15 via-card to-card shadow-lg shadow-primary/10 transition-all hover:border-primary hover:shadow-primary/20",
            selectedId === "scratch" && "border-primary ring-2 ring-primary/20"
          )}
          onClick={() => {
            setSelectedId("scratch");
            onBuildFromScratch();
          }}
        >
          <span aria-hidden="true" className="guilloche-rosette pointer-events-none absolute -right-12 -top-12 h-48 w-48 opacity-60" />
          <CardHeader className="relative pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/40 bg-gradient-to-br from-primary/30 to-primary/10 shadow-sm shadow-primary/20">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Your signature design</p>
                <CardTitle className="text-xl leading-tight text-primary">Build Your Own Card</CardTitle>
                <CardDescription>Start from scratch and fully customize</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="flex min-h-11 items-center justify-between gap-3 border-t border-primary/20 pt-3">
              <p className="text-sm font-medium text-foreground/80">Your photos. Your colors. Your style.</p>
              <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/15 text-primary transition-colors group-hover:bg-primary/25">
                <ArrowUpRight className="h-5 w-5" />
              </span>
            </div>
          </CardContent>
        </Card>


      </div>

      {/* Admin Templates */}
      {templates.length > 0 && (
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <Palette className="h-5 w-5 text-primary" />
            Card-Ex Templates
          </h3>
          <p className="mb-2 text-sm text-muted-foreground">Pick your line of work:</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {[{ key: "all", label: "All" }, ...TEMPLATE_INDUSTRIES.filter((i) => templates.some((t) => t.category === i.key))].map((i) => (
              <Button
                key={i.key}
                type="button"
                variant="outline"
                aria-pressed={industry === i.key}
                onClick={() => setIndustry(i.key)}
                className={cn(
                  "min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors",
                  industry === i.key
                    ? "border-primary bg-primary/20 text-primary"
                    : "border-primary/30 bg-primary/5 text-foreground hover:bg-primary/10"
                )}
              >
                {i.label}
              </Button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filterByIndustry(templates, industry).map((template) => (
              <Card
                key={template.id}
                className={cn(
                  "cursor-pointer border-2 transition-all hover:border-primary hover:shadow-lg",
                  (currentLayout ? activeId === template.id : selectedId === template.id) && "border-primary ring-2 ring-primary/20"
                )}
                onClick={() => handleSelect(template)}
              >
                {template.thumbnail_url && (
                  <img
                    src={template.thumbnail_url}
                    alt={`${industryLabel(template.category) || template.name} cover`}
                    loading="lazy"
                    width={1536}
                    height={1024}
                    className="aspect-[3/2] w-full rounded-t-lg object-cover"
                  />
                )}
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    {!template.thumbnail_url && (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/30 to-primary/10">
                        <Palette className="h-6 w-6 text-primary" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg break-words">{template.name}</CardTitle>
                      {activeId === template.id && <Badge variant="outline" className="mt-1">Current layout</Badge>}
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        {industryLabel(template.category) && (
                          <Badge variant="secondary" className="text-xs">{industryLabel(template.category)}</Badge>
                        )}
                        {template.visibility && visibilityConfig[template.visibility as TemplateVisibility] && (
                          <Badge variant={visibilityConfig[template.visibility as TemplateVisibility].variant} className="text-xs flex items-center gap-1">
                            {visibilityConfig[template.visibility as TemplateVisibility].icon}
                            {visibilityConfig[template.visibility as TemplateVisibility].label}
                          </Badge>
                        )}
                        {getTemplateImageCount(template) > 0 && (
                          <Badge variant="outline" className="text-xs flex items-center gap-1">
                            <Image className="h-3 w-3" />
                            {getTemplateImageCount(template)}
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="mt-1">Pre-designed template</CardDescription>
                    </div>
                  </div>
                  <div className="mt-3 border-t pt-2">
                    {renderActionButtons(template)}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {template.description || "A professionally designed Card-Ex template."}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {templates.length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <Palette className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="mb-2 font-semibold">No templates available yet</h3>
          <p className="text-sm text-muted-foreground">
            Build your own card from scratch to get started!
          </p>
        </div>
      )}

      {/* Template Preview Dialog */}
      <TemplatePreviewDialog
        template={previewTemplate}
        open={!!previewTemplate}
        onOpenChange={(open) => !open && setPreviewTemplate(null)}
        onSelect={handleSelect}
        selectLabel="Apply"
      />

      {/* Edit Template Dialog */}
      <EditTemplateDialog
        template={editingTemplate}
        open={!!editingTemplate}
        onOpenChange={(open) => !open && setEditingTemplate(null)}
        restrictGlobalOption={!isAdmin}
      />

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingTemplate}
        onOpenChange={(open) => !open && !isDeleting && setDeletingTemplate(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this template?</AlertDialogTitle>
            <AlertDialogDescription>
              You're about to permanently delete{" "}
              <span className="font-semibold text-foreground">
                "{deletingTemplate?.name}"
              </span>
              . This action cannot be undone. Existing cards created from this template will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Template
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
