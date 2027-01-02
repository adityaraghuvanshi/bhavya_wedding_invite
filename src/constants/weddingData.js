/**
 * WEDDING DATA — everything a family member may want to edit lives here:
 * invocation, couple names, welcome page, music, and the ordered patrika pages.
 *
 * Page artwork is imported statically. Pages run in DATE order of the events; the order
 * of PATRIKA_PAGES below is the page order:
 *    1 page-01-welcome.jpg        Welcome · Jai Jinendra, names, welcome thought
 *    2 page-07-pooja.jpg          Panchkalyanak Pooja · Fri 22 Jan · Nandurbar
 *    3 page-04-engagement.jpg     Randal & Kankotri · Sat 23 Jan · Nandurbar
 *    4 page-03-celebration.jpg    Mehandi · Sun 31 Jan · Vadodara
 *    5 page-08-arch-peacocks.jpg  Ganesh Sthapna & Mandap Muhurat · Mon 1 Feb morning
 *    6 page-05-haldi.jpg          Haldi · Mon 1 Feb
 *    7 page-10-pavilion.jpg       Mameru · Mon 1 Feb
 *    8 page-02-sangeet.jpg        Sangeet Sandhya · Mon 1 Feb evening
 *    9 page-09-varmala.jpg        Baarat · Tue 2 Feb
 *   10 page-06-haldi-lotus.jpg    Closing · awaiting your presence
 */
import welcomeArt from '../assets/patrika/page-01-welcome.jpg';
import sangeetArt from '../assets/patrika/page-02-sangeet.jpg';
import celebrationArt from '../assets/patrika/page-03-celebration.jpg';
import engagementArt from '../assets/patrika/page-04-engagement.jpg';
import haldiArt from '../assets/patrika/page-05-haldi.jpg';
import haldiLotusArt from '../assets/patrika/page-06-haldi-lotus.jpg';
import poojaArt from '../assets/patrika/page-07-pooja.jpg';
import archPeacocksArt from '../assets/patrika/page-08-arch-peacocks.jpg';
import varmalaArt from '../assets/patrika/page-09-varmala.jpg';
import pavilionArt from '../assets/patrika/page-10-pavilion.jpg';
import { artworkLayers } from './artworkLayers';

/* ───────────────────────── Invocation & couple ───────────────────────── */
export const INVOCATION = {
  devanagari: '॥ जय जिनेन्द्र ॥',
  latin: 'Jai Jinendra',
  lang: 'hi',
};

export const COUPLE = {
  bride: { name: 'Shreya' },
  groom: { name: 'Bhavya' },
  /** Which name is written first (welcome and closing pages). */
  order: ['groom', 'bride'],
  /** Written between the names on the welcome and closing pages: “Bhavya weds Shreya”. */
  joiner: 'weds',
};

export const WELCOME = {
  /** Shown joined by “ · ”; a narrow screen breaks the line only between these parts. Set to [] to hide. */
  datesLine: ['22 January – 2 February 2027', 'Nandurbar & Vadodara'],
  /** One line of welcome under the names. */
  message: 'We joyfully welcome you to our wedding.',
};

/* ─────────────────────────────── Event times ─────────────────────────────── */
// Every schedule time below is India Standard Time (IST), wherever the guest opens the link.
// On a wedding day the patrika opens on the page of the occasion happening now (or next),
// tags "Today" / "Tomorrow" on the dates, and marks today's items "Now" / "Up next".
export const EVENT_TIME = {
  /** How long an item lasts when its time has no end and the next item starts much later. */
  defaultDurationMin: 120,
};

/* ─────────────────────────────── Music ─────────────────────────────── */
// Any file dropped into src/assets/audio/ is picked up automatically (mp3 preferred).
// If the folder is empty or the file fails to load, the music control hides itself.
const audioFiles = import.meta.glob('../assets/audio/*.{mp3,m4a,ogg,wav}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const AUDIO_CONFIG = {
  /** Preferred file name (without extension) inside src/assets/audio/. */
  preferredName: 'jashn-e-bahaara-flute',
  sources: audioFiles,
  title: 'Jashn-e-Bahaara, flute instrumental',
  volume: 0.35,
  fadeInMs: 1800,
  loop: true,
};

/* ─────────────────────────────── Artwork ─────────────────────────────── */
export const ARTWORK = {
  /** Used only until the first page image has loaded and reported its real size. */
  fallbackAspectRatio: 9 / 16,
  /** Max wait for the first image before the loader steps aside anyway. */
  loaderTimeoutMs: 3500,
};

/* ─────────────────────────────── Pages ───────────────────────────────
 * textZone: where overlaid text sits, as % of the page artwork, chosen so text
 * stays inside each design's open cream space and never covers the couple,
 * titles or other illustrated focal points. Open the site with `?zones` to
 * outline these boxes while fine-tuning against the real artwork.
 *
 * schedule: one entry per day. `date` is ISO (YYYY-MM-DD); the weekday and
 * "22 January 2027" label are generated from it. Each item has a time and name;
 * add `venue` when it differs from the page's `venue`, and `highlight: true` for
 * the page's main ceremony. Times are IST. Give a range ("7:00–8:30 AM") or
 * `ends: '11:30 PM'` when an item's end matters for the live "Now" marker; otherwise it
 * runs until the next item that day starts (at most EVENT_TIME.defaultDurationMin).
 *
 * layers: the artwork's moving parts (3D couple and peacock cut-outs, floating lotuses,
 * lanterns, swaying flowers and peacock tails), from constants/artworkLayers.js. Remove the
 * line to show a page's artwork flat.
 *
 * disco: true lights the page with disco lights (sweeping coloured beams, sparkles).
 *
 * cropFocus: phones show the artwork a little cropped at the sides; by default the crop
 * slides to keep the couple whole (see logic/coverFocus.js). Set 0 (keep the left edge),
 * 0.5 (centred) or 1 (keep the right edge) to fix it for a page.
 *
 * cropFocusY: wider screens (desktop, iPad) trim a little of the artwork's top and bottom,
 * evenly by default. Set 1 to keep the bottom whole (a figure sitting at the very bottom).
 *
 * paper: show the artwork whole on every screen (never cropped), on this colour, for a
 * design whose important parts reach its very edges.
 */
export const PATRIKA_PAGES = [
  {
    id: 'welcome',
    kind: 'welcome',
    navLabel: 'Welcome',
    image: welcomeArt,
    layers: artworkLayers('page-01-welcome'),
    imageAlt:
      'Warm beige paper with pink and white petals drifting down; at the bottom, the couple in white stand hand in hand beneath a small domed pavilion draped in pink blossoms, between evergreen trees and lotuses.',
    textZone: { top: '21.5%', left: '6%', width: '88%', height: '36%' },
    /** Short screens: a smaller monogram, so the words get more room. */
    compactZone: { top: '16%', left: '5%', width: '90%', height: '41.5%' },
  },
  {
    id: 'pooja',
    kind: 'ceremony',
    navLabel: 'Panchkalyanak Pooja',
    image: poojaArt,
    layers: artworkLayers('page-07-pooja'),
    // Its lamps, kalash and flowers reach every edge of the design: never trimmed, the
    // artwork is shown whole on its own paper colour, its edges fading into it.
    paper: 'var(--pk-color-pooja-paper)',
    imageAlt:
      'Ivory paper framed in fine gold lines; jasmine garlands, mango leaves and small brass bells hang from the top corners, and along the bottom stand two lit brass lamps, a brass kalash crowned with a coconut and mango leaves and garlanded with jasmine, a bowl of white flowers and pink lotuses.',
    title: 'Panchkalyanak Pooja',
    titleDevanagari: 'पंचकल्याणक पूजा',
    titleInArtwork: false,
    city: 'Nandurbar',
    venue: '',
    schedule: [{ date: '2027-01-22', items: [{ time: '10:00 AM', name: 'Panchkalyanak Pooja', highlight: true }] }],
    note: '',
    mapUrl: '',
    textZone: { top: '21%', left: '12%', width: '76%', height: '42%' },
  },
  {
    id: 'kankotri',
    kind: 'ceremony',
    navLabel: 'Randal & Kankotri',
    image: engagementArt,
    layers: artworkLayers('page-04-engagement'),
    imageAlt:
      'Scalloped arch with pink lotuses and a central mandala, domes and topiaries on the sides, and the couple seated together on a flower-backed bench — groom in a pink vest and white kurta, bride in a rose and maroon lehenga.',
    title: 'Randal & Kankotri',
    titleDevanagari: 'रांदल · कंकोत्री',
    titleInArtwork: false,
    city: 'Nandurbar',
    venue: '',
    schedule: [
      {
        date: '2027-01-23',
        items: [
          { time: '7:00 AM', name: 'Randal', highlight: true },
          { time: '9:00 AM', name: 'Kankotri', highlight: true },
          { time: '12:30 PM', name: 'Lunch' },
        ],
      },
    ],
    note: '',
    mapUrl: '',
    textZone: { top: '17%', left: '12%', width: '76%', height: '46%' },
  },
  {
    id: 'mehandi',
    kind: 'ceremony',
    navLabel: 'Mehandi',
    image: celebrationArt,
    layers: artworkLayers('page-03-celebration'),
    imageAlt:
      'Scalloped arch with pink lotuses and a subtle mandala, floral branches along the sides; at the bottom, between domed pavilions, green topiary bushes and banana leaves, a hand draws mehendi on the bride’s hand with a henna cone, among pink flowers and leaves.',
    title: 'Mehandi',
    titleDevanagari: 'मेहंदी',
    titleInArtwork: false,
    city: 'Vadodara',
    venue: 'Hotel Monville',
    schedule: [{ date: '2027-01-31', items: [{ time: '2:00 PM', name: 'Mehandi', highlight: true }] }],
    note: '',
    mapUrl: 'https://maps.app.goo.gl/A1SrrjHKgj5nyCc67?g_st=awb',
    // In the arch, above the mehendi hands (artwork layer, from 65.3% down).
    textZone: { top: '17%', left: '12%', width: '76%', height: '44%' },
    // The mehendi hands reach the very bottom: wider screens trim the top of the arch instead.
    cropFocusY: 1,
  },
  {
    id: 'mandap-muhurat',
    kind: 'ceremony',
    navLabel: 'Mandap Muhurat',
    image: archPeacocksArt,
    layers: artworkLayers('page-08-arch-peacocks'),
    imageAlt:
      'A pale scalloped arch with roses in the corners and a faint mandala; a peacock perches on blossoming branches to the right; at the bottom left Lord Ganesh sits cross-legged in a saffron and maroon turban, holding a lotus, an axe and a modak, among domes, topiaries and lotuses, beside a second peacock.',
    title: 'Mandap Muhurat',
    titleDevanagari: 'मंडप मुहूर्त',
    titleInArtwork: false,
    city: 'Vadodara',
    venue: 'Hotel Monville',
    schedule: [
      {
        date: '2027-02-01',
        items: [
          { time: '7:00–8:30 AM', name: 'Breakfast' },
          { time: '7:30 AM', name: 'Ganesh Sthapna', highlight: true },
          { time: '8:30 AM', name: 'Mandap Muhurat', highlight: true },
        ],
      },
    ],
    note: '',
    mapUrl: 'https://maps.app.goo.gl/A1SrrjHKgj5nyCc67?g_st=awb',
    // In the arch, above Lord Ganesh (artwork layer, from 68.8% down).
    textZone: { top: '15%', left: '12%', width: '70%', height: '47%' },
    // Ganesh sits at the very bottom: wider screens trim the top of the arch instead.
    cropFocusY: 1,
  },
  {
    id: 'haldi',
    kind: 'ceremony',
    navLabel: 'Haldi',
    image: haldiArt,
    layers: artworkLayers('page-05-haldi'),
    imageAlt:
      'Warm cream and marigold pattern with a marigold garland and hanging golden lanterns at the top, floral medallions, kalash, kites and dhol at the sides, and the couple in yellow floral attire standing together at the bottom centre.',
    title: 'Haldi',
    titleDevanagari: 'हल्दी',
    titleInArtwork: false,
    city: 'Vadodara',
    venue: '7th Floor, Alive Banquet, Hotel Monville',
    schedule: [
      {
        date: '2027-02-01',
        items: [
          { time: '10:00 AM', name: 'Haldi', highlight: true },
          { time: '12:30 PM', name: 'Lunch' },
        ],
      },
    ],
    note: '',
    mapUrl: 'https://maps.app.goo.gl/A1SrrjHKgj5nyCc67?g_st=awb',
    textZone: { top: '15%', left: '13%', width: '74%', height: '36.5%' },
  },
  {
    id: 'mameru',
    kind: 'ceremony',
    navLabel: 'Mameru',
    image: pavilionArt,
    layers: artworkLayers('page-10-pavilion'),
    imageAlt:
      'A soft watercolour garden: pink blossoms in the top corner, birds over a misty lake, a carved marble pavilion on the right with peacocks on its steps, and a lotus pond full of peonies and lotuses below.',
    title: 'Mameru',
    titleDevanagari: 'मामेरू',
    titleInArtwork: false,
    city: 'Vadodara',
    venue: '7th Floor, Alive Banquet, Hotel Monville',
    schedule: [{ date: '2027-02-01', items: [{ time: '3:30 PM', name: 'Mameru', highlight: true }] }],
    note: '',
    mapUrl: 'https://maps.app.goo.gl/A1SrrjHKgj5nyCc67?g_st=awb',
    textZone: { top: '19.5%', left: '3%', width: '61%', height: '34%' },
  },
  {
    id: 'sangeet',
    kind: 'ceremony',
    navLabel: 'Sangeet Sandhya',
    image: sangeetArt,
    layers: artworkLayers('page-02-sangeet'),
    disco: true,
    imageAlt:
      'Pastel floral border and golden scalloped arch with “संगीत” written near the top; below, the couple in a teal lehenga and navy bandhgala stand beside domed pavilions with a peacock on the left.',
    title: 'Sangeet Sandhya',
    titleDevanagari: 'संगीत',
    /** The artwork already paints “संगीत”, so the overlay does not repeat it. */
    titleInArtwork: true,
    city: 'Vadodara',
    venue: '7th Floor, Alive Banquet, Hotel Monville',
    schedule: [{ date: '2027-02-01', items: [{ time: '7:30 PM', name: 'Sangeet Sandhya', highlight: true }] }],
    note: '',
    mapUrl: 'https://maps.app.goo.gl/A1SrrjHKgj5nyCc67?g_st=awb',
    textZone: { top: '27.5%', left: '13%', width: '74%', height: '30.5%' },
  },
  {
    id: 'baarat',
    kind: 'ceremony',
    navLabel: 'Baarat & Wedding',
    image: varmalaArt,
    layers: artworkLayers('page-09-varmala'),
    imageAlt:
      'A carved rose-sandstone arch with a pink lotus and flying doves; below, the bride in a red lehenga and the groom in an ivory sherwani and green safa exchange a rose garland, beside a peacock, banana leaves and a lattice balustrade.',
    title: 'Baarat & Wedding',
    titleDevanagari: 'बारात एवं विवाह',
    titleInArtwork: false,
    city: '',
    venue: 'Gayatri Marriage Hall',
    schedule: [
      {
        date: '2027-02-02',
        items: [
          { time: '7:00 AM', name: 'Breakfast' },
          { time: '8:30 AM', name: 'Baarat & Wedding', highlight: true },
        ],
      },
    ],
    note: '',
    mapUrl: 'https://maps.app.goo.gl/awGZCMSVk1KgC2bV9?g_st=aw',
    textZone: { top: '17%', left: '20%', width: '58%', height: '38.5%' },
  },
  {
    id: 'closing',
    kind: 'closing',
    navLabel: 'With Love',
    image: haldiLotusArt,
    layers: artworkLayers('page-06-haldi-lotus'),
    imageAlt:
      'Scalloped arch draped with golden-yellow hanging blossoms, distant trees and a lattice railing, turquoise water with floating pink lotuses, and the couple in yellow seated on open lotus blooms.',
    title: 'Awaiting You',
    titleDevanagari: 'सादर आमंत्रण',
    message: 'Your blessings and presence will make these celebrations complete.',
    signOff: 'With love, from both our families',
    textZone: { top: '23%', left: '11%', width: '78%', height: '38.5%' },
  },
];
