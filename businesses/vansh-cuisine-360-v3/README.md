# VANSH CUISINE 360 — V3 Modern Upgrade

An in-place modern upgrade of the existing V3 customer-facing web application (`businesses/vansh-cuisine-360-v3/`). V1, V2, and the main repository homepage remain untouched.

## Preserved & Upgraded
- Complete digital menu (`menu-data.json`: 27 categories / 181 entries carried forward with zero invented prices)
- Royal Black, Champagne Gold & Warm Ivory design system plus all 5 theme options (`royal-gold`, `obsidian-ember`, `emerald-darbar`, `burgundy-velvet`, `ivory-palace`)
- Responsive HD WebP food photography across all 12 homepage categories, hero banner, recommendations, and gallery (clearly labeled as illustrative photography, not actual restaurant photographs)
- Today's Special Recommendations hydrated directly from actual `menu-data.json` prices
- Full Hindi / English bilingual interface switching across navigation, homepage, menu, cart, party booking, and order policy
- Customer cart, draft persistence, invalid cart cleanup, inline clear-cart confirmation, and WhatsApp order & party enquiry links exclusively targeting `https://wa.me/918104689152`
- Preserved telephone contact links (`tel:9368576489`, `tel:8104689152`) and Google Maps location link
- V3-scoped PWA manifest (PNG + SVG + maskable icons), iOS Apple touch icon, in-app install support, and V3-only service worker cache namespace for offline resilience

## Imagery Disclosure
Because no original restaurant or kitchen photographs were committed to the repository, all WebP food and dining ambience photographs in `assets/images/` are AI-generated illustrative culinary photography and are explicitly presented as such in the interface.
