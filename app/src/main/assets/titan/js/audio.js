/* Titan Atlas — real Huygens descent audio.
 * Huygens' HASI-PWA acoustic sensor recorded the descent; the released
 * files are reconstructions from its sampled acoustic data (honest label
 * in each desc), processed by the HASI-PWA team / Planetary Society.
 * Durations/peaks measured from the source files in ../SOURCES.md.
 * Descent reconstruction (ambient:true) loops while the app is open,
 * matching Mercury Atlas behaviour. */
window.MARS_SOUNDS = [
  {
    "id": "huygens-landing",
    "featured": true,
    "title": "★ Huygens lands on Titan",
    "place": "Huygens Landing Site",
    "placeId": "huygens",
    "instrument": "Huygens HASI-PWA acoustic sensor",
    "when": "Touchdown · 14 Jan 2005",
    "credit": "HASI-PWA Team / The Planetary Society (processing)",
    "desc": "FEATURED — the real Titan recording. ESA's Huygens probe carried an acoustic sensor through Titan's atmosphere; this is the landing sequence reconstructed from its HASI-PWA data, processed with help from The Planetary Society. You hear the descent wind die away as the probe settles onto the damp, pebble-strewn plain at −179 °C — the only landing ever made in the outer solar system. Credit: HASI-PWA Team / The Planetary Society. Source file in SOURCES.md.",
    "src": "sounds/00-huygens-landing.mp3",
    "duration": 12.1,
    "peaks": [36,36,34,32,30,27,26,24,23,23,20,6,6,6,6,6,6,6,6,6,6]
  },
  {
    "id": "huygens-descent-reconstruction",
    "ambient": true,
    "title": "Descending through Titan's haze",
    "place": "Huygens descent",
    "placeId": "huygens",
    "instrument": "Huygens HASI acoustic sensor · reconstruction",
    "when": "Descent · 14 Jan 2005",
    "credit": "ESA/ASI/UPD/IWF · HASI team",
    "desc": "A laboratory reconstruction, from Huygens HASI microphone samples taken at different times during the 2-hour-28-minute parachute descent, of what a traveller riding the probe would have heard: the rush of dense nitrogen wind past the descent module. Honest label: reconstruction from sampled data, not a continuous tape recording. Credit: ESA/ASI/UPD/IWF. This track loops at low volume while the app is open.",
    "src": "sounds/01-huygens-descent-reconstruction.mp3",
    "duration": 22.7,
    "peaks": [27,19,24,36,27,25,21,30,25,19,25,27,28,23,25,32,30,21,21,25,25]
  },
  {
    "id": "huygens-descent-10-seconds",
    "title": "The whole 2.5-hour descent in 10 seconds",
    "place": "Huygens descent",
    "placeId": "huygens",
    "instrument": "Huygens HASI-PWA acoustic sensor",
    "when": "Descent · 14 Jan 2005",
    "credit": "HASI-PWA Team / The Planetary Society (processing)",
    "desc": "Huygens' entire two-and-a-half-hour parachute descent through Titan's atmosphere, time-compressed into about nine seconds from its HASI-PWA acoustic data. The rising rush is the thickening nitrogen air as the probe falls toward the surface. Credit: HASI-PWA Team / The Planetary Society.",
    "src": "sounds/02-huygens-descent-10-seconds.mp3",
    "duration": 8.7,
    "peaks": [19,23,26,26,27,27,28,28,30,30,32,32,32,34,33,33,34,35,34,36,25]
  },
  {
    "id": "huygens-radar-altimeter",
    "title": "Radar echoes from Titan's surface",
    "place": "Huygens final descent",
    "placeId": "huygens",
    "instrument": "Huygens radar altimeter · sonification",
    "when": "Final kilometres · 14 Jan 2005",
    "credit": "ESA/ASI/UPD/CNRS/IAA/RSSD/IWF",
    "desc": "Not a microphone: radar echoes Huygens received from Titan's surface during the last kilometres of descent, converted into audible sound. As the probe approaches the ground, pitch and intensity rise; the pattern of echoes carries information about the topography below. Credit: ESA/ASI/UPD/CNRS/IAA/RSSD/IWF.",
    "src": "sounds/03-huygens-radar-altimeter.mp3",
    "duration": 63.6,
    "peaks": [18,16,14,15,28,26,23,27,19,20,18,22,24,25,31,33,33,35,36,36,36]
  },
  {
    "id": "cassini-radio-ear-huygens",
    "title": "Cassini's radio ear on Huygens",
    "place": "Huygens descent + surface",
    "placeId": "huygens",
    "instrument": "Huygens carrier signal · sonification",
    "when": "14 Jan 2005 · ~4 hours in 1 minute",
    "credit": "Ralph Lorenz / Miguel Perez · ESA",
    "desc": "A tone whose pitch tracks the strength of Huygens' radio signal as received by Cassini, covering about four hours in one minute: parachute deployment, the two-and-a-half-hour descent, touchdown (the marked change about 43 seconds in), and over an hour on the surface. Made by Ralph Lorenz from data formatted by Miguel Perez (ESTEC). Credit: ESA / University of Arizona.",
    "src": "sounds/04-cassini-radio-ear-huygens.mp3",
    "duration": 61.1,
    "peaks": [35,35,35,35,35,35,36,36,36,36,36,35,32,29,22,6,7,7,7,7,7]
  }
];
