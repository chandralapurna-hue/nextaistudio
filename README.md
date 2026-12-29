# NextAI Studio

Concept website for a planned advisory firm in Munich. No company has been founded, and nothing on the site can be booked.

A static site with no build step: open `index.html` in a browser, or serve the folder.

- `index.html`: all pages, in English
- `i18n.js`: German, French and Italian texts, keyed by the English text. Any changed English text needs a new entry here.
- `planner.js`: the month planner on the homepage and the Workshops page
- `blocks.js`: the 3D view of the planner's tasks. It loads `vendor/three.js` only when the visitor scrolls near it.
- `glass.js`: bends the background behind glass elements in Chromium browsers. Other browsers get the blur in `styles.css`.
- `insights.js`: topic filters on the Insights page
- `site.js`: page switching, language switch and forms. Set `CONTACT_EMAIL` at the top to make the forms open an email.
- `styles.css`, `fonts/`, `img/`

The page asks search engines not to list it (`noindex` in `index.html`). Remove that line when the site should be found.

The Overpass typeface is used under the SIL Open Font License, see `fonts/OFL-Overpass.txt`. The portraits belong to the people shown and may not be reused.

`vendor/three.js` is a reduced build of three.js 0.188.0 under the MIT licence, see `vendor/LICENSE-three.txt`.
