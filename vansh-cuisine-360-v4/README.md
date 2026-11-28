# VANSH CUISINE 360 — V4 Production Release Candidate

Prepared as a clean, hardened production release copy derived strictly from the `businesses/vansh-cuisine-360-v3/` baseline without modifying V3.

## Preserved Baseline
- Exact `menu-data.json` (27 categories, 181 dishes, 178 fixed-price items, 3 MRP items, 6 owner-verification flags) — SHA-256 identical to V3
- All branding, visual design, Royal Black / Champagne Gold / Warm Ivory palette, and all 5 themes
- WhatsApp destination strictly `https://wa.me/9368576483` and unchanged telephone links (removed obsolete legacy phone contact, `tel:8104689152`)
- Responsive HD WebP category & hero photography explicitly disclosed as illustrative culinary/hospitality photography
- Bilingual Hindi/English UI, cart persistence, party/function booking, and V3-compatible service worker cache namespace (`vansh-cuisine-360-v4-*`)

## Hardening & Fixes Applied in V4
1. **360px Android Mobile Layout**: Fixed horizontal overflow (`scrollWidth: 370px -> 360px`) caused by the full-width `View Complete Menu` button on 360px screens.
2. **Zero `innerHTML` Sinks**: Replaced the single remaining `innerHTML` assignment in `app.js` with safe DOM text/element construction (`createTextNode` + `createElement('br')`).
3. **Security Headers & Input Sanitization**: Added static `Content-Security-Policy` (`script-src 'self'`, `object-src 'none'`) and `referrer` policy meta tags in `index.html`, plus control-character stripping (`sanitizeText`) on all WhatsApp order and party enquiry inputs.
4. **Menu Search UX**: Automatically expands search across `'All'` categories when a query yields zero matches in a previously selected category, and resets category filter cleanly when navigating to Menu from Home.
5. **Modal Accessibility & Complete Hindi Controls**: Added `Escape` key and backdrop click dismissal on the iOS install modal, and localized `<select>` options, `#menuStats`, and toast/status messages in Hindi mode.
6. **Release Hygiene**: Excluded 3 unreferenced legacy SVG placeholders (`hero-pizza.svg`, `indian-thali.svg`, `restaurant-interior.svg`) and bumped the service worker cache version (`v4-prod-1`) for clean cache rollover.
