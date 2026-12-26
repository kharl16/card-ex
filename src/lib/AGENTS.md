# Photo sharing

- Match shared photo filename extensions to fetched MIME types, because optimized uploads can keep a differently formatted storage URL.
- Photo shares use the existing ShareModal download and prepared-file paths only; omit photo URL actions and proxy checks so Lovable-hosted galleries cannot expose storage links through sharing. Keep hosted-video links unchanged.

# Quick ambience saving

- Keep the Actual Card quick ambience picker owner-only; save through saveCardAmbientTheme, reading the latest theme and changing only ambience (including the active variant), so uploaded media and personal dashboard preferences are preserved.

- Define all ambience IDs in ambientThemes and their HSL artwork tokens in ambient.css; both selectors use that catalog, so additions stay consistent without copying or replacing uploaded photos.

# Layout undo and logos

- Back up cards via save_card_layout_backups before layout apply; undo_card_layout swaps card and backup (Undo/Redo). Layouts fill only empty logos, in all three projections.
