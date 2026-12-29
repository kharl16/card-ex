
# Gradient text

- Style gradient-clipped text with backgroundImage, never the background shorthand, since React re-setting the shorthand on a theme change resets background-clip and paints solid bars.

- Removing a card photo drops only the reference, never the storage object, because content-hashed files and copied URLs are shared between cards.

- Actual Card editing reuses CardEditor's `focus` mode, so validation and autosave stay in one place.
