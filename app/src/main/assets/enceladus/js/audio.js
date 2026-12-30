/* Enceladus Atlas — Featured Cassini RPWS Saturn-Enceladus plasma-wave
 * sonification (real mission data, honestly labeled: electromagnetic waves
 * converted to audio, time-compressed; NOT a microphone, NOT plume sound)
 * + CC0 Scheherazade ambient (Arabian Nights naming theme).
 * Peaks computed from the actual source audio (RMS, scaled to Mercury UI range).
 * Integrator: download sources in desc, extract/trim to src filenames. */
window.MARS_SOUNDS = [
  {
    "id": "cassini-rpws-saturn-enceladus-hiss",
    "featured": true,
    "title": "★ Plasma waves between Saturn and Enceladus",
    "place": "South Polar Terrain & Plumes",
    "placeId": "south-polar-terrain",
    "instrument": "Cassini RPWS · plasma-wave sonification",
    "when": "Grand Finale · 2 Sep 2017",
    "credit": "NASA/JPL-Caltech/University of Iowa",
    "desc": "FEATURED — the real Enceladus recording. Not a microphone and not the plume itself: Cassini's Radio and Plasma Wave Science (RPWS) instrument detected electromagnetic plasma waves traveling on magnetic field lines connecting Saturn directly to Enceladus (auroral hiss from the Enceladus flux tube, fed by ionized plume material). NASA/University of Iowa converted the waves to audio, compressing 16 minutes to 28.5 seconds and lowering frequency by a factor of 5. Recorded 2 Sep 2017, two weeks before Cassini's plunge into Saturn. Credit: NASA/JPL-Caltech/University of Iowa. Downloadable source (verified 200, 1,224,392 bytes, 28.514 s MP4 with AAC audio — extract audio track to MP3): https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/c/cas-enceladus-tulip-black-17-245-1214-1230.mp4 — via science.nasa.gov/resource/sound-of-saturn-radio-emissions-of-the-planet-and-enceladus/",
    "src": "sounds/00-cassini-rpws-saturn-enceladus-hiss.mp3",
    "duration": 28.5,
    "peaks": [
      6,
      12,
      18,
      27,
      33,
      33,
      33,
      36,
      30,
      27,
      24,
      21,
      21,
      18,
      15,
      15,
      18,
      15,
      12,
      12,
      12
    ]
  },
  {
    "id": "scheherazade-festival-at-baghdad",
    "ambient": true,
    "title": "Rimsky-Korsakov — Scheherazade: Festival at Baghdad",
    "place": "Baghdad Sulcus",
    "placeId": "baghdad-sulcus",
    "instrument": "Nikolai Rimsky-Korsakov · Scheherazade, Op. 35, IV",
    "when": "San Francisco Symphony / Pierre Monteux (1942)",
    "credit": "CC0 · Wikimedia Commons / Internet Archive",
    "desc": "Enceladus features are named from the Arabian Nights, so Enceladus Atlas plays Scheherazade. This is the fourth movement, Festival at Baghdad — for Baghdad Sulcus — performed by the San Francisco Symphony under Pierre Monteux, recorded 3-4 Mar 1942, released CC0 via Wikimedia Commons (source: archive.org/details/Sheherazade). Full movement is 700.7 s; excerpt trimmed and faded to 118 s for the app, looping at low volume while the app is open. Downloadable source (verified 200, 6,346,031 bytes OGG): https://upload.wikimedia.org/wikipedia/commons/2/2f/Rimsky-Korsakov._Scheherazade%2C_Symphonic_Suite%2C_Op._35_-_04_Festival_At_Baghdad_The_Sea.ogg",
    "src": "sounds/01-scheherazade-festival-at-baghdad.mp3",
    "duration": 118.0,
    "peaks": [
      14,
      2,
      6,
      8,
      8,
      8,
      2,
      24,
      14,
      17,
      5,
      6,
      5,
      8,
      3,
      4,
      6,
      10,
      17,
      19,
      18
    ]
  }
];
