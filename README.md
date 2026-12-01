# Icewind Dale interactive map

Static site for the campaign map, deployed by Netlify (icewind-dale-map.netlify.app). No build step: Netlify publishes the repository root.

- `index.html` is the player map, `dm.html` the DM control center.
- `app.js` holds the app and its default state (`DEF`); live state lives in Firebase Realtime Database (`fb-config.js`; `dm/` for the DM, `pub/` for players, `test/` for anything but the live site).
- `ventures/` holds the Hag & Hound build art for the Ventures tab.

Player map: https://icewind-dale-map.netlify.app
