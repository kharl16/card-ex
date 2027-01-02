- [x] Restore referral View Card lookup through the public-only card projection without widening private card access; covered by referral regression tests and preview fixtures. Real member session remains unavailable.
- [x] Keep layout scenery stationary across the full screen on public/shared cards and inside preview frames; nine phone/landscape/laptop fixture checks and 61 layout tests pass. Physical-phone feel and signed-in editor scrolling remain unverified.
- [x] Center and justify the five showcase shortcuts while keeping phone scrolling.
- [x] Reduce empty space between media and captions/prices in all five showcase rows.
- [x] Stop flicker while swiping or wrapping Immersive carousel rows.
- [x] Recover transient image failures and keep carousel images visible while swiping.
- [x] Prevent mobile momentum and snap animations from exposing Immersive loop resets.
- [x] Reduce mobile image decoding and repaint work during carousel swipes.
- [x] Show complete, grouped Resources search results inside the Pavilion for files, folders, links, and 13 Ways.
- [x] Keep the Actual Card lightbox track centered and snapping correctly as Full Screen changes its width.
- [x] Refine and keep the draggable Share control within the card, including photo viewing.
- [x] Keep the AI assistant trigger and panel within the card on laptop screens.
- [x] Remove zoom-out, zoom-in, and transition-speed controls from carousel photos while keeping 1:1 reset.
- [x] Prevent neighboring carousel photos from overlapping when an open mobile viewer rotates.
- [x] Make carousel swipes settle smoothly instead of jumping directly to the next photo.
- [x] Remove release-velocity spikes and overlapping navigation from carousel swipe transitions.
- [x] Eliminate empty photo pages during consecutive native gallery swipes and verify persistent photo rendering.
- [x] Optimize gallery delivery and decoded photo warming without replacing originals.
- [x] Apply persistent native scroll-snap paging to Resources file and folder previews; verify navigation, zoom, and resizing.
- [x] Soften the Actual Card carousel border and downward glow.
- [x] Refine the seamless luxury home-screen icon and verify exports.
- [x] Add dashboard Install Card-Ex control and verify installation behavior.
- [x] Request publication of the updated app.
- [x] Move card installation from Share to a visible floating main-card action.
- [x] Verify installation-aware visibility and explain browser uninstall-detection limits.
- [x] Make the welcome-screen gold caption fade in gently without extending the hold time.
- [x] Flatten the home-screen emblem background to exact app black so no square edge shows on launch.
- [x] Keep carousel height consistent across sections, with room for Packages photos; verified on desktop and phone.
- [x] Add a subtle scroll cue below the carousel without changing its height; verified on desktop and phone.
- [x] Support Facebook video formats alongside YouTube and Google Drive; 17 tests pass and viewer verified. Real Facebook playback and signed-in saving remain unverified without a public video/session.
- [x] Make the embedded-preview sign-in guidance state that Continue with Google must be clicked again in the standalone tab; keep live-site OAuth unchanged.
- [x] Harden guest access, appointment writes, billing/referral authority, verified admin identities and webhook authentication; public card and signed-out Vault verified. Existing advisory warnings remain for separate review.
- [x] Test all 11 industry selectors, onboarding data and existing-card template confirmation; 48 tests verify personal details and showcase settings.
- [ ] Verify authenticated onboarding, existing-card persistence and registered-member/admin Vault access end-to-end; blocked by unavailable authenticated session for external Supabase.
- [x] Add clean photographic covers and coordinated dark backgrounds to all 11 industry templates; 49 tests pass and all hosted covers render in CardView. Existing cards untouched; authenticated saving remains blocked by the session limitation above.
- [x] Add a reviewed "Extract from Global Photos" scanner to AI Training for Packages, Products, Brochures and Testimonies; AI reading verified on a sample photo, 5 tests pass. Signed-in scan-and-save remains unverified (no preview session for external Supabase).
- [x] Show each scanned photo's source images, listed price and original extracted text beside its suggested Q&A, and flag answer numbers missing from the photo text; 9 tests pass. Signed-in scan remains unverified (no preview session).
- [x] Require explicit confirmation for Q&A with unverified numbers; unconfirmed ones are saved on hold and kept out of the chatbot by a database rule (verified), 13 tests pass.
- [x] Save each photo Q&A's source image and extracted text, and let admins reopen them from the repository. Signed-in page check remains unverified (no preview session).
- [x] Land members on their own card page after setup and on every sign-in; 4 tests pass. Signed-in click-through unverified (no preview session).
- [x] Email cardholders 2 days before their free week ends and when it ends, with an Activate Plan link; sending rules verified on the database, hourly schedule live. No real email sent yet (none due until Nov 16).
- [x] Send a test reminder to kharl16@yahoo.com: accepted by the email service; sender records (SPF, DKIM, DMARC) present; activation link opens that card's payment page after sign-in in the preview (3 tests).
- [ ] Confirm the test email reached the Yahoo inbox. Waiting on the user, because the email key can't read delivery status.
- [x] Publish so the live site keeps the payment page through sign-in; verified signed-out on tagex.app and www.tagex.app (redirect preserved). Signed-in completion on live unverified (no session available).
- [x] Let members pay the owner's GCash directly (QR/number on the payment page) and have super admins approve before activation; database rules verified with trial runs, 5 tests pass. Signed-in click-through unverified (no preview session).
- [ ] Enter the real GCash account name, number and QR, then switch GCash on. Waiting on the owner (Super Admin → GCash Payments).
- [x] Apply the Executive Cockpit dashboard: live telemetry, prominent primary-card actions, and a streamlined bento command grid.
- [x] Verify the redesigned dashboard on phone and laptop, run dashboard tests, and check the preview build.
- [x] Tighten phone cockpit spacing; gauges and 48px actions fit first screen on 390×844, 360×740 and 375×667 samples, laptop preserved. Real signed-in dashboard verification unavailable (user-managed Supabase session).
- [x] Add six saved 3D ambience choices with live Edit Card preview and dashboard sync; existing cards stay Classic Minimal.
- [x] Render layered scroll parallax on public/shared cards and the synced dashboard, with static reduced-motion fallbacks.
- [x] Test theme persistence rules and verify phone/laptop visuals, scrolling, overflow and the preview build; 237 tests pass. Signed-in saving remains unverified because the user-managed Supabase session is unavailable.
- [x] Standardize Global ordering controls across all six libraries; prepend new entries except Cover Photos, which append, preserving existing custom order.
- [x] Test default insertion and custom ordering; 255 tests pass, preview builds cleanly, real public card opens without errors.
- [ ] Verify signed-in Global uploads and rearrangement through to an Actual Card; blocked by unavailable session for user-managed Supabase.
- [x] Super-admin dashboard panel with live/total counts for all six Global libraries and Refresh.
- [x] Card branding: covered by existing Edit Card title, company and bio fields (user skipped clarification).
- [x] Linked layout templates: apply with Stay linked / all my cards; owners push updates from Edit Card.
- [x] Add owner-only public-card branding panel for title, subtitle and description using existing title, company and bio fields.
- [x] Add dedicated Global Layout Templates page with create, preview, linked updates and apply-to-all-owned-cards actions.
- [x] Test branding ownership and shared-layout application: 38 focused tests pass; public cards verified on phone/laptop, editing hidden from visitors, layout page requires sign-in, preview builds cleanly.
- [ ] Verify real signed-in branding save and shared-layout create/apply/update; blocked by unavailable session for user-managed Supabase.
- [x] Wire checked database saves for linked layout application/updates and verify the persisted design fields.
- [x] Add branding scopes for this card, all owned cards, and every member's card (super admin only), with public-view persistence.
- [x] Review and fix the security findings without breaking intentional public-card access; 284 app tests and 7 edge-function tests pass, privileged unsigned calls return 401, and public cards remain available.
- [x] Deploy the corrected MCP card-discovery function to the user-managed Supabase project; CLI authorization succeeded, deployment confirmed, live unsigned discovery returns 401 with an OAuth challenge, and the discovery regression test passes. Signed-in suspended-member discovery remains unverified without an app session.
- [ ] Upload the user's supplied gold-logo image as a layout background and select it for a template; signed-in UI access remains unavailable for user-managed Supabase.
- [x] Add guided layout-photo selection, sign-in prompts, upload milestones and preview-before-save; 8 focused tests pass and phone/laptop sign-in return verified. Real signed-in upload remains unavailable for user-managed Supabase.
- [ ] Apply disabled guest sign-in and leaked-password protection in hosted Supabase Auth; project configuration is updated, but the hosted scan still reports both settings.
- [x] Set email confirmation links to the user's chosen 1-hour expiry; hosted Auth still needs the configuration applied.
- [x] Replace all 11 industry-template card backgrounds with matching photographic cover scenery; 38 tests pass and phone/laptop actual-card rendering verified with template design substituted. Signed-in template selection remains unavailable for user-managed Supabase.
- [x] Test and fix guided photo-flow recovery and template scene saving; retained same-tab drafts, network recovery and confirmed saves covered by 18 passing tests; phone/laptop sign-in return checked.
- [ ] Verify real signed-in photo upload, progress, preview and saving end-to-end; blocked by unavailable app session for user-managed Supabase.
- [x] Verify existing Resend domain records and hourly trial sender; both reminder and expiration tests accepted for kharl16@yahoo.com on Dec 6. Delivery lookup is unavailable with the current key; inbox receipt needs user confirmation.

- [x] Fix Actual Card selected-photo sharing and preserve multi-photo selections; 30 focused tests pass. Real public photo bytes, fresh-tap retry, and selected-video URLs verified on phone/laptop with the native share handoff captured; actual Messenger recipient delivery requires a real-device check after publishing.
- [x] Check published photo/video share handoff on phone/laptop sizes: photo payload contains only real image bytes, video shares its YouTube link. Fix JPEG/PNG filename mismatch; 17 focused tests pass and updated card verified. Publish required for the filename correction.
- [x] Confirm hosted-video Messenger receipt: user reports videos send successfully; leave video sharing unchanged.
- [x] Messenger photo sharing: user chose to send the photo's own link, since Android Messenger rejects photo files shared from a web page; the share dialog's Messenger button now sends that link (phone/laptop handoff verified, 22 tests pass). Video sharing unchanged.
- [x] Open Card-Ex Share dialog first for all photo shares (Option 1): Messenger sends the photo's direct link, Save & Open Messenger downloads and opens Messenger, and Share to Other Apps sends real file attachments (27 tests pass; phone/laptop preview verified). Video sharing unchanged.
- [ ] Confirm Messenger photo sharing works on the user's phone after publishing; waiting on a real-device check.
- [x] Verify tagex.app trial sender and hourly schedule; Dec 9 reminder and expiration tests accepted for kharl16@yahoo.com and recorded as sent in the delivery log.
- [ ] Confirm Resend webhook configuration and real inbox delivery; waiting on a settings screenshot or actual webhook event, since the existing send-only key cannot inspect settings/delivery.
- [x] Review Search Console and current search foundations; homepage indexed, 1 click / 27 impressions for Nov 8–Dec 5, all 9 foundation checks pass; recommendations presented for professional discovery.
- [x] Apply approved clearer homepage search wording for digital business cards; static and rendered search/social descriptions verified, duplicate route-overridden head tags removed. Sitemap unchanged. New wording reaches tagex.app on the next publish.
- [x] Prepare tagex.app/storage/... public-photo links and a public-only Vercel proxy rewrite; 33 tests pass, preview blocks unavailable branded links without exposing Supabase addresses, downloads and file attachments remain usable, and videos are unchanged.
- [x] Drop photo-link actions and the unused proxy setup per the user's choice; keep Lovable hosting, Save & Open Messenger, downloads and photo attachments, with video sharing unchanged.
- [x] Fix Project monitoring finding 728e70f7: multi-photo Save & Open Messenger opens during the tap and saves separate photos, never a ZIP; 22 focused tests and a real-component browser check passed, with other photo/video sharing unchanged.
- [x] Add owner-only Actual Card theme picker with one-tap saved presets, leaving all uploaded photos untouched.
- [x] Test ownership, preservation, failures and phone/laptop picker behavior; 17 focused tests pass, browser fixtures verify saving and reload, and preview build is clean. Real signed-in saving on external Supabase remains unverified without an app session.
- [x] Confirm actual signed-in theme persistence from the user's save and live records: Emerald saved at both theme scopes and photo fingerprint unchanged. Reduce the card tint hiding ambience; Emerald/Cosmic/Classic verified on phone/laptop, 14 focused tests pass. Publish required for the visual correction.

- [x] Add ten distinct ambience presets to both card theme selectors; 33 focused tests pass, including every new preset saving only theme fields.
- [x] Align Actual Card owner actions in an evenly sized row; 390px and 1280px fixture checks pass for sizing, ten theme saves, reload, reduced motion and no overflow.

- [x] Add cover-photo choice to Actual Card and existing layout confirmations, protecting covers during linked updates through the saved per-card preference.
- [x] Verify keep/replace and all-owned targeting with 65 focused tests; Actual Card dialog saves pass portrait, landscape and laptop fixtures. Live linked functions verified; real signed-in apply/update remains blocked by unavailable external Supabase session.

- [x] Add Undo/Redo of the last applied layout inside Layouts; keep each card's own logo when layouts apply or sync; stop gradient text turning into yellow bars after a theme change without refresh. 72 focused tests pass; database backup/undo/redo round-trip verified in a rolled-back run; real signed-in tap on the published site unverified.
- [x] Restore the July 13 uploaded logo on tagex.app/carl-tamayao (user's choice).

- [x] Replace Card options drop-down with a compact swipe-down handle and top panel; touch swipe, tap, outside close and all three actions passed portrait/landscape phone and laptop fixtures; 10 focused tests pass. Real signed-in published check remains unavailable for the user-managed account.

- [x] Consolidate Actual Card controls under a top-center arrow clear of the cover; public swipe, tap, outside close and installation guidance passed on iPhone/Android portrait/landscape and laptop. Owner/admin permissions and existing control behavior covered by focused tests; real signed-in published check unavailable.

- [x] Add owner tint controls and reset carl-tamayao to Obsidian Black; saved photo fingerprint unchanged, 29 focused tests pass, phone/landscape/laptop fixture saves and live card rendering verified. Real signed-in tint taps and physical-device checks remain unverified.

- [x] Keep existing X controls visible and tappable in scrolling windows; shared dialog/panel/custom-viewer browser checks pass at five phone/laptop sizes, and Actual Card top-panel/Share checks pass. 33 focused tests pass. Individual signed-in pages and physical devices were not checked.

- [x] Full-screen file/card viewers fill the screen; bottom photo controls and full-screen exit verified at five phone/laptop sizes.
- [x] Original Template Tint restores saved gradient stops and direction after repeated selections; root/active-variant preservation and save covered by focused tests. Gradients discarded before this fix cannot be reconstructed without an earlier design copy.

- [x] Coordinate the 11 industry layout palettes across card borders, text, cover accents and QR; library palettes saved, existing linked-card design fingerprint unchanged, cover choice and Undo retained.
- [x] Verify coordinated layouts: all 11 on laptop plus representative palettes at four phone portrait/landscape sizes; 105 focused tests pass. Real signed-in application and physical QR scanning remain unverified without the user’s phone/session.
- [x] Preserve main and rotating cover photos (plus rotating profile/logo photos) when applying or syncing layouts, keep each layout's photographic background scene behind the card even when keeping the owner's cover, and align layout preview defaults (Showcase mode, QR code, resolved background scene) with the Actual Card; 108 focused tests and laptop/phone Playwright checks pass. Real signed-in application on tagex.app remains unverified without a live session.
- [x] Layout options show Apply and labeled View for everyone, Edit/Delete only for kharl16@gmail.com, and no Copy; 43 focused tests plus 12 phone/desktop gallery and shared-layout checks pass with mocked accounts. Existing apply confirmation and cover choice remain. Real signed-in accounts were not tested.

- [x] Keep every layout action row together on phones and laptops; explained that a saved personal layout is an available option, not the current selection. Eight action tests and 18 browser checks passed at 360px, 390px and 1280px with simulated accounts; permissions and confirmation retained.
- [x] Remove the oversized featured personal layout; retain saved layouts in the normal list. Current names/highlights follow successful apply and restored card data, including unlinked applications; 72 focused tests and phone/laptop real-component checks passed with simulated account data. Real signed-in application remains unverified.
- [x] Fix monitoring finding 8d9b305f: manager Apply resolves the selected layout by ID through existing row policies, including another owner's private layout for authorized admins; missing, denied and failed reads show errors. Twenty focused tests and five real-component browser scenarios pass; live signed-in application remains unverified.
- [x] Replace Edit branding with Edit Card: edit every section directly on the Actual Card (Tools Vault editor kept as backup); tests and phone/laptop preview checks pass. Real signed-in saving and uploads not tested.

- [x] Make Actual Card options follow the finger with interruptible settling and stable pressed-arrow contrast; 9 focused tests and four laptop/phone/reduced-motion browser scenarios pass with simulated accounts. Physical-device feel remains unverified.

- [x] Refine both card-options arrows for high contrast and replace separate settling effects with one interruptible motion; 10 focused tests and four native-touch browser scenarios pass, including reversals, reduced motion and keyboard focus. Physical-phone feel remains unverified.

- [x] Tune touch release momentum using recent deliberate motion and pause detection, adapt finish duration to remaining travel and flick speed, and resume header-interrupted openings. Focused tests and native-touch phone/laptop checks cover pauses, short flicks and reversals; physical-phone feel remains unverified.
- [x] Make Create Account continue from the returned signed-in session or show a persistent email-confirmation screen; remove blocking event logging and defer auth-listener queries across signup, sign-in and email callback. Simulated phone/laptop checks cover both outcomes; real account creation and inbox delivery remain unverified.

- [x] A card holder's change now stays on one card: layout apply targets a chosen card, multi-card choices (apply, branding, linked-layout push, bulk cover) are kharl16@gmail.com only, photo removal keeps the shared file, and the Mindset save asks which card. Verified by tests and a rolled-back database rehearsal.
- [x] Separate appointment availability per card; all 11 copied schedules retain their hours. Card selection, isolated working days/switches, default schedules and visitor slots pass focused tests and phone/laptop fixture checks. Real signed-in saves remain unverified.
- [ ] Tools Orb customization is account-wide; waiting on the user's choice about separate settings.
- [ ] Restore carl-tamayao and the other three cards changed on Dec 28 with "Undo last layout change"; waiting on the user.
- [x] Email the project owner for every card inquiry while retaining the cardholder alert and Lead Inbox record; deployed function test returned ownerNotified=true, duplicate calls are skipped, and the temporary inquiry was removed.

- [x] Review database security warnings and close card/inquiry exposure paths: private card fields blocked, public projection read-only, hidden-card previews/chat/contact downloads and booked times gated, guest restrictions added, inactive/suspended admin and paid access blocked. Deployed checks, database rollback tests and visitor phone/laptop checks passed; actual signed-in UI saving was not tested.
- [ ] Enable leaked-password protection in hosted external Supabase Auth (Supabase Pro plan or above); waits on the owner's dashboard setting. The app's four password screens already explain a leaked-password refusal. Other out-of-scope deep-scan warnings remain active in Security.
- [x] Fix the ten selected security findings (retired-plan checkout, role-status probing, visit-count race, forged chat turns, 4-hour presentation links, public email trigger, second published card, outside share-image fetch); database rollback tests, server tests and live visitor checks passed. Signed-in presentation viewing, checkout and publishing not tested in the app.
- [ ] Similar gaps outside the selected findings (resource-admin status check, public resend-confirmation email, daily referral catch-up job refused with 401); waiting on the user's go-ahead.

