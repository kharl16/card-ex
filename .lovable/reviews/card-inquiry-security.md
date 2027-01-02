# Card and inquiry security review

## Fixed and verified
- Visitors cannot select private payment, referral-attribution or assessment fields from cards.
- Members cannot select other owners' full card rows. Public content remains available through cards_public, a read-only security-invoker projection of the explicitly filtered private.visible_cards view.
- Preview, contact-export and chat functions use an anonymous client, never elevated credentials, and the same visibility projection.
- Hidden card image overrides and booked times no longer bypass the visibility projection.
- Inquiry and lead reads remain owner/admin-only. Public submissions remain available for visible cards.
- Suspended/inactive non-permanent admins lose administrative access; suspended paid members lose presentation access. Main admin retained.
- Guest sessions excluded from email-log and member photo/video permissions.
- Referral-job logs omit cardholder names.

## Verification
- Database access rehearsal: anon denied private fields and writes through both views; unrelated member sees no other full rows, inquiries or leads; owner/admin reads retained; visible bookings and leads accepted; expired-card bookings denied. All fixtures rolled back.
- Saved SQL regression: hidden times, inquiry/lead privacy, suspended/inactive admin and suspended paid denial, main admin retained; passed with all fixtures rolled back.
- Deployed calls: active preview and contact download succeed; unpublished preview is generic; unpublished contact download and chat return 404.
- Public card and older package sharing page verified at phone/laptop sizes.
- Public client and gallery regression tests pass; app checks report build OK.
- Real signed-in UI saving and physical devices were not tested.

## Still open, not hidden or ignored
- Hosted leaked-password protection requires the owner to enable it in external Supabase Auth. Local configuration alone does not apply that hosted setting.
- Out-of-scope deep scan warnings: retired plan checkout, role-status probing, analytics inflation, caller-forged assistant turns affecting their own response, already-issued presentation links retaining access until expiry, public triggering of scheduled email work, publish quota bypass, bounded public image relay.
- Database advisor still reports broad warnings about intentionally public policies and guarded privileged helpers. A callable helper is not by itself proof of private data exposure. Public card contact data is intentional.
