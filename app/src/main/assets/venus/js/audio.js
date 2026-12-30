/* Venus Atlas — real Venus sonifications + Holst.
 * No microphone has ever recorded Venus's surface (Venera landers carried
 * no mic), so the honest featured track is a sonification: Parker Solar
 * Probe FIELDS plasma-wave data from its 11 Jul 2020 Venus flyby, turned
 * into sound by NASA SVS. Holst (ambient:true) loops while the app is open,
 * matching Mercury Atlas behaviour. Durations/peaks measured from the
 * source files listed in ../SOURCES.md (Holst = first 118 s excerpt). */
window.MARS_SOUNDS = [
  {
    "id": "parker-venus-ionosphere",
    "featured": true,
    "title": "★ Radio emission in Venus's ionosphere",
    "place": "Parker Solar Probe flyby",
    "placeId": "parker",
    "instrument": "Parker Solar Probe FIELDS · sonification",
    "when": "Third Venus flyby · 11 Jul 2020",
    "credit": "NASA Scientific Visualization Studio / Mark SubbaRao",
    "desc": "FEATURED — the real Venus recording. Not a microphone: NASA converted Parker Solar Probe FIELDS instrument data into sound. Skimming 833 km above Venus on 11 July 2020, Parker flew through the planet's ionosphere and detected a natural low-frequency radio emission, which let scientists measure the ionosphere's density and thickness. Extract the audio track from the NASA SVS video (source in SOURCES.md) and trim any narration before bundling. Credit: NASA's Scientific Visualization Studio/Mark SubbaRao.",
    "src": "sounds/00-parker-venus-ionosphere.mp3",
    "duration": 47.5,
    "peaks": [27,29,30,29,28,30,33,31,33,36,33,33,32,30,29,29,28,29,29,22,6]
  },
  {
    "id": "holst-venus-bringer-of-peace",
    "ambient": true,
    "title": "Holst — Venus, the Bringer of Peace",
    "place": "Venus",
    "placeId": "venus",
    "instrument": "Gustav Holst · The Planets, Op. 32, II",
    "when": "United States Air Force Band",
    "credit": "USAF Band · Public domain · Wikimedia Commons",
    "desc": "Venus has no surface microphone recording, so Venus Atlas loops Holst's Venus, the Bringer of Peace from The Planets (1914–1916), performed by the United States Air Force Band. Excerpt trimmed and faded for the app, like Mercury Atlas. License: public domain (US government performance; composition public domain). Source: commons.wikimedia.org/wiki/File:Holst-_venus.ogg. This track loops at low volume while the app is open.",
    "src": "sounds/01-holst-venus-bringer-of-peace.mp3",
    "duration": 118.0,
    "peaks": [22,20,30,15,17,17,21,15,25,34,35,31,31,32,23,23,22,28,21,27,36]
  },
  {
    "id": "bepicolombo-venus-solar-wind",
    "title": "Solar wind at Venus (BepiColombo)",
    "place": "BepiColombo flyby",
    "placeId": "bepicolombo",
    "instrument": "BepiColombo MPO magnetometer · sonification",
    "when": "Second Venus flyby · 10 Aug 2021",
    "credit": "© ESA/BepiColombo/MPO-MAG/IGEP-IWF-IC-ISAS",
    "desc": "ESA converted BepiColombo Mercury Planetary Orbiter magnetometer data from its 10 August 2021 Venus flyby (550 km altitude) into sound: low wind-like noise from the solar wind interacting with Venus's atmosphere, then the sudden calm crossing the bow shock. No direct audio file is published — extract from the ESA video linked in SOURCES.md, or drop this track. Credit: ESA/BepiColombo/MPO-MAG/IGEP-IWF-IC-ISAS. Used under ESA terms for educational/informational purposes; ESA does not endorse this app.",
    "src": "sounds/02-bepicolombo-venus-solar-wind.mp3",
    "duration": 0,
    "peaks": [18,20,22,24,26,28,30,28,24,20,16,14,12,10,9,8,8,8,8,8,8]
  }
];
