import React, { useState } from "react";
import tileContactPhone from "@/assets/tiles/tile-contact-phone.jpg";
import tileContactEmail from "@/assets/tiles/tile-contact-email.jpg";
import tileContactUrl from "@/assets/tiles/tile-contact-url.jpg";
import tileContactLocation from "@/assets/tiles/tile-contact-location.jpg";
import CardShareDialog from "@/components/CardShareDialog";
import { QuoteBackdrop } from "@/components/dashboard/QuoteBackdrop";
import tileBio from "@/assets/tiles/tile-bio.jpg";
import CardDailyQuote from "@/components/CardDailyQuote";
import DraggableShareFab from "@/components/DraggableShareFab";
import AddToHomeScreenButton from "@/components/AddToHomeScreenButton";
import {
  Mail,
  Phone,
  MapPin,
  Globe,
  Download,
  Share2,
} from "lucide-react";
import { shareEverything } from "@/lib/shareEverything";
import {
  SiFacebook,
  SiMessenger,
  SiInstagram,
  SiX,
  SiYoutube,
  SiTelegram,
  SiTiktok,
  SiWhatsapp,
  SiViber,
  SiSnapchat,
  SiThreads,
  SiPinterest,
  SiDiscord,
} from "react-icons/si";
import { FaLinkedin } from "react-icons/fa";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExpandableText } from "@/components/ui/expandable-text";
import CardExCarousel from "@/components/CardExCarousel";
import CarouselSectionRenderer from "@/components/carousel/CarouselSectionRenderer";
import CardShowcase from "@/components/showcase/CardShowcase";
import { useGlobalProductImages } from "@/hooks/useGlobalProductImages";
import { useGlobalPackageImages } from "@/hooks/useGlobalPackageImages";
import { useGlobalBrochureImages } from "@/hooks/useGlobalBrochureImages";
import { useGlobalTestimonyImages } from "@/hooks/useGlobalTestimonyImages";
import VideoSectionRenderer from "@/components/video/VideoSectionRenderer";
import RiderHeader from "@/components/RiderHeader";
import QRCodeDisplay from "@/components/qr/QRCodeDisplay";
import QRActionRow from "@/components/qr/QRActionRow";
import { getGradientCSS, getPatternCSS, getPatternSize } from "@/components/ThemeCustomizer";
import AdBanner from "@/components/AdBanner";
import { ReferralEarningsBadge } from "@/components/referral/ReferralEarningsBadge";
import { getActiveTheme, CardTheme } from "@/lib/theme";
import { getCardBackgroundPhoto } from "@/lib/cardBackgroundPhoto";
import { getLayoutPaletteStyle } from "@/lib/layoutPalette";
import { getCardAmbientTheme } from "@/lib/ambientThemes";
import { mergeCarouselSettings, type CarouselSettingsData } from "@/lib/carouselTypes";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import EditSectionButton from "@/components/card/EditSectionButton";
import type { CardEditSection } from "@/lib/cardEditSections";

// Fire-and-forget analytics event tracking
const trackCardEvent = (cardId: string, kind: "view" | "qr_scan" | "vcard_download" | "cta_click") => {
  supabase.functions
    .invoke("track-card-event", { body: { card_id: cardId, kind } })
    .catch((err) => console.error(`Failed to track ${kind}:`, err));
};


type CardData = Tables<"cards">;

// Build live name from individual fields so it updates in real-time
const getLiveNameFromCard = (card: CardData | null): string => {
  if (!card) return "";

  const prefix = card.prefix?.trim();
  const first = card.first_name?.trim();
  const middle = card.middle_name?.trim();
  const last = card.last_name?.trim();
  const suffix = card.suffix?.trim();

  const mainParts = [prefix, first, middle, last].filter((part) => part && part.length > 0) as string[];

  let name = mainParts.join(" ");

  if (suffix) {
    name = `${name}, ${suffix}`;
  }

  return name || "Enter your name above";
};

export interface SocialLink {
  id: string;
  kind: string;
  label: string;
  value: string;
  icon: string;
}

export interface ProductImage {
  id: string;
  image_url: string;
  alt_text?: string | null;
  description?: string | null;
  sort_order?: number | null;
}

export interface AdditionalContact {
  id: string;
  kind: "email" | "phone" | "url" | "custom";
  label: string;
  value: string;
  contactType: "work" | "home" | "mobile" | "office" | "other";
}

interface CardViewProps {
  card: CardData;
  socialLinks: SocialLink[];
  productImages: ProductImage[];
  additionalContacts?: AdditionalContact[];
  /** If true, renders interactive elements (links, download buttons). False for preview. */
  isInteractive?: boolean;
  /** If true, shows the QR code section */
  showQRCode?: boolean;
  /** If true, shows the vCard download buttons */
  showVCardButtons?: boolean;
  /** PublicCard consolidates installation into its top panel. */
  showInstallControl?: boolean;
  /** Public card URL for sharing - must be https://tagex.app/c/{slug}, never editor URL */
  publicCardUrl?: string;
  /** Owner's referral code, used by the in-card Share button */
  referralCode?: string | null;
  /** Optional extra CTA rendered at the bottom of the card body */
  bottomAction?: React.ReactNode;
  /** Opens booking; renders a Calendar tile left of the QR code */
  onBookAppointment?: () => void;
  /** Starts signup; renders a Card-Ex logo tile right of the QR code */
  onCreateCard?: () => void;
  /**
   * Tailwind gap class applied on mobile between the bio block and the ad banner.
   * Use any Tailwind gap-* class (e.g. "gap-3", "gap-5", "gap-6"). Default: "gap-5".
   */
  bioBannerGapMobile?: string;
  /**
   * Tailwind responsive gap class applied at the `sm:` breakpoint and up between
   * the bio block and the ad banner. Use a `sm:gap-*` class. Default: "sm:gap-4".
   */
  bioBannerGapDesktop?: string;
  /**
   * Tailwind padding/margin classes applied to the bio + banner section wrapper.
   * Override to tune outer spacing. Default: "px-6 pb-4".
   */
  bioBannerSectionPadding?: string;
  /** Owner editing on the Actual Card: shows a labeled edit button on every section. */
  onEditSection?: (section: CardEditSection) => void;
  /** The page/preview frame paints the stationary photo behind this scrolling card. */
  externalPhotoBackground?: boolean;
}

const iconMap: Record<string, any> = {
  Facebook: SiFacebook,
  Messenger: SiMessenger,
  Linkedin: FaLinkedin,
  Instagram: SiInstagram,
  X: SiX,
  Youtube: SiYoutube,
  Telegram: SiTelegram,
  TikTok: SiTiktok,
  WhatsApp: SiWhatsapp,
  Viber: SiViber,
  Snapchat: SiSnapchat,
  Threads: SiThreads,
  Pinterest: SiPinterest,
  Discord: SiDiscord,
  Globe,
};

// Custom PNG icons (legacy override) - none needed; brand icons cover all platforms
const customIconMap: Record<string, string> = {};

// Brand colors and glow effects for social platforms
const socialBrandConfig: Record<string, { bg: string; glow: string }> = {
  facebook: { 
    bg: "bg-[#1877F2]", 
    glow: "hover:shadow-[0_0_20px_rgba(24,119,242,0.6)]" 
  },
  messenger: {
    bg: "bg-gradient-to-br from-[#00C6FF] to-[#0078FF]",
    glow: "hover:shadow-[0_0_20px_rgba(0,120,255,0.6)]"
  },
  linkedin: { 
    bg: "bg-[#0A66C2]", 
    glow: "hover:shadow-[0_0_20px_rgba(10,102,194,0.5)]" 
  },
  instagram: { 
    bg: "bg-gradient-to-br from-[#833AB4] via-[#E1306C] to-[#FD1D1D]", 
    glow: "hover:shadow-[0_0_24px_rgba(225,48,108,0.6)]" 
  },
  x: { 
    bg: "bg-black", 
    glow: "hover:shadow-[0_0_16px_rgba(255,255,255,0.25)]" 
  },
  youtube: { 
    bg: "bg-[#FF0000]", 
    glow: "hover:shadow-[0_0_20px_rgba(255,0,0,0.5)]" 
  },
  telegram: { 
    bg: "bg-[#26A5E4]", 
    glow: "hover:shadow-[0_0_20px_rgba(38,165,228,0.6)]" 
  },
  tiktok: { 
    bg: "bg-black", 
    glow: "hover:shadow-[0_0_20px_rgba(0,255,255,0.4),0_0_20px_rgba(255,0,80,0.4)]" 
  },
  whatsapp: {
    bg: "bg-[#25D366]",
    glow: "hover:shadow-[0_0_20px_rgba(37,211,102,0.6)]"
  },
  viber: {
    bg: "bg-[#7360F2]",
    glow: "hover:shadow-[0_0_20px_rgba(115,96,242,0.6)]"
  },
  snapchat: {
    bg: "bg-[#FFFC00]",
    glow: "hover:shadow-[0_0_20px_rgba(255,252,0,0.6)]"
  },
  threads: {
    bg: "bg-black",
    glow: "hover:shadow-[0_0_16px_rgba(255,255,255,0.25)]"
  },
  pinterest: {
    bg: "bg-[#E60023]",
    glow: "hover:shadow-[0_0_20px_rgba(230,0,35,0.6)]"
  },
  discord: {
    bg: "bg-[#5865F2]",
    glow: "hover:shadow-[0_0_20px_rgba(88,101,242,0.6)]"
  },
  url: { 
    bg: "bg-[#4285F4]", 
    glow: "hover:shadow-[0_0_16px_rgba(66,133,244,0.5)]" 
  },
};

// Legacy accessor for brand colors only
const socialBrandColors: Record<string, string> = Object.fromEntries(
  Object.entries(socialBrandConfig).map(([k, v]) => [k, v.bg])
);

const contactBrandColors: Record<string, string> = {
  email: "bg-[#EA4335]",
  phone: "bg-[#34A853]",
  website: "bg-[#4285F4]",
  location: "bg-[#FBBC04]",
};

export default function CardView({
  card,
  socialLinks,
  productImages,
  additionalContacts = [],
  isInteractive = false,
  showQRCode = false,
  showVCardButtons = false,
  showInstallControl = true,
  publicCardUrl,
  referralCode,
  bottomAction,
  onBookAppointment,
  onCreateCard,
  bioBannerGapMobile = "gap-3",
  bioBannerGapDesktop = "sm:gap-3",
  bioBannerSectionPadding = "px-6 pb-3",
  onEditSection,
  externalPhotoBackground = false,
}: CardViewProps) {
  // Global product photos shared across all cards (with this card's hide overrides applied)
  const { visibleGlobals } = useGlobalProductImages(card?.id);
  // Global package photos shared across all cards (with this card's hide overrides applied)
  const { visibleGlobals: visibleGlobalPackages } = useGlobalPackageImages(card?.id);
  const { visibleGlobals: visibleGlobalTestimonies } = useGlobalTestimonyImages(card?.id);
  // Global brochure pages shared across all cards (with this card's hide overrides applied)
  const {
    visibleGlobals: visibleGlobalBrochure,
    brochure: globalBrochureMeta,
    sections: globalBrochureSections,
  } = useGlobalBrochureImages(card?.id);

  // Bio expand/collapse (desktop only — mobile always shows full text)
  const [bioExpanded, setBioExpanded] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);

  // Normalize social links whether passed as a prop or loaded from Supabase JSON
  const resolvedSocialLinks: SocialLink[] = React.useMemo(() => {
    // If socialLinks prop exists and has items, use it
    if (socialLinks && socialLinks.length > 0) {
      return socialLinks;
    }

    // Otherwise read from Supabase column card.social_links
    const raw = (card as any).social_links;

    if (!raw) return [];

    // Supabase returns parsed JSON (array)
    if (Array.isArray(raw)) {
      return raw as SocialLink[];
    }

    // If stored as string JSON
    try {
      return JSON.parse(raw) as SocialLink[];
    } catch {
      console.warn("Could not parse card.social_links JSON:", raw);
      return [];
    }
  }, [card, socialLinks]);

  // Use getActiveTheme for A/B variant support
  const theme = getActiveTheme((card.theme ?? null) as unknown as CardTheme | null) || {
    primary: "#D4AF37",
    background: "#0B0B0C",
    text: "#F8F8F8",
  };

  const ambientTheme = getCardAmbientTheme(theme);
  const backgroundPhoto = getCardBackgroundPhoto(theme, card.cover_url);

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

  const handleDownloadVCard = async (includePhoto: boolean) => {
    try {
      const response = await fetch(`https://lorowpouhpjjxembvwyi.supabase.co/functions/v1/generate-vcard`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          card_id: card.id,
          include_photo: includePhoto,
        }),
      });

      if (!response.ok) throw new Error("Failed to generate vCard");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${card.full_name.replace(/\s+/g, "-")}.vcf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Track vCard download for analytics
      trackCardEvent(card.id, "vcard_download");

      toast.success(includePhoto ? "Contact saved with photo!" : "Contact saved without photo");
    } catch (error) {
      console.error("Error downloading vCard:", error);
      toast.error("Failed to save contact");
    }
  };

  // Primary color for RiderHeader gradient ring
  const basePrimary = theme.primary || "#D4AF37";

  return (
    <Card
      data-card-ambient-theme={ambientTheme}
      data-card-layout-palette={theme.layoutPalette}
      className="relative isolate border-0 rounded-2xl shadow-luxury transition-all duration-500 ease-out overflow-visible"
      style={{
        ...getLayoutPaletteStyle(theme),
        ...(theme.windowTint && /^#[0-9a-f]{6}$/i.test(theme.windowTint) ? {
          "--glass-bg": `linear-gradient(145deg, ${theme.windowTint}, ${theme.windowTint})`,
          "--glass-bg-solid": theme.windowTint,
        } : {}),
        ...(backgroundPhoto && externalPhotoBackground ? { background: "transparent" } : ambientTheme === "classic"
          ? getBackgroundStyle()
          : { background: `color-mix(in srgb, ${theme.background || "#010309"} 18%, transparent)` }),
        color: theme?.text || undefined,
        fontFamily: theme?.font ? `"${theme.font}", sans-serif` : undefined,
        boxShadow: `var(--shadow-luxury), 0 0 0 1px ${basePrimary}15`,
      }}
    >
      {backgroundPhoto && !externalPhotoBackground && (
        <div aria-hidden="true" className="card-photographic-backdrop" style={{ zIndex: -1 }}>
          <div className="card-photographic-scene" style={{ backgroundImage: `url(${JSON.stringify(backgroundPhoto)})` }} />
        </div>
      )}
      {/* Header using RiderHeader component */}
      {onEditSection && (
        <EditSectionButton label="Edit photos & logo" onClick={() => onEditSection("photos")} />
      )}
      <RiderHeader
        coverUrl={card.cover_url}
        avatarUrl={card.avatar_url}
        companyLogoUrl={card.logo_url}
        imageCarousels={(card as any).image_carousels}
        name={getLiveNameFromCard(card)}
        title={card.title || undefined}
        primaryColor={basePrimary}
        avatarDisplayMode={theme.avatarDisplayMode}
        logoDisplayMode={theme.logoDisplayMode}
      />

      {/* Everything below the header – normal stacking, avatar/logo stay above because of z-index in RiderHeader */}
      <div className="relative z-0">
        {onEditSection && (
          <EditSectionButton label="Edit name & bio" onClick={() => onEditSection("basics")} />
        )}
        {/* Daily quote + Bible verse (shown unless owner opted out) */}
        {(card as any).show_daily_quote !== false && (
          <CardDailyQuote accentColor={basePrimary} />
        )}
        {/* Company + Bio with equal square Ad Banner column */}
        {(card.company || card.bio || (card as any).ad_banner) && (() => {
          const hasBanner = !!(card as any).ad_banner;
          return (
          <div className={`${bioBannerSectionPadding} transition-[padding,gap,margin] duration-300 ease-out motion-reduce:transition-none`}>
            <div className={`flex flex-col ${bioBannerGapMobile} ${bioBannerGapDesktop} transition-[gap,margin] duration-300 ease-out motion-reduce:transition-none`}>
              {(card.company || card.bio) && (
                <div
                  className="relative w-full min-w-0 rounded-2xl p-3 sm:p-4 sm:px-5 animate-slide-up-fade glass-shimmer overflow-hidden flex flex-col"
                  lang="en"
                  style={{
                    background: "var(--glass-bg)",
                    backdropFilter: "blur(var(--glass-blur))",
                    WebkitBackdropFilter: "blur(var(--glass-blur))",
                    border: "1px solid var(--glass-border)",
                    borderTop: "1px solid var(--glass-border-highlight)",
                    boxShadow: "var(--glass-inner-glow), var(--glass-shadow)",
                  }}
                >
                  {(card.theme as any)?.showBioBackground !== false && (
                    <QuoteBackdrop src={tileBio} objectPosition="right" parallax />
                  )}
                  <div className="relative z-10 flex flex-col">
                  {card.company && (
                    <p
                      className="text-[11px] sm:text-base text-foreground/80 uppercase font-light leading-snug text-balance break-words [overflow-wrap:break-word] hyphens-auto line-clamp-2"
                      style={{ letterSpacing: "0.1em", wordBreak: "normal" }}
                    >
                      {card.company}
                    </p>
                  )}
                  {card.company && card.bio && (
                    <div
                      className="my-3 h-[1px] w-full animate-gold-pulse flex-shrink-0"
                      style={{
                        background: `linear-gradient(90deg, transparent 0%, ${basePrimary}60 20%, ${basePrimary} 50%, ${basePrimary}60 80%, transparent 100%)`,
                        boxShadow: `0 0 6px ${basePrimary}40, 0 0 12px ${basePrimary}20`,
                      }}
                    />
                  )}
                  {card.bio && (
                    <>
                      {/* Mobile: clamp with Read full bio toggle */}
                      <div className="sm:hidden">
                        <ExpandableText
                          text={card.bio}
                          lines={4}
                          expanded={bioExpanded}
                          className="text-sm text-foreground/70 leading-relaxed break-words [overflow-wrap:break-word] hyphens-auto text-pretty"
                          style={{ wordBreak: "normal" }}
                        />
                        {card.bio.length > 160 && (
                          <button
                            type="button"
                            onClick={() => setBioExpanded((v) => !v)}
                            className="mt-2 inline-flex h-9 min-w-[9rem] items-center justify-center rounded-full border border-primary/40 bg-primary/10 px-4 text-[11px] font-semibold uppercase tracking-widest transition-colors hover:bg-primary/20"
                            style={{ color: basePrimary }}
                          >
                            {bioExpanded ? "Show less" : "Read full bio"}
                          </button>
                        )}
                      </div>
                      {/* Desktop: clamp to 4 lines with Read more toggle */}
                      <div className="hidden sm:block">
                        <ExpandableText
                          text={card.bio}
                          lines={4}
                          expanded={bioExpanded}
                          className="text-sm text-foreground/70 leading-relaxed break-words [overflow-wrap:break-word] hyphens-auto text-pretty"
                          style={{ wordBreak: "normal" }}
                        />
                        {card.bio.length > 160 && (
                          <button
                            type="button"
                            onClick={() => setBioExpanded((v) => !v)}
                            className="mt-2 inline-flex h-9 min-w-[9rem] items-center justify-center rounded-full border border-primary/40 bg-primary/10 px-4 text-[11px] font-semibold uppercase tracking-widest transition-colors hover:bg-primary/20"
                            style={{ color: basePrimary }}
                          >
                            {bioExpanded ? "Show less" : "Read full bio"}
                          </button>
                        )}
                      </div>
                    </>
                  )}
                  </div>
                </div>
              )}
              {hasBanner && (
                <div className="w-full min-w-0">
                  <AdBanner banner={(card as any).ad_banner} accentColor={basePrimary} />
                </div>
              )}
            </div>
          </div>
          );
        })()}

        {onEditSection && (
          <EditSectionButton
            label={(card as any).ad_banner ? "Edit featured media" : "Add featured media"}
            empty={!(card as any).ad_banner}
            onClick={() => onEditSection("media")}
          />
        )}

        {/* Referral Earnings Badge — public proof of successful referrals */}
        {card?.id && (card as any).show_referral_earnings && <ReferralEarningsBadge cardId={card.id} variant="card" />}

        {onEditSection && (
          <EditSectionButton label="Edit showcase" onClick={() => onEditSection("showcase")} />
        )}
        {/* Showcase — Company Brochure, Videos, Products, Packages, Testimonies */}
        <div>
          <CardShowcase
            card={card}
            globals={{
              brochure: visibleGlobalBrochure as any,
              brochureTitle: globalBrochureMeta?.title ?? null,
              brochureIntro: globalBrochureMeta?.intro ?? null,
              brochurePageShape: globalBrochureMeta?.page_shape ?? "portrait",
              brochureSections: globalBrochureSections as any,
              products: visibleGlobals as any,
              packages: visibleGlobalPackages as any,
              testimonies: visibleGlobalTestimonies as any,
            }}
            isInteractive={isInteractive}
            shareUrl={publicCardUrl}
          />
        </div>

        {onEditSection && (
          <EditSectionButton
            label={resolvedSocialLinks.length > 0 ? "Edit social links" : "Add social links"}
            empty={resolvedSocialLinks.length === 0}
            onClick={() => onEditSection("social")}
          />
        )}

        {/* Gold Divider + Section Label before Social Links */}
        {resolvedSocialLinks.length > 0 && (
          <div className="px-6 pt-3 pb-1">
            <div className="h-[3px] w-full animate-gold-pulse rounded-full glass-shimmer" style={{ background: `linear-gradient(90deg, transparent 0%, ${basePrimary}80 30%, ${basePrimary} 50%, ${basePrimary}80 70%, transparent 100%)`, boxShadow: `0 0 8px ${basePrimary}60, 0 0 20px ${basePrimary}30` }} />
            <p className="text-[10px] tracking-[0.2em] uppercase font-medium text-center mt-3 mb-1" style={{ backgroundImage: `linear-gradient(135deg, ${basePrimary}, #ffffff80)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>Connect</p>
          </div>
        )}

        {/* Social Media Links */}
        {resolvedSocialLinks.length > 0 && (
          <div className="flex flex-wrap gap-3 justify-center px-6 pb-3">
            {resolvedSocialLinks.map((link, index) => {
              const kindToIconName: Record<string, string> = {
                facebook: "Facebook", messenger: "Messenger", linkedin: "Linkedin",
                instagram: "Instagram", x: "X", twitter: "X", youtube: "Youtube",
                telegram: "Telegram", tiktok: "TikTok", whatsapp: "WhatsApp",
                viber: "Viber", snapchat: "Snapchat", threads: "Threads",
                pinterest: "Pinterest", discord: "Discord", url: "Globe", website: "Globe",
              };
              const iconKey = iconMap[link.icon] ? link.icon : kindToIconName[(link.kind || "").toLowerCase()] || link.icon;
              const IconComponent = iconMap[iconKey];
              const customIconSrc = customIconMap[iconKey];
              const brandConfig = socialBrandConfig[link.kind] || { bg: "bg-primary", glow: "hover:shadow-[0_0_16px_rgba(212,175,55,0.5)]" };
              const bounceDelay = `${index * 0.08}s`;

              const iconContainerClasses = `
                flex h-12 w-12 items-center justify-center rounded-full 
                ${brandConfig.bg} ${brandConfig.glow}
                hover:scale-110 active:scale-95 active:opacity-80
                transition-all duration-300 ease-out
                cursor-pointer shadow-lg
                animate-slide-up-fade
              `.trim().replace(/\s+/g, ' ');

              const renderIcon = () => {
                if (customIconSrc) {
                  return <img src={customIconSrc} alt={link.label} className="h-6 w-6 object-contain" />;
                }
                const Icon = IconComponent || Globe;
                return <Icon className="h-6 w-6 text-white" />;
              };

              if (isInteractive) {
                return (
                  <a
                    key={link.id}
                    href={link.value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={iconContainerClasses}
                    style={{ animationDelay: bounceDelay }}
                    title={link.label}
                    onClick={() => trackCardEvent(card.id, "cta_click")}
                  >
                    {renderIcon()}
                  </a>
                );
              }

              return (
                <div
                  key={link.id}
                  className={iconContainerClasses}
                  style={{ animationDelay: bounceDelay }}
                  title={link.label}
                >
                  {renderIcon()}
                </div>
              );
            })}
          </div>
        )}

        {onEditSection && (() => {
          const hasContacts = !!(card.email || card.phone || card.website || card.location || additionalContacts.length > 0);
          return (
            <EditSectionButton
              label={hasContacts ? "Edit contacts" : "Add contacts"}
              empty={!hasContacts}
              onClick={() => onEditSection("contacts")}
            />
          );
        })()}

        {/* Unified Contact Buttons (primary + additional together) */}
        {(card.email || card.phone || card.website || card.location || additionalContacts.length > 0) && (
          <>
            {/* Gold Divider + Section Label before Contacts */}
            <div className="px-6 pt-3 pb-1">
              <div className="h-[3px] w-full animate-gold-pulse rounded-full glass-shimmer" style={{ background: `linear-gradient(90deg, transparent 0%, ${basePrimary}80 30%, ${basePrimary} 50%, ${basePrimary}80 70%, transparent 100%)`, boxShadow: `0 0 8px ${basePrimary}60, 0 0 20px ${basePrimary}30` }} />
              <p className="text-[10px] tracking-[0.2em] uppercase font-medium text-center mt-3 mb-1" style={{ backgroundImage: `linear-gradient(135deg, ${basePrimary}, #ffffff80)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>Contact</p>
            </div>
            <div className="px-6 pb-3">
            {(() => {
              type CombinedKind = "email" | "phone" | "url" | "custom";

              interface CombinedContact {
                id: string;
                source: "primary" | "additional";
                kind: CombinedKind;
                label: string;
                sublabel: string;
                icon: React.ReactNode;
                colorClass: string;
                href?: string;
                additionalIndex?: number;
              }

              const contacts: CombinedContact[] = [];

              if (card.email) {
                contacts.push({
                  id: "primary-email",
                  source: "primary",
                  kind: "email",
                  label: card.email,
                  sublabel: "Personal",
                  icon: <Mail className="h-6 w-6 text-white" />,
                  colorClass: contactBrandColors.email,
                  href: `mailto:${card.email}`,
                });
              }

              if (card.phone) {
                contacts.push({
                  id: "primary-phone",
                  source: "primary",
                  kind: "phone",
                  label: card.phone,
                  sublabel: "Mobile",
                  icon: <Phone className="h-6 w-6 text-white" />,
                  colorClass: contactBrandColors.phone,
                  href: `tel:${card.phone}`,
                });
              }

              if (card.website) {
                contacts.push({
                  id: "primary-website",
                  source: "primary",
                  kind: "url",
                  label: card.website,
                  sublabel: "Website",
                  icon: <Globe className="h-6 w-6 text-white" />,
                  colorClass: contactBrandColors.website,
                  href: card.website,
                });
              }

              if (card.location) {
                contacts.push({
                  id: "primary-location",
                  source: "primary",
                  kind: "custom",
                  label: card.location,
                  sublabel: "Location",
                  icon: <MapPin className="h-6 w-6 text-white" />,
                  colorClass: contactBrandColors.location,
                });
              }

              const getTypeLabel = (type: AdditionalContact["contactType"]) => {
                switch (type) {
                  case "work": return "Work";
                  case "home": return "Home";
                  case "mobile": return "Mobile";
                  case "office": return "Office";
                  default: return "Other";
                }
              };

              const getContactIcon = (kind: AdditionalContact["kind"]) => {
                switch (kind) {
                  case "email": return <Mail className="h-6 w-6 text-white" />;
                  case "phone": return <Phone className="h-6 w-6 text-white" />;
                  case "url": return <Globe className="h-6 w-6 text-white" />;
                  default: return <MapPin className="h-6 w-6 text-white" />;
                }
              };

              const getContactColor = (kind: AdditionalContact["kind"]) => {
                switch (kind) {
                  case "email": return contactBrandColors.email;
                  case "phone": return contactBrandColors.phone;
                  case "url": return contactBrandColors.website;
                  default: return contactBrandColors.location;
                }
              };

              const getHref = (kind: AdditionalContact["kind"], value: string) => {
                if (!value) return undefined;
                switch (kind) {
                  case "email": return `mailto:${value}`;
                  case "phone": return `tel:${value}`;
                  case "url": return value;
                  default: return undefined;
                }
              };

              additionalContacts.forEach((contact, index) => {
                if (!contact.value) return;
                contacts.push({
                  id: contact.id,
                  source: "additional",
                  kind: contact.kind,
                  label: contact.value,
                  sublabel: getTypeLabel(contact.contactType),
                  icon: getContactIcon(contact.kind),
                  colorClass: getContactColor(contact.kind),
                  href: getHref(contact.kind, contact.value),
                  additionalIndex: index,
                });
              });

              const kindRank = (kind: CombinedKind) => {
                switch (kind) {
                  case "email": return 1;
                  case "phone": return 2;
                  case "url": return 3;
                  default: return 4;
                }
              };

              contacts.sort((a, b) => {
                const kd = kindRank(a.kind) - kindRank(b.kind);
                if (kd !== 0) return kd;
                const sd = (a.source === "primary" ? 0 : 1) - (b.source === "primary" ? 0 : 1);
                if (sd !== 0) return sd;
                if (a.source === "additional" && b.source === "additional") {
                  return (a.additionalIndex ?? 0) - (b.additionalIndex ?? 0);
                }
                return 0;
              });

              return (
                <div className="grid grid-cols-2 gap-2.5">
                  {contacts.map((item, index) => {
                    const delay = 0.08 + index * 0.08;
                    const handleClick =
                      isInteractive && item.href
                        ? () => {
                            trackCardEvent(card.id, "cta_click");
                            if (item.kind === "url") {
                              window.open(item.href, "_blank");
                            } else {
                              window.open(item.href);
                            }
                          }
                        : undefined;

                    return (
                      <div
                        key={item.id}
                        className="animate-slide-up-fade"
                        style={{ animationDelay: `${delay}s`, animationFillMode: "backwards" }}
                      >
                        <ContactTile
                          icon={item.icon}
                          label={item.label}
                          sublabel={item.sublabel}
                          colorClass={item.colorClass}
                          kind={item.kind}
                          onClick={handleClick}
                          isInteractive={isInteractive}
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })()}
            </div>
          </>
        )}

        {onEditSection && (
          <EditSectionButton label="Edit QR code" onClick={() => onEditSection("qr")} />
        )}

        {/* QR Code */}
        {showQRCode && card.public_url && (
          <>
            <div className="px-6 py-3">
              <div className="h-[3px] w-full animate-gold-pulse rounded-full glass-shimmer" style={{ background: `linear-gradient(90deg, transparent 0%, ${basePrimary}80 30%, ${basePrimary} 50%, ${basePrimary}80 70%, transparent 100%)`, boxShadow: `0 0 8px ${basePrimary}60, 0 0 20px ${basePrimary}30` }} />
            </div>
            {(onBookAppointment || onCreateCard) ? (
              <QRActionRow
                url={card.public_url}
                qrSettings={theme?.qr}
                accent={basePrimary}
                showDownload={isInteractive}
                downloadFileName={`${card.full_name?.replace(/\s+/g, "-") || "card"}-qr`}
                onBookAppointment={onBookAppointment}
                onCreateCard={onCreateCard}
              />
            ) : (
            <div className="px-6 flex flex-col items-center gap-3 py-2 transition-colors duration-500">
              <QRCodeDisplay
                url={card.public_url}
                settings={theme?.qr}
                size={192}
                className="transition-all duration-300"
                showDownload={isInteractive}
                downloadFileName={`${card.full_name?.replace(/\s+/g, "-") || "card"}-qr`}
              />
              <p className="text-xs text-muted-foreground tracking-widest uppercase font-light">Scan to view this card</p>
            </div>
            )}
          </>
        )}

        {onEditSection && (
          <div className="mx-6 mt-3 rounded-2xl border border-primary/40 bg-background/80 py-3">
            <p className="px-4 pb-1 text-center text-sm font-semibold text-foreground">More card settings</p>
            <EditSectionButton label="Colors & background" onClick={() => onEditSection("design")} />
            <EditSectionButton label="Custom link & features" onClick={() => onEditSection("link")} />
            <EditSectionButton label="Chat assistant" onClick={() => onEditSection("assistant")} />
          </div>
        )}

        {/* Bottom padding */}
        <div className="h-6" />
      </div>

      {/* Save Contact Button – hidden trigger for floating FAB in PublicCard */}
      {isInteractive && showVCardButtons && (
        <button
          data-vcard-download
          className="sr-only"
          onClick={() => handleDownloadVCard(true)}
          aria-hidden="true"
          tabIndex={-1}
        />
      )}

      {/* Save Contact Button – visible only in editor preview */}
      {!isInteractive && (
        <div className="px-6 pb-5 pt-1">
          <button
            className="w-full h-12 text-white text-base font-semibold rounded-2xl relative overflow-hidden glass-shimmer"
            style={{
              backgroundColor: theme.buttonColor || theme.primary || "#22c55e",
              ...(theme.layoutPalette ? { color: "hsl(var(--primary-foreground))" } : {}),
              boxShadow: `0 8px 30px ${(theme.buttonColor || theme.primary || "#22c55e")}50`,
              border: "1px solid var(--glass-border)",
              borderTop: "1px solid var(--glass-border-highlight)",
            }}
          >
            <span className="relative z-10 tracking-wider uppercase text-sm">Save Contact</span>
          </button>
        </div>
      )}

      {isInteractive && publicCardUrl && !shareDialogOpen && !onEditSection && (
        <>
          {showInstallControl && <AddToHomeScreenButton label="Install Card-Ex" floating />}
          <DraggableShareFab onClick={() => setShareDialogOpen(true)} />
        </>
      )}

      {isInteractive && publicCardUrl && (
        <CardShareDialog
          open={shareDialogOpen}
          onOpenChange={setShareDialogOpen}
          cardId={(card as any)?.id}
          fullName={(card as any)?.full_name}
          primaryUrl={
            (card as any)?.custom_slug
              ? `https://tagex.app/${(card as any).custom_slug}`
              : publicCardUrl
          }
          altUrl={
            (card as any)?.custom_slug && publicCardUrl && !publicCardUrl.endsWith(`/${(card as any).custom_slug}`)
              ? publicCardUrl
              : null
          }
          referralCode={referralCode || null}
          qrSettings={(card as any)?.theme?.qr}
          slugForFile={(card as any)?.custom_slug || (card as any)?.slug}
        />
      )}

      {bottomAction && (
        <div className={isInteractive ? "px-6 pb-5 pt-1" : "px-6 pb-5 pt-0"}>
          {bottomAction}
        </div>
      )}
    </Card>
  );
}

interface ContactTileProps {
  icon: React.ReactNode;
  label: string;
  sublabel: string;
  colorClass: string;
  kind?: string;
  onClick?: () => void;
  isInteractive?: boolean;
}

// Same kind => same backdrop, so e.g. two phone numbers always match.
const CONTACT_TILE_BACKDROPS: Record<string, string> = {
  phone: tileContactPhone,
  email: tileContactEmail,
  url: tileContactUrl,
  custom: tileContactLocation,
};

function ContactTile({ icon, label, sublabel, colorClass, kind, onClick, isInteractive }: ContactTileProps) {
  const backdrop = kind ? CONTACT_TILE_BACKDROPS[kind] : undefined;
  const content = (
    <>
    {backdrop && (
      <>
        <img src={backdrop} alt="" aria-hidden="true" loading="lazy" width={992} height={672}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ filter: "brightness(1.12) contrast(1.06) saturate(1.18)" }} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(62% 58% at 50% 60%, hsl(var(--background) / 0.6), transparent 72%), linear-gradient(180deg, hsl(var(--background) / 0.38), hsl(var(--background) / 0.58))" }} />
      </>
    )}
    <div className="relative z-10 flex flex-col items-center gap-2 py-3 px-2">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full ${colorClass} group-hover:scale-110 transition-all duration-300 shadow-md`}
      >
        {icon}
      </div>
      <div className="text-center min-w-0 w-full">
        <p className="text-[11px] text-muted-foreground tracking-[0.15em] uppercase font-medium mb-0.5">{sublabel}</p>
        <p className="text-xs font-medium truncate group-hover:text-primary transition-colors duration-300">
          {label}
        </p>
      </div>
    </div>
    </>
  );

  const wrapperClasses = "group relative overflow-hidden w-full rounded-2xl transition-all duration-300 hover:scale-[1.03] active:scale-[0.97] cursor-pointer glass-shimmer";
  const wrapperStyle: React.CSSProperties = {
    background: "var(--glass-bg)",
    backdropFilter: "blur(var(--glass-blur))",
    WebkitBackdropFilter: "blur(var(--glass-blur))",
    border: "1px solid var(--glass-border)",
    borderTop: "1px solid var(--glass-border-highlight)",
    boxShadow: "var(--glass-inner-glow), var(--glass-shadow)",
  };

  if (isInteractive && onClick) {
    return (
      <button onClick={onClick} className={wrapperClasses} style={wrapperStyle}>
        {content}
      </button>
    );
  }

  return (
    <div className={wrapperClasses} style={wrapperStyle}>
      {content}
    </div>
  );
}
