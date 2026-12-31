export type InquiryField = readonly [string, unknown];

/** Plain-text owner notification; the visitor's reply address is set separately. */
export function buildOwnerNotificationText(cardName: string | null | undefined, fields: InquiryField[]) {
  const lines = fields
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "")
    .map(([label, value]) => `${label}: ${String(value)}`);
  return [
    "New inquiry through a Card-Ex card",
    "",
    `Card: ${cardName?.trim() || "Card-Ex card"}`,
    ...lines,
    "",
    "View your leads: https://tagex.app/dashboard/leads",
  ].join("\n");
}
