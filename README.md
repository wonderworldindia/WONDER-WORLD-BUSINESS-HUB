# WONDER WORLD BUSINESS HUB

A multi-business directory for the Wonder World network.

## Featured business

### VANSH CUISINE 360
Customer-facing restaurant digital menu and WhatsApp ordering enquiry app.

- 27 menu categories and 181 menu entries in the supplied menu data
- Search, category filters, sorting and cart
- Customer details and WhatsApp order request
- Party / function enquiry form
- Five visual themes and English/Hindi introduction toggle
- PWA manifest and offline cache support

## Open the projects

- Hub landing page: `index.html`
- VANSH CUISINE 360 (single unified production entry): `businesses/vansh-cuisine-360/index.html` → routes to the consolidated V4 production app at `vansh-cuisine-360-v4/index.html`.
- ASHA GARMENTS — Online Store & Admin POS: `businesses/asha-garments/index.html`
- MATHURIYA RAJPUT DHABA — Digital Menu & WhatsApp Order: `businesses/mathuriya-rajput-dhaba/index.html`

## GitHub Pages setup

Open **Settings → Pages**, choose **Deploy from a branch**, select branch `main` and folder `/(root)`, then save. After GitHub Pages publishes the site, the restaurant module will be available under `/businesses/vansh-cuisine-360/`.

### MATHURIYA RAJPUT DHABA

- Hindi/English digital menu with 32 listed menu items
- Search and category filters, dish images, variants and cart
- Dine-in, takeaway and home-delivery order types
- WhatsApp order message generation, copy fallback and customer details
- Five visual themes and local browser persistence for cart/customer preferences

## Customer order notice

This version prepares order and party enquiry messages in WhatsApp. It does not collect online payments or guarantee an order. Restaurant confirmation is required for availability, prices, delivery charges, date and final acceptance.

## VANSH CUISINE 360 version consolidation

The Business Hub exposes one customer-facing restaurant entry only. The consolidated V4 production app is the active runtime and contains the complete menu dataset, cart, order modes, party/function enquiries, kitchen workspace, themes, bilingual controls and PWA support. The canonical `businesses/vansh-cuisine-360/` entry forwards to that app. Earlier V2/V3 source folders remain archived for rollback and comparison; they are not separate customer-facing choices. Keep the V4 menu-data.json as the single production menu source. The uploaded ZIP was older than the current GitHub V4 app and must not overwrite it.

## Vishwa Tech Group Business Suite V6

- Standalone CRM and partner management application: [`Vishwa_Tech_Group_All_in_One_Business_Suite_V6.html`](./vishwa-tech-group-business-suite-v6/Vishwa_Tech_Group_All_in_One_Business_Suite_V6.html)
- Firebase rules and setup guide are included in the same folder.
- Review `README_SETUP.md` before configuring Firebase. Do not use the local PIN fallback for production or put service-account secrets in the browser.
