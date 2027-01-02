# Public card privacy

- Public card reads use the read-only cards_public projection backed by private.visible_cards; never use service credentials for visitor preview, chat or contact exports, so private card fields and hidden-card visibility remain enforced together.

# Scheduled jobs

- A function only the database schedule should start requires a one-time token (consume_job_token), so no long-lived secret is stored and outsiders cannot trigger it.
