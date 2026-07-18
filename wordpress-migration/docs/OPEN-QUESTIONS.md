# Decisions needed before production

Confirm these with the WordPress owner before scheduling cutover:

1. Final WordPress domain and page path
2. Whether the page is public, intranet-only, or protected by single sign-on
3. Who can install and update a custom plugin
4. WordPress core, PHP, and caching/CDN versions in staging and production
5. Whether organization-wide CSP or security plugins restrict same-origin
   iframes, JavaScript chunks, blob downloads, clipboard access, or external links
6. Whether the page should use the standard theme header/footer or a dedicated
   full-width template
7. Length of the Sites-to-WordPress draft-transfer window
8. Who approves the transition notice and final retirement of the Sites URL
9. Whether analytics are permitted; the prepared package includes none
10. Owner for periodically refreshing official forms, circulars, and vendor data

