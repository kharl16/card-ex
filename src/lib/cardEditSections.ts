/** Parts of the Actual Card an owner can edit in place. */
export type CardEditSection =
  | "photos"
  | "basics"
  | "media"
  | "showcase"
  | "social"
  | "contacts"
  | "qr"
  | "design"
  | "link"
  | "assistant";

export const CARD_EDIT_TITLES: Record<CardEditSection, string> = {
  photos: "Cover, profile photo & logo",
  basics: "Name, title, company & bio",
  media: "Featured photo or video",
  showcase: "Showcase",
  social: "Social links",
  contacts: "Contact details",
  qr: "QR code",
  design: "Colors & background",
  link: "Custom link & features",
  assistant: "Chat assistant",
};
