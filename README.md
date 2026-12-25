# Dilli 48

An open-world Delhi game in the browser: GK-2, M Block Market, the Outer Ring Road, Nehru Place, The Mother's International School and Connaught Place, on the real map.

**Play: https://anandchowdhary.github.io/gta/**

Every push to `main` is built and published by GitHub Actions.

- `src/`: the game (three.js). Buildings, vehicles, people, sound and music are all generated in code.
- `pipeline/fetch.sh`, `pipeline/build.py`: turn OpenStreetMap and Overture Maps data into `public/world/*.json`.
- `npm run dev` to work on it. `npm run build && npm run preview`, then `npm test`, to have a headless browser play it.

Fan-made. Characters and story are fictional; not affiliated with any place, shop or school shown. Building heights, gap-filling shop names and some shop positions are approximate.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the ODbL, and © [Overture Maps Foundation](https://docs.overturemaps.org/attribution/). The derived files in `public/world/` are available under the ODbL.
