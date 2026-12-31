import { useCallback, useEffect, useState } from "react";
import { Check, PauseCircle } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import LoadingAnimation from "@/components/LoadingAnimation";
import CardView, { SocialLink, ProductImage, AdditionalContact } from "@/components/CardView";
import { getGradientCSS, getPatternCSS, getPatternSize } from "@/components/ThemeCustomizer";
import { getActiveTheme, CardTheme } from "@/lib/theme";
import { getLayoutPaletteStyle } from "@/lib/layoutPalette";
import { getPublicCardUrl } from "@/lib/cardUrl";
import { fetchAdditionalContacts } from "@/lib/cardContacts";
import { toHslTriplet } from "@/lib/color";
import { Button } from "@/components/ui/button";
import { Plus, Download, CalendarDays, Users, MapPin } from "lucide-react";
import AIChatWidget from "@/components/ai/AIChatWidget";
import AppointmentBookingDialog from "@/components/appointments/AppointmentBookingDialog";
import { Link } from "react-router-dom";
import { setHomeScreenIdentity } from "@/lib/homeScreenIdentity";
import AmbientThemeBackground from "@/components/ambient/AmbientThemeBackground";
import CardPhotoBackground from "@/components/ambient/CardPhotoBackground";
import { getCardAmbientTheme } from "@/lib/ambientThemes";
import PublicCardBrandingPanel from "@/components/PublicCardBrandingPanel";
import LiveCardSectionEditor from "@/components/card/LiveCardSectionEditor";
import { useAuth } from "@/contexts/AuthContext";
import { canEditCardBranding } from "@/lib/cardBranding";
import type { CardEditSection } from "@/lib/cardEditSections";

type CardData = Tables<"cards">;

interface PublicCardProps {
  customSlug?: boolean;
}

export default function PublicCard({ customSlug = false }: PublicCardProps) {
  const { slug, customSlug: customSlugParam } = useParams();
  const navigate = useNavigate();
  const [card, setCard] = useState<CardData | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [additionalContacts, setAdditionalContacts] = useState<AdditionalContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [ownerReferralCode, setOwnerReferralCode] = useState<string | null>(null);
  const { user, isSuperAdmin } = useAuth();
  const [editing, setEditing] = useState(false);
  const [editSection, setEditSection] = useState<CardEditSection | null>(null);
  const [bookingEnabled, setBookingEnabled] = useState(false);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [orgSlug, setOrgSlug] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Get the effective theme (with A/B variant support)
  const rawTheme = (card?.theme ?? null) as unknown as CardTheme | null;
  const theme = getActiveTheme(rawTheme);

  // Installed home-screen icon opens this exact card
  useEffect(() => {
    if (!card?.full_name) return;
    setHomeScreenIdentity("Card-Ex by Tagex.app", "Card-Ex", window.location.pathname);
  }, [card?.full_name]);

  // Apply custom theme colors to document
  useEffect(() => {
    // The editing window keeps the app's own colors so its fields stay readable.
    if (theme && !editSection) {
      // IMPORTANT: shadcn/tailwind tokens expect HSL triplets (e.g. "222.2 47.4% 11.2%"),
      // not hex strings. If we set hex here, buttons (including Share) can become invisible.
      const setHslVar = (name: string, value?: string | null) => {
        if (!value) return;
        const triplet = toHslTriplet(value);
        if (triplet) document.documentElement.style.setProperty(name, triplet);
      };

      setHslVar("--primary", theme.primary);
      setHslVar("--background", theme.background);
      setHslVar("--foreground", theme.text);
      setHslVar("--accent", theme.accent);

      if (theme.font) {
        document.documentElement.style.fontFamily = `"${theme.font}", sans-serif`;
      }
    }

    return () => {
      // Reset to default on unmount
      document.documentElement.style.removeProperty("--primary");
      document.documentElement.style.removeProperty("--background");
      document.documentElement.style.removeProperty("--foreground");
      document.documentElement.style.removeProperty("--accent");
      document.documentElement.style.fontFamily = "";
    };
  }, [theme, editSection]);

  useEffect(() => {
    setEditing(false);
    setEditSection(null);
    loadCard();
  }, [slug]);

  const loadCard = async () => {
    const slugValue = customSlug ? customSlugParam : slug;
    if (!slugValue) return;

    // Try to load by custom_slug first if customSlug route, otherwise by slug.
    // Use cards_public view: it exposes only safe public columns (no payment internals,
    // referral attribution, or assessment results) so anonymous visitors don't leak data.
    const query = supabase.from("cards_public" as any).select("*").eq("is_published", true);

    const { data: rawData, error } = customSlug
      ? await query.eq("custom_slug", slugValue).single()
      : await query.eq("slug", slugValue).single();

    const data = rawData as unknown as CardData | null;

    if (error || !data) {
      // A card whose free access ended is kept safe but paused — say so instead of "not found".
      const { data: paused } = await supabase.rpc("get_card_pause_state" as any, { p_slug: slugValue });
      setIsPaused(paused === true);
    }

    if (!error && data) {
      setCard(data);
      
      // Fetch owner's referral code using the secure database function
      // This works for anonymous users and returns the code only if the owner has referral access
      const { data: referralCodeResult } = await supabase
        .rpc("get_referral_code_for_user", { p_user_id: data.user_id });
      
      if (referralCodeResult) {
        setOwnerReferralCode(referralCodeResult);
      }

      // Check if appointment booking is enabled
      const { data: availSettings } = await supabase
        .from("card_availability_settings")
        .select("booking_enabled")
        .eq("card_id", data.id)
        .maybeSingle();
      
      // Default to enabled — only hide if owner explicitly disabled it
      setBookingEnabled(availSettings?.booking_enabled !== false);

      // Check if card owner belongs to an organization (for team directory link)
      if (data.organization_id) {
        const { data: orgData } = await supabase
          .from("organizations")
          .select("slug")
          .eq("id", data.organization_id)
          .single();
        if (orgData) setOrgSlug(orgData.slug);
      }
      
      // Track view through Edge Function (with rate limiting)
      // If arriving via QR code (?src=qr), also track a qr_scan event
      const params = new URLSearchParams(window.location.search);
      const isQRScan = params.get("src") === "qr" || params.get("utm_source") === "qr";

      supabase.functions
        .invoke("track-card-event", {
          body: { card_id: data.id, kind: "view" },
        })
        .catch((err) => console.error("Failed to track view:", err));

      if (isQRScan) {
        supabase.functions
          .invoke("track-card-event", {
            body: { card_id: data.id, kind: "qr_scan" },
          })
          .catch((err) => console.error("Failed to track qr_scan:", err));
      }

      // Load social links from JSON field or fallback to card_links table
      if (data.social_links && Array.isArray(data.social_links)) {
        const socialLinksData = data.social_links as unknown as SocialLink[];
        setSocialLinks(
          socialLinksData.map((link, index) => ({
            id: link.id || `link-${index}`,
            kind: link.kind,
            label: link.label,
            value: link.value,
            icon: link.icon || "",
          }))
        );
      } else {
        // Fallback: load from card_links table for backward compatibility
        const { data: links } = await supabase
          .from("card_links")
          .select("*")
          .eq("card_id", data.id)
          .in("kind", ["facebook", "linkedin", "instagram", "x", "youtube", "telegram", "tiktok", "url"])
          .order("sort_index");

        if (links) {
          setSocialLinks(
            links.map((link) => ({
              id: link.id,
              kind: link.kind,
              label: link.label,
              value: link.value,
              icon: link.icon || "",
            }))
          );
        }
      }

      // Load product images from cards.product_images JSONB column
      const rawProductImages = (data as any).product_images;
      if (rawProductImages && Array.isArray(rawProductImages)) {
        const images = rawProductImages.map((img: any, index: number) => ({
          id: `product-${index}`,
          image_url: img.image_url,
          alt_text: img.alt_text || null,
          description: img.description || null,
          sort_order: img.sort_order ?? index,
        }));
        setProductImages(images);
      }

      // Load additional contacts (shared with the editor preview)
      const contacts = await fetchAdditionalContacts(data.id);
      if (contacts) setAdditionalContacts(contacts);
    }
    setLoading(false);
  };

  // Re-reads the card after the owner edits it, without counting another view.
  const cardId = card?.id;
  const refreshCard = useCallback(async () => {
    if (!cardId) return;
    const { data, error } = await supabase.from("cards").select("*").eq("id", cardId).single();
    if (error || !data) return;
    setCard(data);
    const links = data.social_links as unknown as SocialLink[] | null;
    if (Array.isArray(links)) {
      setSocialLinks(links.map((link, index) => ({ id: link.id || `link-${index}`, kind: link.kind, label: link.label, value: link.value, icon: link.icon || "" })));
    }
    const images = (data as any).product_images;
    setProductImages(Array.isArray(images) ? images.map((img: any, index: number) => ({ id: `product-${index}`, image_url: img.image_url, alt_text: img.alt_text || null, description: img.description || null, sort_order: img.sort_order ?? index })) : []);
    const contacts = await fetchAdditionalContacts(data.id);
    if (contacts) setAdditionalContacts(contacts);
  }, [cardId]);

  if (loading) {
    return <LoadingAnimation />;
  }

  if (!card && isPaused) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="glass-shimmer relative max-w-md overflow-hidden rounded-2xl border border-primary/40 bg-card p-8 text-center">
          <PauseCircle className="mx-auto mb-4 h-12 w-12 text-primary" aria-hidden />
          <h1 className="mb-2 text-2xl font-semibold text-foreground">This Card-Ex is on pause</h1>
          <p className="text-base text-muted-foreground">
            The owner can turn it back on anytime from their dashboard.
          </p>
        </div>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="mb-2 text-4xl font-bold">404</h1>
          <p className="text-muted-foreground">Card not found</p>
        </div>
      </div>
    );
  }

  const getBackgroundStyle = () => {
    if (!theme) return {};
    if (theme.backgroundType === "gradient") {
      return { background: getGradientCSS(theme) };
    }
    if (theme.backgroundType === "pattern") {
      return {
        backgroundColor: theme.background,
        backgroundImage: getPatternCSS(theme),
        backgroundSize: getPatternSize(theme.patternType),
      };
    }
    return { backgroundColor: theme.background };
  };

  // Create a modified card object with the effective theme for CardView
  const cardWithEffectiveTheme = {
    ...card,
    theme: theme as any,
  };

  // Handle "Create your own Card-Ex" button click — always go to signup with referral
  const handleCreateCard = () => {
    if (ownerReferralCode) {
      navigate(`/signup?ref=${ownerReferralCode}`);
    } else {
      navigate("/signup");
    }
  };

  const saveButtonColor = theme?.buttonColor || theme?.primary || "#22c55e";
  const ambientTheme = getCardAmbientTheme(theme);
  const canEdit = canEditCardBranding(card.user_id, user?.id, isSuperAdmin);
  const isEditing = editing && canEdit;

  const closeSectionEditor = () => {
    setEditSection(null);
    void refreshCard();
  };

  // A renamed custom link moves the card to its new address once editing ends.
  const finishEditing = () => {
    setEditing(false);
    if (customSlug && card.custom_slug !== customSlugParam) {
      window.location.replace(card.custom_slug ? `/${card.custom_slug}` : `/c/${card.slug}`);
    }
  };

  return (
    <div
      className="min-h-screen bg-background transition-colors duration-500 overflow-x-hidden max-w-[100vw]"
      style={{
        ...getBackgroundStyle(),
        fontFamily: theme?.font ? `"${theme.font}", sans-serif` : undefined,
      }}
    >
      <AmbientThemeBackground theme={ambientTheme} />
      <CardPhotoBackground theme={theme} coverUrl={card.cover_url} />
      <div data-card-page className={`relative z-10 mx-auto max-w-2xl overflow-x-hidden ${isEditing ? "pt-[calc(2.75rem+env(safe-area-inset-top))]" : ""}`}>
        {isEditing ? (
          <div className="fixed inset-x-0 top-0 z-40 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-b-2xl border-b border-primary/50 bg-background/95 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] shadow-lg backdrop-blur-xl">
            <p className="min-w-0 text-sm font-semibold leading-snug text-foreground">
              {card.user_id === user?.id ? "Editing your card" : `Super admin editing ${card.full_name}`}
              <span className="block text-xs font-normal text-muted-foreground">Tap a button to change that part</span>
            </p>
            <Button className="min-h-11 shrink-0 gap-2" onClick={finishEditing}>
              <Check className="h-4 w-4" aria-hidden />
              Done editing
            </Button>
          </div>
        ) : (
          <PublicCardBrandingPanel card={card} onSaved={setCard} referralCode={ownerReferralCode} onEditCard={() => setEditing(true)} />
        )}
        {/* Keeps the cover clear of the taller editing bar. */}
        {isEditing && <div className="h-6" />}
        <CardView
          externalPhotoBackground
          card={cardWithEffectiveTheme}
          socialLinks={socialLinks}
          productImages={productImages}
          additionalContacts={additionalContacts}
          isInteractive={true}
          showQRCode={true}
          showVCardButtons={true}
          showInstallControl={false}
          publicCardUrl={getPublicCardUrl(card.custom_slug || card.slug, !!card.custom_slug)}
          referralCode={ownerReferralCode}
          onBookAppointment={bookingEnabled ? () => setBookingDialogOpen(true) : undefined}
          onCreateCard={handleCreateCard}
          onEditSection={isEditing ? setEditSection : undefined}
        />

        {/* View Team button */}
        {orgSlug && (
          <div className="px-4 pt-3">
            <Link to={`/team/${orgSlug}`}>
              <Button
                variant="outline"
                className="w-full gap-2 h-11 text-sm font-semibold"
              >
                <Users className="h-4 w-4" />
                View Team Directory
              </Button>
            </Link>
          </div>
        )}
        <div className="pb-8" />

        {/* Bottom spacer keeps the final card action clear of the floating controls and home bar. */}
        <div className="h-[calc(5rem+env(safe-area-inset-bottom))]" />
      </div>

      {isEditing && editSection && (
        <LiveCardSectionEditor card={card} section={editSection} onSaved={refreshCard} onClose={closeSectionEditor} />
      )}

      {/* Floating Save Contact FAB – outside transformed container */}
      {!isEditing && <div className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none">
        <div
          className="pointer-events-none mx-auto max-w-2xl px-6 pb-5 pt-3"
          style={{
            background: `linear-gradient(to top, ${theme?.background || "hsl(var(--background))"} 70%, transparent)`,
            paddingLeft: "max(1.5rem, env(safe-area-inset-left))",
            paddingRight: "max(1.5rem, env(safe-area-inset-right))",
            paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
          }}
        >
          <Button
            className="pointer-events-auto w-full h-12 gap-2 text-base font-semibold rounded-2xl transition-all duration-500 hover:brightness-110 hover:scale-[1.01] active:scale-[0.98] relative overflow-hidden glass-shimmer shadow-lg"
            style={{
              backgroundColor: saveButtonColor,
              ...getLayoutPaletteStyle(theme),
              ...(theme.layoutPalette ? { color: "hsl(var(--primary-foreground))" } : {}),
              boxShadow: `0 8px 30px ${saveButtonColor}50, 0 0 0 1px ${saveButtonColor}30`,
              border: "1px solid var(--glass-border)",
              borderTop: "1px solid var(--glass-border-highlight)",
            }}
            onClick={() => {
              // Trigger vcard download via CardView's exposed handler
              const vcardBtn = document.querySelector('[data-vcard-download]') as HTMLButtonElement;
              if (vcardBtn) vcardBtn.click();
            }}
          >
            <Download className="h-5 w-5 relative z-10" />
            <span className="relative z-10 tracking-wider uppercase text-sm">Save Contact</span>
          </Button>
        </div>
      </div>}

      {!isEditing && (
        <AIChatWidget
          cardId={card.id}
          cardOwnerName={card.full_name}
          chatbotName={(card as any).chatbot_name}
          accentColor={theme?.primary || "#D4AF37"}
        />
      )}

      {bookingEnabled && card && (
        <AppointmentBookingDialog
          open={bookingDialogOpen}
          onOpenChange={setBookingDialogOpen}
          cardId={card.id}
          cardOwnerUserId={card.user_id}
          cardOwnerName={card.full_name}
          accentColor={theme?.primary || "#D4AF37"}
        />
      )}
    </div>
  );
}
