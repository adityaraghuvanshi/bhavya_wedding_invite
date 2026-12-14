# Digital Wedding Patrika

A swipeable, right-to-left wedding invitation built with React, Tailwind CSS and `motion/react`.

```bash
npm install
npm run dev       # local preview
npm run build     # production files in dist/
```

## Before sharing: replace the placeholders

1. **Page artwork.** All ten designs are in `src/assets/patrika/`. Pages run in date order, so they appear in this sequence:

   | Page | File | Content |
   |---|------|------|
   | 1 | `page-01-welcome.jpg` | Welcome: a small ॥ जय जिनेन्द्र ॥, “Bhavya weds Shreya”, one line of welcome and the dates |
   | 2 | `page-07-om-temple.jpg` | Panchkalyanak Pooja, Fri 22 Jan, Nandurbar |
   | 3 | `page-04-engagement.jpg` | Randal, Kankotri and Lunch, Sat 23 Jan, Nandurbar |
   | 4 | `page-03-celebration.jpg` | Mehandi, Sun 31 Jan, Vadodara |
   | 5 | `page-08-arch-peacocks.jpg` | Breakfast, Ganesh Sthapna and Mandap Muhurat, Mon 1 Feb |
   | 6 | `page-05-haldi.jpg` | Haldi and Lunch, Mon 1 Feb |
   | 7 | `page-10-pavilion.jpg` | Mameru, Mon 1 Feb |
   | 8 | `page-02-sangeet.jpg` | Sangeet Sandhya, Mon 1 Feb |
   | 9 | `page-09-varmala.jpg` | Breakfast and Baarat, Tue 2 Feb |
   | 10 | `page-06-haldi-lotus.jpg` | Closing: "Awaiting You", Bhavya & Shreya, and a button back to the start |

   To swap a design, replace the file under the same name. To reorder pages, reorder `PATRIKA_PAGES` in `weddingData.js`. On phones each page fills the whole screen; on tablets and desktops it runs the full height of the screen in the artwork's own shape, with a blurred echo of it on either side.
2. **Names, dates, venues.** Edit `src/constants/weddingData.js`. The couple (Bhavya & Shreya) is named on the welcome and closing pages; the welcome page carries a small ॥ जय जिनेन्द्र ॥, “Bhavya weds Shreya” (`COUPLE.joiner`, also used on the closing page), one line of welcome (`WELCOME.message`) and the dates. There is no Enter button: the guest's first tap starts the music, and leaving the welcome page also asks the browser for full screen. Every page heading is shown in Hindi only; Sangeet's title is painted in the artwork, so its heading is kept for screen readers only. The Nandurbar events and the Baarat have no venue yet: fill in `venue` on those pages if you want one shown.
3. **Music.** Put a calm instrumental file into `src/assets/audio/` (mp3 recommended, ideally `sober-instrumental.mp3`) and delete the placeholder `.wav` file. Use only music you have the rights to share. If there is no audio file, the music button hides itself.
4. **Text placement.** Open the site with `?zones` (for example `http://localhost:5173/?zones`) to outline where each page's text sits. Adjust each page's `textZone` in `weddingData.js` until the text sits in the open cream area of the real artwork.

## Moving artwork (3D couples and peacocks, lotuses, lanterns, disco lights)

The transparent cut-outs in `src/assets/patrika/Gemini_Generated_Image_*.png` are laid exactly over the art they redraw, and move:

| Page | Cut-outs |
|---|---|
| Welcome, Pooja, Randal & Kankotri, Mehandi, Haldi, Sangeet, Baarat, closing | every bride & groom is in 3D: at rest exactly on the painted couple, with a cast shadow, a slow turn with light gliding across them, and a tilt that follows the mouse on desktop and the phone's motion sensor on phones (iPhones ask for permission on the first tap) |
| Mandap Muhurat, Mameru, Baarat | the peacocks pop out in 3D too, more gently |
| Closing (Haldi lotus pond) | the two floating lotuses bob on the water |
| Baarat | the pink lotus sways on its stem |
| Haldi | all six lanterns are redrawn from the lantern cut-out and swing on their strings |

The painted peacock tails on the Sangeet and Mandap Muhurat pages, and the small distant peacock on the Mameru page, still sway (no cut-out matches them). The second "peacock on a ledge" cut-out (`Gemini_Generated_Image_hnl3uyhnl3uyhnl3.png`) is not used: it does not match any peacock on the pages.

The **Sangeet** page has disco lights: coloured beams shining in from the top corners and sweeping the dance floor, twinkling sparkles and a glowing floor. Turn them off by removing `disco: true` from that page in `weddingData.js`; tune the rig in `src/animations/discoLights.js` and the colours (`disco…`) in `theme.js`.

These layers are generated. After changing a page image or a cut-out, rebuild them:

```bash
pip install opencv-python-headless numpy pillow
python scripts/build-motion-layers.py          # add --debug to preview the masks and the rebuilt pages
python scripts/build-motion-layers.py --only=page-09-varmala   # rebuild one page
```

The script locates each cut-out on its page (by matching, or from two hand-measured landmarks for cut-outs that run off the page or are drawn in another style; see `CUTOUTS` in the script), then aligns it to sub-pixel precision with ECC image alignment (on the picture itself, or on a colour silhouette such as a peacock's plumage for re-drawn cut-outs). It saves every moving part as its own image, and writes a `-base.jpg` for each page with those parts painted out, all into `src/assets/patrika/layers/`. To tune how far things swing, edit `MOTION` in `src/constants/artworkLayers.js`. To show a page flat, remove its `layers:` line in `weddingData.js`. Under reduced motion the layers keep their shadows and the disco lights stay on, but nothing moves.

## Where things live

- `src/constants/theme.js`: every colour, font family, font size and weight.
- `src/constants/weddingData.js`: content, page order and artwork imports.
- `src/logic/`: navigation, swipe, audio, loading, device detection and focus. No JSX.
- `src/animations/`: motion setup and variants (page turn, diya, petals, text reveal).
- `src/ui/`: presentational components only.

## Testing aids

- `#page-3` deep-links to a page.
- `?motion=full|lite|none` forces a motion level: lite is the low-end device mode, none is the reduced-motion mode.
- Keyboard: ← / → (also PageUp / PageDown) and Home / End.
- There is no navigation bar: guests swipe (or drag with the mouse). Faint double arrows sit at the edges and also turn the page when tapped: the next arrow (right edge, drifting left to right) is hidden on the last page; the previous arrow (left edge, drifting right to left) is hidden on the first. Neither the welcome nor the closing page has a button. Each page turn is announced to screen readers.
