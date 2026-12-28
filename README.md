# NextAI Studio

Concept website for a planned advisory firm in Munich. No company has been founded, and nothing on the site can be booked.

A static site with no build step: open `index.html` in a browser, or serve the folder.

- `index.html`: all pages, in English
- `i18n.js`: German, French and Italian texts, keyed by the English text. Any changed English text needs a new entry here.
- `planner.js`: the month planner on the homepage and the Workshops page
- `site.js`: page switching, language switch and forms. Set `CONTACT_EMAIL` at the top to make the forms open an email.
- `styles.css`, `fonts/`, `img/`

The page asks search engines not to list it (`noindex` in `index.html`). Remove that line when the site should be found.

The Overpass typeface is used under the SIL Open Font License, see `fonts/OFL-Overpass.txt`. The portraits belong to the people shown and may not be reused.
