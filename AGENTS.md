# Project architecture

- Style the auth Google CTA through the shared obsidian Button variant and global semantic tokens, reusing the glass border sweep so sign-in styling remains themeable without altering OAuth behavior.

- Keep Resources Hub search results inside the existing Pavilion, grouped by resource type and sourced from the same access-scoped resource hook, so search respects the current user's visible content.
- Page both the Actual Card and Resources file/folder lightboxes with native CSS scroll-snap (one full-width page per photo) and sync the index after scrolling rests, so swipes are interruptible and feel like a phone's native gallery.
- Keep all open lightbox photos eagerly mounted with stable keys, so consecutive native swipes never reach empty index-window pages or remount previously viewed photos.
- Re-pin the lightbox scroller to the current photo via ResizeObserver, so Full Screen and phone rotation cannot expose stale-width neighboring photos.
- Keep public-card floating controls bounded to the centered card on wide screens, except Share, which may be dragged across the whole viewport on every screen (it still first appears at middle-right, beside the card's right edge), so it can always be moved out of the way.
- Deliver gallery photos through the existing bounded image presets and warm decoded previews; retain originals for downloads so swiping does not fetch full-resolution raw uploads.
- Optimize Resources preview photo replacements through the shared content-hashed uploader so new photos are compressed and immutable-cacheable.
- Share the manifest-only installation control between dashboard and the Actual Card top-arrow panel, outside Share; never add offline caching for installation alone. Use current browser installation signals instead of a permanent storage flag so uninstall cannot strand the action hidden.
- Keep the Immersive showcase scroller at a fixed responsive height rather than a content-dependent maximum, so category navigation and search cannot shift the card content below it.
- Keep the showcase scroll cue painted inside the carousel's existing bottom gap, with a strip height cancelled by an equal negative margin, so it can never add to the fixed carousel height.
- Resolve video providers and embeds through the shared videoUtils module, so editor acceptance and all card playback views use the same URL rules.
- Gate the OAuth setup panel inside its own wrapper using the authenticated owner's identity and resolved super-admin role; show production setup values independently of environment-aware login redirects, so every device displays the same guidance without changing sign-in behavior.
- Embedded Google sign-in opens the same-origin standalone auth page with a sanitized return destination; start OAuth only there to preserve callback storage, and retain guidance for sandbox-inherited tabs and popup blockers.
- Apply existing-card templates through a design-field allowlist, including brochure photos and showcase mode; never copy identity, contacts, ownership, payment or referral fields.
- Store industry cover URLs and coordinated theme values in each global template snapshot; update only seeded templates, never existing cards, so users opt into design changes by selecting a template.
- Resolve photographic card backgrounds in CardView via cardBackgroundPhoto, reusing each seeded industry's cover scene or a saved theme photo URL, so template previews and actual cards share matching scenery without changing unrelated member designs.
- Verify edge-function callers with Supabase before elevated operations; admin-delete-user (and similar admin functions) still fall back to the decoded JWT sub when auth.getUser fails.
- Protect card/profile authority fields with invoker validation triggers and exclude guest sessions through restrictive RLS; retain member editing and intentionally public cards.
- Serve member presentations as PDFs from a private bucket via short-lived signed URLs, rendered one page at a time with streamed range loading, so large decks open quickly and only paid members can read them.
- Scale the card's QR frame, quiet zone and render density with its tile size, so phone tiles show the code at the same proportion and sharpness as laptops.
- Extract chatbot knowledge from global library photos through a super-admin edge function that only proposes Q&A; saved rows snapshot their source photo, listed price and extracted text so admins can reopen them, and a database trigger keeps answers with unconfirmed unverified numbers inactive, so unverified AI text never reaches card chatbots. Attaching or changing an answer's source photo re-checks it against that photo's text and never carries over an earlier confirmation.
- Record Q&A verification history with a security-definer database trigger into a read-only history table (one row per meaningful change, with actor, hold reason and confirmer snapshots), so the audit trail cannot be skipped or edited from the client.
- Grant 7-day free access in a database insert trigger on a user's first card only (tracked once per user in free_access_grants), which also auto-publishes that card; hide expired unpaid cards from public RLS immediately, block their publishing server-side, and unpublish via an hourly backstop job. RequireAuth locks every signed-in page except billing using the get_free_access_lock RPC, and the UI derives countdown state from trial_ends_at through src/lib/freeAccess.ts so client and server agree.
- Send free-week emails from the send-free-access-emails edge function on an hourly cron; it reserves each email through the service-role claim_free_access_emails RPC (released on delivery failure), so overlapping or public calls can never send duplicates; test sends are queued only by the system/admins in free_access_email_tests and never mark the real email as sent.
- Resolve every post-sign-in landing through src/lib/authDestination.ts: an explicit return path wins, the default Dashboard becomes the member's own card page, so all sign-in entry points agree.
- Take direct GCash payments as member submissions in gcash_payment_submissions (server-set amount, private gcash-proofs screenshots) and activate only through the super-admin review_gcash_payment RPC, which reuses process_card_payment plus referral credit, so members can never mark their own card paid.

- Paint guilloche engravings only through the shared .guilloche-rosette / .guilloche-band CSS mask classes tinted by the gold token (strength via --guilloche-strength), absolutely positioned and aria-hidden, so the motif stays themeable and never affects layout.
- Render every window/viewer close (X) through the single variant-free CloseButton3D; Dialog/Sheet content takes `hideClose` when a window draws its own, so no surface ever shows two or mismatched close buttons.
- Keep the close button's visible circle a fixed 44px inner element; grow a tap target only by passing transparent padding through `className` (with equal negative margin), never by resizing the circle, so every X stays identical.
- Mark page-level floating controls with `data-floating-control` and `pointer-events: auto`; shared Dialog/Sheet content ignores outside presses on them, so the draggable Share button stays movable and tappable while any window is open.
- Use PageBackButton on signed-in/auth pages (history back, else parent), floating top-left when header-less; omit landing, dashboard and public/shared entry pages.
- Surface super-admin entry points (Super Admin Console, GCash Payments) from the dashboard and every admin menu, gated by the resolved super-admin role, so admin tools never depend on visiting Resources first.
- Resolve the card chat assistant name only through src/lib/chatbotName.ts (owner-set cards.chatbot_name, else first name) and keep it out of card snapshots, so templates never carry one owner's assistant name to another card.
- Load card extra contacts only via src/lib/cardContacts.ts, at editor page level (not only in the collapsible section), so preview, public and shared cards match; generate-vcard always adds card_links contact rows, and the social sync never deletes location contacts.
- Store ambience in cards.theme.ambientTheme; dashboardThemeSync is owner-only, follows the latest edited synced card, and shared CSS layers honor reduced motion.
- Linked cards sync via a card_templates trigger mirroring templateApplication.ts.
- Resolve crawler metadata and image branding through the shared socialPreview mapper using saved title, company and bio; include bio in the versioned image URL so branding updates invalidate image caches.
- Assemble shared video content through useGlobalVideos and filter legacy global image slides in buildShowcaseCategories, so both showcase renderers consume the same validated sequence without changing member media.
- Store uploaded layout background photos in layout_background_photos and apply them by writing theme.backgroundType='photo' + backgroundPhotoUrl into a global template's layout_data via src/lib/layoutBackground.ts, so linked-card sync and CardView's photo backdrop reuse existing paths.
- Stage layout-photo selections in same-tab, owner-keyed memory through sign-in interruptions; show uploader milestones and await confirmed scene saves in TemplatePreviewDialog, so previews never mutate saved layouts or falsely report success.
- Track free-week email delivery in free_access_email_log (written by send-free-access-emails, updated only by the Svix-verified resend-email-events webhook), so super admins see real delivery without broad Resend API keys.

- Open ShareModal first for gallery photo shares (never launching Android's system sheet directly): Save & Open Messenger downloads and opens Messenger, and Share to Other Apps sends file-only Web Share payloads prepared before the tap. Hosted videos share videoUtils provider links.
- Match shared photo filename extensions to fetched MIME types, because optimized uploads can keep a differently formatted storage URL.
- Mark route-overridden static head tags with data-rh="true" so Helmet replaces fallback metadata instead of duplicating it.

- Edit on the Actual Card by rendering CardEditor in `focus` mode (one section per window), never a second set of forms, so validation and autosave rules stay in one place.
- Honor theme.layoutKeepCover in layout writes only to protect covers.
