# Portfolio

Plain HTML, CSS, and JavaScript. No build step: GitHub Pages serves these files as they are.

- `index.html`: all the text and drawings. The workbench tiles come first, then one `<section>` per tile, then the work history
- `style.css`: colors (at the top) and layout. `font.css` holds the font, Gabarito (SIL Open Font License)
- `site.js`: opens the sections and runs the demos, including the example checkers under "How I use AI"
- `evolution.js`: the data behind the trading chart
- `preview.png`: the picture shown when the link is shared

**Change the work history:** in `index.html`, each bar and its line in the list share a `data-k` value. Bar positions are percentages of 2018 to 2027.

**Add a project:** add a tile and a matching section in `index.html`, then add its name to `ORDER` and `NAMES` in `site.js`.

**After changing a file:** raise the `?v=` number after its name in `index.html`, so returning visitors get the new copy.

**Domain:** `CNAME` connects jyoussef.dev. Keep that file.
