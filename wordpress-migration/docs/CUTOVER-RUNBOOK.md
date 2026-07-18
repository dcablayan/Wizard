# WordPress cutover runbook

## Phase 1 — staging

1. Back up the WordPress site and database.
2. Install `wordpress-plugin/htdc-form-wizard.zip` on staging.
3. Create a full-width page containing `[htdc_form_wizard]`.
4. Exclude that page from page caching while acceptance testing.
5. Complete `ACCEPTANCE-CHECKLIST.md` on a laptop browser.
6. Verify the WordPress security headers allow same-origin iframe content,
   downloads, blob URLs, and the external official-resource links used by the
   wizard.

## Phase 2 — staff pilot

1. Give a small HTDC group the staging URL.
2. Have at least one user export drafts from Sites and import them on staging.
3. Test an SPO-010 and SPO-10A from start through PDF download.
4. Confirm viewer-only and unsure Aloha eBuy guidance remains correct.
5. Record any theme, caching, CSP, or single-sign-on conflicts.

## Phase 3 — production

1. Install the same validated plugin ZIP in production.
2. Create the final page with the same shortcode and full-width template.
3. Purge WordPress, CDN, and reverse-proxy caches.
4. Publish the new URL internally.
5. Keep the Sites URL available during the draft-transfer window.
6. After the transfer window, update links and retire Sites under an approved
   communication plan.

## Rollback

If a production issue appears, unpublish the WordPress page or deactivate the
plugin and direct staff back to the existing Sites URL. Plugin deactivation
does not erase browser drafts. Do not clear WordPress-origin browser storage.

