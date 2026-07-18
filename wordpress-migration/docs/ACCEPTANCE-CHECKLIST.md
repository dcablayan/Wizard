# WordPress acceptance checklist

## Hosting and layout

- [ ] Wizard loads without a Sites-domain dependency.
- [ ] WordPress theme CSS does not alter the wizard.
- [ ] Laptop layout is usable at 983 × 697 and at the organization’s standard
      laptop resolution.
- [ ] Header, timeline, modal dialogs, form previews, and footer are visible.
- [ ] No horizontal page overflow occurs outside the embedded wizard.

## Workflow

- [ ] Goods, Services, and Goods and services all continue correctly.
- [ ] Procurement vehicle and agreement type remain separate.
- [ ] Unsure continues for vehicle, agreement type, and posting access.
- [ ] SPO-010 fields 2 and 4 can remain blank.
- [ ] Viewer-only users are not instructed to post in Aloha eBuy.
- [ ] Review shows the essential preparation summary and all form data in the
      preview.

## Files and storage

- [ ] SPO-010 PDF downloads from the WordPress page.
- [ ] SPO-10A PDF downloads from the WordPress page.
- [ ] Copy prepared information works over HTTPS.
- [ ] Drafts remain after refresh and plugin upgrade.
- [ ] JSON backup export and import work across the Sites and WordPress origins.
- [ ] Start over affects only the wizard’s documented local storage keys.

## Security and operations

- [ ] Page is HTTPS.
- [ ] CSP permits same-origin iframe scripts, blob downloads, and required
      official links.
- [ ] WordPress/page-cache rules do not serve a stale `dist/index.html`.
- [ ] No answers appear in WordPress database records, server logs, or analytics.
- [ ] Rollback to the Sites URL has been rehearsed.

