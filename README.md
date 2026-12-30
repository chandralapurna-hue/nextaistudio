# Protobytly AI

Concept website for a planned advisory firm in Munich. No company has been founded, and nothing on the site can be booked.

A static site with no build step: open `index.html` in a browser, or serve the folder.

- `index.html`: all pages, in English
- `i18n.js`: German, French and Italian texts, keyed by the English text. Any changed English text needs a new entry here.
- `planner.js`: the month planner on the homepage and the Workshops page
- `scene.js`: the 3D glass blocks on the homepage, Services, Workshops, About and Careers. It loads `vendor/three.js` only when one of those pages is open.
- `glass.js`: bends the background behind glass elements in Chromium browsers. Other browsers get the blur in `styles.css`.
- `insights.js`: topic filters on the Insights page
- `site.js`: page switching, language switch, forms, and the print and email buttons on the one-page summary. A first visit uses the browser language if the site has it. Set `CONTACT_EMAIL` at the top to make the forms open an email.
- `styles.css`, `fonts/`, `img/`

The page asks search engines not to list it (`noindex` in `index.html`). Remove that line when the site should be found.

The Schibsted Grotesk typeface is used under the SIL Open Font License, see `fonts/OFL-Schibsted-Grotesk.txt`. The portraits belong to the people shown and may not be reused.

`vendor/three.js` is a reduced build of three.js 0.188.0 under the MIT licence, see `vendor/LICENSE-three.txt`.
