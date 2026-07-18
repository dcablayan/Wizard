# Saved-form migration

## Important limitation

Browser local storage is isolated by origin. Drafts saved at
`hawaii-spo010-guide.chatgptwrapper.chatgpt.site` will not automatically appear
on a different WordPress domain, even on the same computer and browser.

## Supported transfer path

Before cutover, each user who needs to keep drafts should:

1. Open **My forms** on the current Sites version.
2. Select **Export JSON backup**.
3. Save the downloaded `htdc-small-purchase-drafts-YYYY-MM-DD.json` file.
4. Open the new WordPress wizard in the same or another supported browser.
5. Open **My forms** and select **Import JSON backup**.
6. Confirm each imported form opens and its PDF preview is complete.

The import accepts the existing version 2 backup schema and assigns new local
draft IDs. It does not overwrite the user’s drafts already stored on WordPress.
The wizard retains at most 20 drafts in a browser.

## Cutover recommendation

- Give staff at least five business days to export drafts.
- Keep the Sites version available during the transition.
- Do not delete or clear browser data on either origin.
- Put the old site into a clearly labeled read-only transition state only after
  stakeholders approve that wording.
- Retire the old site only after users confirm required drafts were imported.

## Privacy continuity

The WordPress package keeps the current local-only model. It adds no WordPress
database tables, REST routes, analytics, or server-side form submissions.

