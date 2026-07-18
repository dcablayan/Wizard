# Technical inventory

## Application

- React client application bundled by Vite
- `pdf-lib` generates filled PDFs in the browser
- No application database or WordPress REST endpoint
- No server-side answer processing
- Local storage keys: `spo-form-drafts-v2`, `spo-form-drafts-v1`, and legacy
  `spo010-helper-v1`
- JSON backup schema: `htdc-small-purchase-drafts`, version 2

## Packaged assets

- HTDC logo
- SPO-010 and SPO-10A visual preview images
- Blank SPO-010 and SPO-10A PDF templates
- Current vendor reference data embedded in the JavaScript bundle

## WordPress integration

- Shortcode: `[htdc_form_wizard]`
- Optional parameter: `height`, constrained to 650–1400 pixels
- Same-origin iframe isolates the wizard from theme styles
- Plugin version query string provides HTML cache busting
- No activation hook, database table, cron task, REST route, or admin settings

## External links

The wizard links to official Hawaiʻi State Procurement Office forms, circulars,
price/vendor lists, and Aloha eBuy. Those links should be revalidated before
production cutover.

