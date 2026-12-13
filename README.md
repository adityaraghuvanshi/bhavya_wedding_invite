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
   | 1 | `page-01-welcome.jpg` | Welcome: Jai Jinendra, names and welcome message |
   | 2 | `page-07-om-temple.jpg` | Panchkalyanak Pooja, Fri 22 Jan, Nandurbar |
   | 3 | `page-04-engagement.jpg` | Randal, Kankotri and Lunch, Sat 23 Jan, Nandurbar |
   | 4 | `page-03-celebration.jpg` | Mehandi, Sun 31 Jan, Vadodara |
   | 5 | `page-08-arch-peacocks.jpg` | Breakfast, Ganesh Sthapna and Mandap Muhurat, Mon 1 Feb |
   | 6 | `page-05-haldi.jpg` | Haldi and Lunch, Mon 1 Feb |
   | 7 | `page-10-pavilion.jpg` | Mameru, Mon 1 Feb |
   | 8 | `page-02-sangeet.jpg` | Sangeet Sandhya, Mon 1 Feb |
   | 9 | `page-09-varmala.jpg` | Breakfast and Baarat, Tue 2 Feb |
   | 10 | `page-06-haldi-lotus.jpg` | Closing: "Awaiting You", names, and a button back to the start |

   To swap a design, replace the file under the same name. To reorder pages, reorder `PATRIKA_PAGES` in `weddingData.js`. The frame adopts the artwork's aspect ratio automatically.
2. **Names, dates, venues.** Edit `src/constants/weddingData.js`. Every value marked `PLACEHOLDER` needs replacing (the couple's names). The Nandurbar events and the Baarat have no venue yet: fill in `venue` on those pages if you want one shown.
3. **Music.** Put a calm instrumental file into `src/assets/audio/` (mp3 recommended, ideally `sober-instrumental.mp3`) and delete the placeholder `.wav` file. Use only music you have the rights to share. If there is no audio file, the music button hides itself.
4. **Text placement.** Open the site with `?zones` (for example `http://localhost:5173/?zones`) to outline where each page's text sits. Adjust each page's `textZone` in `weddingData.js` until the text sits in the open cream area of the real artwork.

## Moving artwork (3D couples, lanterns, peacock tails)

The couple cut-outs (`src/assets/patrika/Gemini_Generated_Image_*.png`) sit exactly over the couples on pages 01–04 and pop off the page in 3D: a lift, a cast shadow, a slow turn, and a tilt that follows the mouse on desktop. The Haldi lanterns swing and the peacock tails (pages 02, 08, 09, 10) sway.

These layers are generated. After changing a page image or a cut-out, rebuild them:

```bash
pip install opencv-python-headless numpy pillow
python scripts/build-motion-layers.py          # add --debug to preview the masks
```

The script locates each cut-out on its page, saves every moving part as its own image, and writes a `-base.jpg` for each page with those parts painted out, all into `src/assets/patrika/layers/`. To tune how far things swing, edit `MOTION` in `src/constants/artworkLayers.js`. To show a page flat, remove its `layers:` line in `weddingData.js`. Under reduced motion the layers stay lifted but nothing moves.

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
- Navigation shows one dot per page where they fit, and a compact "3 / 10" counter on narrow screens and in the landscape side panel.
