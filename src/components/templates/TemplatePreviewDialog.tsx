import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Loader2, X } from "lucide-react";
import CardView from "@/components/CardView";
import type { CardTemplate, LayoutData } from "@/hooks/useTemplates";
import type { Tables, Json } from "@/integrations/supabase/types";
import AmbientThemeBackground from "@/components/ambient/AmbientThemeBackground";
import CardPhotoBackground from "@/components/ambient/CardPhotoBackground";
import { getCardAmbientTheme } from "@/lib/ambientThemes";
import { resolveTemplateThemeBackground } from "@/lib/cardBackgroundPhoto";

interface TemplatePreviewDialogProps {
  template: CardTemplate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (template: CardTemplate) => void | boolean | Promise<void | boolean>;
  selectLabel?: string;
}

/**
 * Renders a real CardView from the template snapshot so the preview matches
 * the actual card view exactly — including product/package/testimony carousels.
 * Hidden carousel items are already stripped from the snapshot during
 * template save, so they will not appear here.
 */
export function TemplatePreviewDialog({
  template,
  open,
  onOpenChange,
  onSelect,
  selectLabel = "Use Template",
}: TemplatePreviewDialogProps) {
  const [saving, setSaving] = useState(false);
  if (!template) return null;

  const layoutData = template.layout_data as LayoutData;
  const resolvedTheme = resolveTemplateThemeBackground(layoutData.theme, layoutData.cover_url);

  // Build a card-shaped object from the snapshot. We use a synthetic id prefixed
  // with "tpl-preview-" so any hooks that filter by card_id simply return empty
  // (no overrides exist for this id) without erroring.
  const mockCard: Tables<"cards"> = {
    id: `tpl-preview-${template.id}`,
    user_id: template.owner_id,
    company_id: null,
    linked_template_id: null,
    products_carousel_url: null,
    products_carousel_url_digits: null,
    slug: "preview",
    brochure_images: ((layoutData as any).brochure_images as unknown as Json) ?? [],
    showcase_display_mode: ((layoutData as any).showcase_display_mode as string) ?? "immersive",
    chatbot_name: null,
    ad_banner: null,
    image_carousels: (layoutData.image_carousels as unknown as Json) ?? null,
    show_daily_quote: layoutData.show_daily_quote ?? false,
    show_referral_earnings: layoutData.show_referral_earnings ?? false,
    full_name:
      layoutData.full_name ||
      [layoutData.prefix, layoutData.first_name, layoutData.middle_name, layoutData.last_name]
        .filter(Boolean)
        .join(" ") ||
      "Card Owner",
    first_name: layoutData.first_name || null,
    middle_name: layoutData.middle_name || null,
    last_name: layoutData.last_name || null,
    prefix: layoutData.prefix || null,
    suffix: layoutData.suffix || null,
    title: layoutData.title || null,
    company: layoutData.company || null,
    bio: layoutData.bio || null,
    email: layoutData.email || null,
    phone: layoutData.phone || null,
    website: layoutData.website || null,
    location: layoutData.location || null,
    avatar_url: layoutData.avatar_url || null,
    cover_url: layoutData.cover_url || null,
    logo_url: layoutData.logo_url || null,
    carousel_enabled: layoutData.carousel_enabled ?? true,
    carousel_settings: (layoutData.carousel_settings || {}) as Json,
    theme: (layoutData.theme ? resolvedTheme : null) as unknown as Json,
    is_published: false,
    is_paid: false,
    trial_ends_at: null,
    mindset_result: null,
    paid_at: null,
    paid_overridden_by_admin: false,
    plan_id: null,
    public_url: "https://tagex.app",
    share_url: null,
    qr_code_url: null,
    vcard_url: null,
    wallet_pass_url: null,
    custom_slug: null,
    organization_id: null,
    owner_name: null,
    card_type: null,
    views_count: null,
    unique_views: null,
    published_at: null,
    is_template: false,
    social_links: (layoutData.social_links as unknown as Json) || null,
    product_images: (layoutData.product_images as unknown as Json) || [],
    package_images: (layoutData.package_images as unknown as Json) || [],
    testimony_images: (layoutData.testimony_images as unknown as Json) || [],
    owner_referral_code: null,
    referred_by_code: null,
    referred_by_name: null,
    referred_by_user_id: null,
    design_version: 1,
    last_design_patch_id: null,
    video_items: (layoutData.video_items as unknown as Json) || [],
    disc_result: null,
    love_language_result: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Build social links list for CardView from card_links (snapshot)
  const socialLinks = (layoutData.card_links || [])
    .filter((link) => link?.kind && link?.value)
    .map((link, index) => ({
      id: `link-${index}`,
      kind: link.kind,
      label: link.label,
      value: link.value,
      icon: link.icon || "Globe",
    }));

  // CardView expects ProductImage[] in legacy shape for the prop, but the real
  // products carousel reads from card.product_images (JSONB) inside CardView,
  // so we can pass an empty array here.
  const productImages: never[] = [];

  const handleSelect = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const result = await onSelect(template);
      if (result !== false) onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The template could not be saved. Please try again.");
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) onOpenChange(next); }}>
      <DialogContent className="max-w-xl max-h-[92vh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-6 pt-6 pb-2 flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            Preview: {template.name}
          </DialogTitle>
          <DialogDescription className="sr-only">Card layout preview for {template.name}</DialogDescription>
        </DialogHeader>

        {/* Native scroll container — Radix ScrollArea was hiding the inner
            CardView. A plain overflow-y-auto div renders CardView exactly as
            it appears on the actual card page. */}
        <div className="relative isolate flex flex-col flex-1 min-h-0 overflow-hidden">
          <AmbientThemeBackground theme={getCardAmbientTheme(layoutData.theme)} contained />
          <CardPhotoBackground theme={mockCard.theme} coverUrl={mockCard.cover_url} contained />
          <div data-testid="layout-preview-scroll" className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 pb-4">
            <CardView
              externalPhotoBackground
              card={mockCard}
              socialLinks={socialLinks}
              productImages={productImages}
              isInteractive={false}
              showQRCode={true}
              showVCardButtons={false}
            />
          </div>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t bg-background flex-shrink-0">
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
            className="flex-1 gap-2"
          >
            <X className="h-4 w-4" />
            Close
          </Button>
          <Button disabled={saving} onClick={() => void handleSelect()} className="flex-1 gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? "Saving…" : selectLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
