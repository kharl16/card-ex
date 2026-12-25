/**
 * Card Snapshot - Single source of truth for card data serialization
 * 
 * Used for:
 * - Save as Template
 * - Apply Template to New Card
 * - Duplicate Card to Another User
 * 
 * This ensures complete fidelity between Editor → Preview → Actual Card
 */

import type { CarouselSettingsData } from "@/lib/carouselTypes";

export interface CardLink {
  kind: string;
  label: string;
  value: string;
  icon?: string | null;
  sort_index?: number | null;
}

export interface SocialLink {
  kind: string;
  label: string;
  url?: string;
  value?: string;
}

/**
 * Unified carousel image shape used for ALL carousel sections
 * (products, packages, testimonies)
 */
export interface CarouselImage {
  url: string;
  alt?: string | null;
  order?: number;
  description?: string | null;
  shareText?: string | null;
  srp?: string | null;
  hidden?: boolean;
}

/**
 * Complete Card Snapshot - contains everything needed to recreate a card
 */
export interface CardSnapshot {
  // Theme (includes colors, fonts, gradients, patterns, QR settings, display modes)
  theme: Record<string, any>;
  
  // Carousel master switch
  carousel_enabled: boolean;
  
  // Design assets (image URLs)
  cover_url: string | null;
  logo_url: string | null;
  avatar_url: string | null;
  image_carousels: Record<string, any> | null;
  show_daily_quote: boolean;
  show_referral_earnings: boolean;
  
  // Identity fields
  full_name: string | null;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  prefix: string | null;
  suffix: string | null;
  
  // Professional info
  title: string | null;
  company: string | null;
  bio: string | null;
  
  // Contact info
  email: string | null;
  phone: string | null;
  website: string | null;
  location: string | null;
  
  // Social links (JSONB on cards table)
  social_links: SocialLink[] | null;
  
  // Card links (from card_links table - social media, additional contacts)
  card_links: CardLink[];
  
  // Carousel settings (full object with all 3 sections)
  carousel_settings: Partial<CarouselSettingsData> | null;
  
  // Carousel images - ALL use unified CarouselImage shape {url, alt, order}
  product_images: CarouselImage[];
  package_images: CarouselImage[];
  testimony_images: CarouselImage[];
  
  // Video items
  video_items: any[];

  // Company brochure images + showcase presentation style
  brochure_images: CarouselImage[];
  showcase_display_mode: string;
  
  
  // Source reference
  source_card_id: string | null;
}

/**
 * Build a complete snapshot from a card object.
 * All data comes from the card row JSON columns (product_images, package_images, testimony_images).
 * 
 * @param card - The card row from database
 * @param cardLinks - Optional card_links fetched from the card_links table
 */
export function buildCardSnapshot(
  card: Record<string, any>,
  cardLinks?: CardLink[]
): CardSnapshot {
  // Deep copy theme to avoid mutations, remove QR data/URL (new cards generate their own)
  const theme = card.theme ? JSON.parse(JSON.stringify(card.theme)) : {};
  if (theme.qrSettings) {
    delete theme.qrSettings.data;
    delete theme.qrSettings.url;
  }
  // Visual ambience belongs to the design; dashboard syncing belongs to the owner.
  delete theme.dashboardThemeSync;
  delete theme.layoutKeepCover;
  delete theme.layoutTemplateId;
  delete theme.layoutTemplateName;
  
  /**
   * Normalize any carousel image array to unified {url, alt, order} shape
   * Supports legacy shapes: {image_url, alt_text, sort_order} and {url, alt, order}
   * Logs which items are stripped because they were marked hidden.
   */
  const normalizeCarouselImages = (raw: unknown, sectionLabel: string): CarouselImage[] => {
    if (!raw || !Array.isArray(raw)) return [];

    const result: CarouselImage[] = [];
    const hiddenStripped: Array<{ index: number; url: string | null; alt: string | null }> = [];
    const noUrlSkipped: number[] = [];

    raw.forEach((img: any, idx: number) => {
      const imageUrl =
        (typeof img?.url === "string" && img.url) ||
        (typeof img?.image_url === "string" && img.image_url) ||
        null;

      if (!imageUrl) {
        noUrlSkipped.push(idx);
        return;
      }

      // Skip items explicitly hidden by the owner — they should not propagate
      // to templates or duplicated cards.
      if (img?.hidden === true) {
        hiddenStripped.push({
          index: idx,
          url: imageUrl,
          alt: (img?.alt ?? img?.alt_text ?? null) as string | null,
        });
        return;
      }

      result.push({
        url: imageUrl,
        alt: (img?.alt ?? img?.alt_text ?? null) as string | null,
        order: (img?.order ?? img?.sort_order ?? idx) as number,
        description: (img?.description ?? img?.desc ?? null) as string | null,
        shareText: (img?.shareText ?? img?.share_text ?? img?.caption ?? null) as string | null,
        srp: (img?.srp ?? img?.SRP ?? img?.price_srp ?? null) as string | null,
      });
    });

    console.log(
      `[cardSnapshot] ${sectionLabel}: input=${raw.length}, kept=${result.length}, hiddenStripped=${hiddenStripped.length}, noUrlSkipped=${noUrlSkipped.length}`,
      { hiddenStripped, noUrlSkipped }
    );

    return result;
  };

  console.groupCollapsed(
    `[cardSnapshot] Building snapshot for card ${card.id ?? "(new)"} — stripping hidden carousel items`
  );

  // Extract all carousel images using unified normalizer (hidden items excluded)
  const productImages = normalizeCarouselImages(card.product_images, "product_images");
  const packageImages = normalizeCarouselImages(card.package_images, "package_images");
  const testimonyImages = normalizeCarouselImages(card.testimony_images, "testimony_images");

  // Deep-copy carousel_settings and strip hidden images from any embedded image
  // arrays so per-section settings (CTA, background, table, etc.) carry over
  // correctly without leaking hidden items.
  let carouselSettings: any = null;
  if (card.carousel_settings) {
    try {
      carouselSettings = JSON.parse(JSON.stringify(card.carousel_settings));
      for (const key of ["products", "packages", "testimonies", "videos"]) {
        const section = carouselSettings?.[key];
        if (section && Array.isArray(section.images)) {
          const before = section.images.length;
          const hiddenInSettings = section.images
            .map((img: any, i: number) => ({ i, img }))
            .filter(({ img }: any) => img?.hidden === true)
            .map(({ i, img }: any) => ({
              index: i,
              url: img?.url ?? img?.image_url ?? null,
            }));
          section.images = section.images.filter((img: any) => img?.hidden !== true);
          console.log(
            `[cardSnapshot] carousel_settings.${key}.images: before=${before}, after=${section.images.length}, hiddenStripped=${hiddenInSettings.length}`,
            { hiddenInSettings }
          );
        }
      }
    } catch (err) {
      console.warn("[cardSnapshot] Failed to deep-copy carousel_settings, using as-is", err);
      carouselSettings = card.carousel_settings;
    }
  }

  console.groupEnd();



  
  // Extract social links from JSONB
  let socialLinks: SocialLink[] | null = null;
  if (card.social_links) {
    if (Array.isArray(card.social_links)) {
      socialLinks = card.social_links;
    } else {
      try {
        socialLinks = JSON.parse(card.social_links);
      } catch {
        socialLinks = null;
      }
    }
  }
  
  // Format card links
  const formattedCardLinks: CardLink[] = (cardLinks || []).map((link, idx) => ({
    kind: link.kind,
    label: link.label,
    value: link.value,
    icon: link.icon || null,
    sort_index: link.sort_index ?? idx,
  }));
  
  return {
    theme,
    carousel_enabled: card.carousel_enabled ?? true,
    
    // Design assets
    cover_url: card.cover_url || null,
    logo_url: card.logo_url || null,
    avatar_url: card.avatar_url || null,
    image_carousels: card.image_carousels || null,
    show_daily_quote: (card as any).show_daily_quote ?? false,
    show_referral_earnings: (card as any).show_referral_earnings ?? false,
    
    // Identity
    full_name: card.full_name || null,
    first_name: card.first_name || null,
    middle_name: card.middle_name || null,
    last_name: card.last_name || null,
    prefix: card.prefix || null,
    suffix: card.suffix || null,
    
    // Professional
    title: card.title || null,
    company: card.company || null,
    bio: card.bio || null,
    
    // Contact
    email: card.email || null,
    phone: card.phone || null,
    website: card.website || null,
    location: card.location || null,
    
    // Links
    social_links: socialLinks,
    card_links: formattedCardLinks,
    
    // Carousel settings (full object)
    carousel_settings: carouselSettings,
    
    // Carousel images
    product_images: productImages,
    package_images: packageImages,
    testimony_images: testimonyImages,
    
    // Video items
    video_items: Array.isArray(card.video_items) ? card.video_items : [],

    // Brochure + showcase style
    brochure_images: normalizeCarouselImages(card.brochure_images, "brochure_images"),
    showcase_display_mode: (card as any).showcase_display_mode || "immersive",
    
    // Source reference
    source_card_id: card.id || null,
  };
}

/**
 * Build insert data for a new card from a snapshot
 * 
 * @param snapshot - The card snapshot
 * @param userId - The user_id for the new card
 * @param slug - The unique slug for the new card
 * @param overrides - Optional field overrides (e.g., custom full_name)
 */
export function buildCardInsertFromSnapshot(
  snapshot: CardSnapshot,
  userId: string,
  slug: string,
  overrides?: Partial<{
    full_name: string;
    owner_name: string;
    is_published: boolean;
  }>
): Record<string, any> {
  return {
    user_id: userId,
    slug,
    is_published: overrides?.is_published ?? false,
    custom_slug: null, // New cards start without custom slug
    views_count: 0,
    unique_views: 0,
    
    // Theme
    theme: snapshot.theme,
    carousel_enabled: snapshot.carousel_enabled,
    
    // Design assets
    cover_url: snapshot.cover_url,
    logo_url: snapshot.logo_url,
    avatar_url: snapshot.avatar_url,
    image_carousels: snapshot.image_carousels,
    show_daily_quote: snapshot.show_daily_quote ?? false,
    show_referral_earnings: snapshot.show_referral_earnings ?? false,
    
    // Identity - use override or snapshot
    full_name: overrides?.full_name || snapshot.full_name || "New Card",
    first_name: snapshot.first_name,
    middle_name: snapshot.middle_name,
    last_name: snapshot.last_name,
    prefix: snapshot.prefix,
    suffix: snapshot.suffix,
    owner_name: overrides?.owner_name || snapshot.full_name,
    
    // Professional
    title: snapshot.title,
    company: snapshot.company,
    bio: snapshot.bio,
    
    // Contact
    email: snapshot.email,
    phone: snapshot.phone,
    website: snapshot.website,
    location: snapshot.location,
    
    // Social links (JSONB)
    social_links: snapshot.social_links,
    
    // Carousel settings (JSONB - complete object)
    carousel_settings: snapshot.carousel_settings,
    
    // Carousel images (JSONB)
    product_images: snapshot.product_images,
    package_images: snapshot.package_images,
    testimony_images: snapshot.testimony_images,
    
    // Video items (JSONB)
    video_items: snapshot.video_items,

    // Brochure + showcase style
    brochure_images: snapshot.brochure_images ?? [],
    showcase_display_mode: snapshot.showcase_display_mode ?? "immersive",
    
    // Card type
    card_type: 'publishable',
  };
}

/**
 * Build card_links insert data from a snapshot
 * 
 * @param snapshot - The card snapshot
 * @param newCardId - The ID of the newly created card
 */
export function buildCardLinksInsertFromSnapshot(
  snapshot: CardSnapshot,
  newCardId: string
): Array<{
  card_id: string;
  kind: "phone" | "sms" | "email" | "url" | "whatsapp" | "messenger" | "telegram" | "viber" | "facebook" | "instagram" | "tiktok" | "x" | "youtube" | "linkedin" | "custom";
  label: string;
  value: string;
  icon: string | null;
  sort_index: number;
}> {
  return snapshot.card_links.map((link, index) => ({
    card_id: newCardId,
    kind: link.kind as "phone" | "sms" | "email" | "url" | "whatsapp" | "messenger" | "telegram" | "viber" | "facebook" | "instagram" | "tiktok" | "x" | "youtube" | "linkedin" | "custom",
    label: link.label,
    value: link.value,
    icon: link.icon || null,
    sort_index: link.sort_index ?? index,
  }));
}
