# Aegean Weather

A finished, tested web app that installs on an Android phone from Chrome: the weather as an animated pixel-art landscape (Aegean hills, wind turbines, olive trees, a goat). Plain JavaScript modules. No framework, no build step, no packages, no API key.

## Files

- `index.html`: the page, the tap areas and the settings panel
- `app.js`: forecast (Open-Meteo), the hour in view, touch, the loop. The places of a first start are at the top, in `PLACES`; more are added in the panel (Open-Meteo's place search) and kept on the phone
- `art.js`: the drawing. The six color sets are in `SCHEMES`, near the top. Claude Mix and Your Style are made by `mixed()` from moods of those six; the picks of Your Style are kept on the phone
- `sw.js`, `manifest.webmanifest`, `icon-*.png`: what makes it installable and lets it start offline

## Run it

Serve the folder and open it: `npx serve .` (or `python -m http.server`). Opening `index.html` as a file does not work, because browsers block modules there.

## Put it on the phone

It needs an https address. GitHub Pages is free and enough:

1. Check that `git` and `gh` are installed and that `gh auth status` is signed in. If not, help the owner install and sign in.
2. Ask the owner before you create anything: a **public** repo is needed for free Pages, so anyone with the link can see the code and the two district names in it.
3. Create the repo, push this folder to `main`, and turn on Pages for `main` at `/`.
4. Wait until the address answers, open it, and check that real weather loads (no "Sample weather" beside the place name).
5. Give the owner the address. On the phone: open it in Chrome, menu, Add to Home screen, Install.

All paths are relative, so it works in a subfolder such as `name.github.io/aegean-weather/`.

## Rules for changes

- Every mark sits on one grid of square pixels. No gradients, no blur, no second pixel size. Shades come only from the dither in `tone()`.
- Six inks at a time. Change a mood by changing its inks in `SCHEMES`, in the order: ink, dark middle, accent, middle, light, cream.
- No gray, blue or navy dark looks, and no clock tower.
- Keep the credit to Open-Meteo in the panel. Their free service is for non-commercial use.
- When there is no real forecast, the app must keep saying "Sample weather".
- After a change, look at it at 412 x 915 and at 360 x 640. After changing any file, raise the number in `SHELF` in `sw.js`.
