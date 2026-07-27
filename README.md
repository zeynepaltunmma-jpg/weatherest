# WEATHEREST — Working Version

## Why the previous version did not work

The previous package loaded Three.js as a JavaScript module. When `index.html` was opened by double-clicking it, some browsers blocked that module. This caused the globe animation and sometimes the rest of the JavaScript to stop.

This version uses the standard Three.js CDN script instead, so it works more reliably.

## Run on your computer

1. Extract the ZIP.
2. Open the folder with VS Code.
3. Install the **Live Server** extension.
4. Right-click `index.html`.
5. Choose **Open with Live Server**.

Do not open `index.html` by double-clicking it.

An internet connection is required because:
- weather data comes from Open-Meteo
- Three.js and GSAP load from CDNs

## Publish for the whole world with GitHub Pages

1. Create a new GitHub repository named `weatherest`.
2. Upload `index.html`, `style.css`, and `script.js` to the repository root.
3. Open repository **Settings**.
4. Open **Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select branch **main** and folder **/(root)**.
7. Save.

Your public address will be similar to:

`https://YOUR-USERNAME.github.io/weatherest/`

## Important limitation

Open-Meteo provides live weather for searched cities. The 30-day section uses live forecast data where available and a clearly labeled long-range outlook for later days.
