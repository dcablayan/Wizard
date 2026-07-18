# WordPress migration package

## What is included

- `source/` — a standalone Vite/React build of the current form wizard
- `wordpress-plugin/htdc-form-wizard/` — the WordPress plugin source
- `wordpress-plugin/htdc-form-wizard.zip` — the installable plugin archive
- `docs/` — cutover, data transfer, acceptance, and rollback guidance

The WordPress plugin serves the wizard in a same-origin iframe. This isolates
the application from WordPress theme and block-editor CSS while keeping browser
storage, PDF generation, and downloads entirely on the user’s device.

## Build

```sh
cd source
npm ci
npm run verify
```

The build is written directly into the plugin’s `dist/` folder. To rebuild the
installable ZIP, run `./build-plugin.sh` from this directory.

Build dependencies are pinned in `package-lock.json`; `npm ci` restores a clean,
repeatable toolchain whenever the package is moved to another workstation.

## WordPress installation

1. In WordPress Admin, open **Plugins → Add New → Upload Plugin**.
2. Upload `wordpress-plugin/htdc-form-wizard.zip` and activate it.
3. Create a full-width WordPress page.
4. Add a Shortcode block containing `[htdc_form_wizard]`.
5. Publish privately or to staging first and complete the acceptance checklist.

Optional height override: `[htdc_form_wizard height="980"]`.

## Source baseline

The migration source was copied from the existing Sites project at commit
`ef8c9501ff1348a4019fc9a00889e4f453933961` on July 17, 2026.
