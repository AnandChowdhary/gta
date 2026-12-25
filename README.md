# Dilli 48

An open-world Delhi game in the browser: M Block Market and all of Greater Kailash II, on the real map. You can walk into the ground-floor shops.

**Play: https://anandchowdhary.github.io/gta/**

Every push to `main` is built and published by GitHub Actions.

- `src/`: the game (three.js). Buildings, vehicles, people, sound and music are all generated in code.
- `pipeline/fetch.sh`, `pipeline/build.py`: turn OpenStreetMap and Overture Maps data into `public/world/gk2.json`.
- `src/shops.js`: who is where in the market. If a shop has moved, change its line.
- `npm run dev` to work on it. `npm run build && npm run preview`, then `npm test`, to have a headless browser play it.

Fan-made. Characters and story are fictional; not affiliated with any place, shop or school shown.

Streets, blocks and building outlines are real map data. Shop names come from the [market directory](https://southdelhi.com/business/Greater-Kailash-Part-2-Stores), OpenStreetMap and public listings. Plot widths, some shop positions, house fronts, park furniture and all interiors are approximate or imagined. The larger first version (Outer Ring Road, Nehru Place and CP) is kept at the tag `big-map`.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the ODbL, and © [Overture Maps Foundation](https://docs.overturemaps.org/attribution/). The derived files in `public/world/` are available under the ODbL.
