/* Enceladus Atlas — curated Enceladus places (IAU gazetteer centers; lng east -180..180, converted from IAU west 0-360) and inline icon set. All coordinates are approximate. */
(function () {
  var S = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  window.MARS_ICONS = {
    rover: '<svg viewBox="0 0 24 24" ' + S + '><rect x="5" y="9.2" width="11" height="5.6" rx="1.5"/><path d="M10.4 9.2V5.8h3.4"/><circle cx="14.6" cy="5.8" r="1.1"/><path d="M16 12.2h3.2M7.2 15v1.5M11.2 15v1.5M15.2 15v1.5"/><circle cx="6.4" cy="18.2" r="2"/><circle cx="11.4" cy="18.2" r="2"/><circle cx="16.4" cy="18.2" r="2"/></svg>',
    lander: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 3v5.5"/><circle cx="12" cy="3.2" r="1.1"/><path d="M8.5 9.2h7l2 5-5.5 4.2-5.5-4.2 2-5Z"/><path d="M6.5 14.2 4 20.2M17.5 14.2 20 20.2M12 18.4v2.4"/></svg>',
    volcano: '<svg viewBox="0 0 24 24" ' + S + '><path d="m2.8 19.5 6-11.2h6.4l6 11.2H2.8Z"/><path d="M8.8 8.3c0-2 1.4-3.3 3.2-3.3s3.2 1.3 3.2 3.3"/><path d="M12 2v1.6M8.2 5.3 6.9 4.1M15.8 5.3l1.3-1.2"/><path d="m8.2 19.5 2.2-4.7h3.2l2.2 4.7"/></svg>',
    canyon: '<svg viewBox="0 0 24 24" ' + S + '><path d="M2.5 18h19M4.8 18v-6.6l3-2.1 2.7 2.5 2.6-3.4 3.2 3.2 3-1.7V18"/><path d="M8 18v-3.3M12.6 18v-4.4M17 18v-3.4"/></svg>',
    crater: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="12" r="8.4"/><ellipse cx="12" cy="12" rx="4.8" ry="3.5"/><path d="M5.2 7.1c2 1.2 4 1.8 6.2 1.8M15.2 16.1c1.5-.1 2.9-.6 4-1.3"/></svg>',
    basin: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2.2"/></svg>',
    polar: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 2.5v19M4 7.2l16 9.6M20 7.2 4 16.8"/><path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2M4.6 10.2l3.1-.5-.6-3.1M19.4 13.8l-3.1.5.6 3.1M19.4 10.2l-3.1-.5.6-3.1M4.6 13.8l3.1.5-.6 3.1"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>'
  };

  window.MARS_PLACES = [
  {
    "id": "south-polar-terrain",
    "name": "South Polar Terrain & Plumes",
    "sub": "South pole · Cassini ISS",
    "cat": "landmark",
    "type": "polar",
    "tag": "Plume source · E ring",
    "lat": -80.0,
    "lng": -30.0,
    "zoom": 5,
    "labelSide": "right",
    "desc": "South of about fifty-five degrees south latitude, Enceladus changes character completely. The ancient cratered plains give way to a circumpolar chain of folded ridges and troughs, and inside it lies the south polar terrain, a young, bright, almost crater-free province that Cassini found to be warm, fractured, and actively erupting. Four roughly parallel fractures, the tiger stripes, cross the pole, and from vents along them supersonic jets of water vapor, ice grains, salts, and organic compounds spray hundreds of kilometers into space. Much of that material escapes Enceladus altogether and feeds Saturn's broad, diffuse E ring, while some falls back as fresh snow that keeps this hemisphere among the most reflective surfaces in the solar system. Cassini flew through the plume again and again, tasting salty ice grains that could only have come from liquid water in contact with rock, detecting molecular hydrogen that hints at hydrothermal chemistry on a seafloor, and measuring a wobble in the moon's rotation that showed the ice shell is decoupled from the core by a global ocean. Heat escaping here, measured by Cassini's infrared spectrometer, is far more than sunlight or radioactivity can explain, and is ultimately powered by Saturn's tides flexing the little moon as it orbits. The marker sits near a well-imaged segment of Baghdad Sulcus at about eighty degrees south, but the true source is the whole stripe system. This is the most accessible ocean in the solar system, spraying samples of itself into space for any future spacecraft to collect.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "80.00°S · 30.00°W (representative)"
      },
      {
        "k": "Boundary",
        "v": "~55°S latitude"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS / CIRS / INMS"
      }
    ],
    "keywords": "enceladus south polar terrain plume jets tiger stripes ocean e ring cassini"
  },
  {
    "id": "baghdad-sulcus",
    "name": "Baghdad Sulcus",
    "sub": "Tiger stripe · South pole",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Longest tiger stripe",
    "lat": -86.91,
    "lng": 129.46,
    "zoom": 6,
    "labelSide": "right",
    "desc": "Baghdad Sulcus is the longest of Enceladus's four tiger stripes, a fracture about one hundred seventy-six kilometers long that passes within a few degrees of the south pole itself. Like the other stripes it is a trough roughly two kilometers wide and about five hundred meters deep, flanked by raised ridges about one hundred meters high, and its floor and walls expose coarse-grained ice that looks blue in Cassini's false-color views because large ice crystals absorb near-infrared light. Baghdad is one of the most active stripes: Cassini's cameras pinpointed individual jets erupting from vents along it, its composite infrared spectrometer found pockets of anomalous heat along its length, and its visual and infrared mapping spectrometer measured temperatures far above the surrounding terrain, in places approaching the melting point of ice at depth. Material erupting from Baghdad and Damascus tends to be richer in ice particles than material from Cairo and Alexandria, a clue that the fractures differ in width, depth, or how directly they connect to the ocean below. The stripe is thought to be a tidal shear crack, opened and closed and ground sideways by Saturn's gravity over each thirty-three-hour orbit, with eruption rates varying as the crack widens and narrows. Its name comes from Baghdad, a city in the Arabian Nights, the naming theme for features on Enceladus. Because the gazetteer center lies almost at the pole, its longitude looks odd on a flat map; the fracture itself runs across the polar cap.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "86.91°S · 129.46°E (IAU center)"
      },
      {
        "k": "Length",
        "v": "176 km"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS / CIRS"
      }
    ],
    "keywords": "baghdad sulcus tiger stripe jets heat south pole enceladus"
  },
  {
    "id": "damascus-sulcus",
    "name": "Damascus Sulcus",
    "sub": "Tiger stripe · South pole",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Particle-rich jets",
    "lat": -80.59,
    "lng": 74.13,
    "zoom": 6,
    "labelSide": "right",
    "desc": "Damascus Sulcus is the westernmost of the four great tiger stripe fractures in the way Cassini's polar maps are usually drawn, a curving trough about one hundred twenty-five kilometers long centered near eighty-one degrees south latitude. It shares the family traits of the stripes: a V-shaped valley roughly two kilometers across and hundreds of meters deep, bright flanking ridges dusted with plume fallout, and a floor of coarse, blue-tinged ice exposed where the crust has cracked open. Jets of vapor and ice grains erupt from vents along Damascus, and like Baghdad its plume material is comparatively rich in particles, suggesting its fractures tap the subsurface ocean efficiently. Cassini imaged Damascus at resolutions of a few meters per pixel during low flybys, revealing a chaotic landscape of ice blocks the size of houses, smaller cross-cutting fractures, and smooth deposits where erupted snow has settled back onto the surface. Thermal mapping showed the stripe glowing with internal heat, one of the clearest signs that tidal flexing is concentrating energy along these cracks. Models suggest the stripes are shear fractures in a thin ice shell, perhaps only a few kilometers thick near the pole, kept open against freezing by tidal working and by the warmth of the water below. Damascus takes its name from the home city of the merchant Ayyub in the Arabian Nights. Together with Baghdad, Cairo, and Alexandria, it forms the plumbing system through which Enceladus's hidden ocean announces itself to the rest of the Saturn system.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "80.59°S · 74.13°E (IAU center)"
      },
      {
        "k": "Length",
        "v": "125 km"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS"
      }
    ],
    "keywords": "damascus sulcus tiger stripe jets enceladus south pole"
  },
  {
    "id": "cairo-sulcus",
    "name": "Cairo Sulcus",
    "sub": "Tiger stripe · South pole",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Warm fracture",
    "lat": -81.62,
    "lng": -154.48,
    "zoom": 6,
    "labelSide": "left",
    "desc": "Cairo Sulcus is a tiger stripe about one hundred sixty-five kilometers long, centered near eighty-two degrees south latitude, running roughly parallel to Baghdad, Damascus, and Alexandria across Enceladus's south polar cap. The four stripes are spaced about thirty-five kilometers apart, and each is a trough some two kilometers wide and five hundred meters deep with raised, bright rims. Cassini's closest views of Cairo showed one of the plume jets erupting from a specific vent in its wall, helping scientists prove that the jets come from discrete sources inside the fractures rather than from the whole stripe at once. Compared with Baghdad and Damascus, the material from Cairo and Alexandria appears poorer in ice particles and richer in vapor, which may mean these cracks are narrower, partially sealed, or connected to shallower reservoirs. Even so, Cairo is warm: infrared measurements found elevated temperatures along its length, powered by tidal stresses that shear the fracture sideways as Enceladus orbits Saturn every thirty-three hours. The ice around the stripe is remarkably young and almost free of craters, resurfaced by plume snow and by tectonic churn, and littered with blocks and boulders of ice near the fracture. Cairo is named for the city in the Tale of Nur al-Din Ali and his son Badr al-Din Hassan, from the Arabian Nights theme used across Enceladus. Standing on its rim, in imagination, you would see jets rising from the crack, Saturn huge in a black sky, and fresh snow falling from space.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "81.62°S · 154.48°W (IAU center)"
      },
      {
        "k": "Length",
        "v": "165 km"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS / CIRS"
      }
    ],
    "keywords": "cairo sulcus tiger stripe jet vent enceladus"
  },
  {
    "id": "alexandria-sulcus",
    "name": "Alexandria Sulcus",
    "sub": "Tiger stripe · South pole",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Northernmost stripe",
    "lat": -75.63,
    "lng": -137.56,
    "zoom": 6,
    "labelSide": "left",
    "desc": "Alexandria Sulcus is the shortest and, by its gazetteer center, the northernmost of the four tiger stripes, a fracture about one hundred eleven kilometers long centered near seventy-six degrees south latitude. It completes the set of parallel cracks that slice across Enceladus's south polar terrain, each one a trough roughly two kilometers wide and about five hundred meters deep, bordered by ridges of bright, freshly fallen plume snow. Like Cairo, Alexandria tends to erupt material that is poorer in ice grains than the particle-rich jets of Baghdad and Damascus, a difference scientists use to probe how each fracture connects downward through the ice shell to the global ocean. The terrain around Alexandria is intensely fractured on smaller scales too, a maze of grooves, ridges, and blocks that records repeated episodes of cracking, shearing, and healing as Saturn's tides work the thin polar shell. Cassini's thermal instruments found the stripe warm compared with its surroundings, though the whole south polar province radiates several gigawatts of internal heat, an enormous output for a moon only five hundred four kilometers across. The near absence of impact craters here means the surface is geologically young, probably less than a million years old in places, constantly renewed by snowfall from the plume and by tectonic resurfacing. Alexandria is named for the city in the Sharper of Alexandria and the Chief of Police, from the Arabian Nights. No single Cassini portrait is devoted to Alexandria alone, so its gallery here shows honest regional views of the stripe system it belongs to.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "75.63°S · 137.56°W (IAU center)"
      },
      {
        "k": "Length",
        "v": "111 km"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS"
      }
    ],
    "keywords": "alexandria sulcus tiger stripe enceladus south pole"
  },
  {
    "id": "ali-baba",
    "name": "Ali Baba Crater",
    "sub": "Northern hemisphere · Voyager 2",
    "cat": "landmark",
    "type": "crater",
    "tag": "Ancient cratered north",
    "lat": 56.84,
    "lng": -17.51,
    "zoom": 6,
    "labelSide": "right",
    "desc": "Ali Baba is one of the largest craters on Enceladus, about thirty-four kilometers across in the current gazetteer, sitting in the heavily cratered northern hemisphere near fifty-seven degrees north latitude. It was first seen by Voyager Two in nineteen eighty-one and named for Ali Baba, hero of the tale of the forty thieves, following the Arabian Nights theme for this moon. The north of Enceladus is the opposite of its erupting south pole: an ancient landscape, possibly billions of years old, crowded with overlapping impact craters that record eons of bombardment with almost no resurfacing. Yet even here the ice has not been completely rigid. Ali Baba and its neighbor Aladdin have domed, uplifted floors, a sign of viscous relaxation, in which warm ice slowly flowed upward over geologic time and softened the crater's original bowl shape. That relaxation tells scientists the ice shell was warmer, or thinner, when these craters were young, and it lets them estimate the shell's past thickness and heat flow. Cassini's later views of the north pole, especially during the final years of the mission when the north came into sunlight, showed this cratered terrain cut by fine fractures but otherwise preserved like a fossil of the early Saturn system. The contrast could hardly be sharper: at one pole, a four-billion-year-old cratered highland; at the other, an ocean erupting into space today. Ali Baba anchors the old end of that story, proof that Enceladus has not always been as active, everywhere, as its south pole is now.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "56.84°N · 17.51°W"
      },
      {
        "k": "Diameter",
        "v": "34.09 km (IAU)"
      },
      {
        "k": "Source",
        "v": "Voyager 2 / NASA Cassini ISS"
      }
    ],
    "keywords": "ali baba crater north pole cratered terrain enceladus voyager"
  },
  {
    "id": "aladdin",
    "name": "Aladdin Crater",
    "sub": "Northern hemisphere · Voyager 2",
    "cat": "landmark",
    "type": "crater",
    "tag": "Domed crater floor",
    "lat": 62.69,
    "lng": -22.14,
    "zoom": 6,
    "labelSide": "left",
    "desc": "Aladdin is a large crater about thirty-one kilometers across in the current gazetteer, near sixty-three degrees north latitude, close to Ali Baba and the smaller crater Samad in Enceladus's ancient northern hemisphere. Voyager Two discovered it in nineteen eighty-one, and it is named for Aladdin, hero of the tale of the magic lamp. What makes Aladdin scientifically interesting is its interior: instead of a simple bowl, it has a large central dome, as if the crater floor slowly rose after the impact. Planetary scientists call this viscous relaxation. Ice, given enough warmth and time, flows like an extremely slow fluid, so a crater formed in a warm ice shell gradually flattens and its floor rebounds upward. The degree of relaxation in Aladdin and Ali Baba suggests Enceladus's northern shell was once warm enough to flow, even though the surface there is now cold, stiff, and crowded with craters that have accumulated for perhaps billions of years. Cassini finally got good sunlit views of the north polar region late in its mission, in twenty fifteen and twenty sixteen, confirming that the north is among the oldest terrains on the moon while the south pole erupts today. That north-south dichotomy is one of Enceladus's great puzzles: heat is escaping overwhelmingly at one pole, while the other preserves an ancient record. Aladdin, with its relaxed dome, is a clue that the moon's interior heat has moved around, or faded and flared, over its long history. Its gallery shows regional north-polar views, as no Cassini portrait is devoted to Aladdin alone.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "62.69°N · 22.14°W"
      },
      {
        "k": "Diameter",
        "v": "30.53 km (IAU)"
      },
      {
        "k": "Source",
        "v": "Voyager 2 / NASA Cassini ISS"
      }
    ],
    "keywords": "aladdin crater dome viscous relaxation north enceladus"
  },
  {
    "id": "samarkand-sulci",
    "name": "Samarkand Sulci",
    "sub": "Grooved belt · Saturn-facing side",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Curvilinear belt",
    "lat": 30.0,
    "lng": 32.5,
    "zoom": 5,
    "labelSide": "right",
    "desc": "Samarkand Sulci is a vast belt of grooved terrain about three hundred sixty kilometers long, centered near thirty degrees north latitude on the Saturn-facing side of Enceladus. It consists of three parts whose southern and eastern arms wrap around Sarandib Planitia, a smoother resurfaced plain, while its northern portion reaches into older cratered terrain. The belt is made of curving, roughly parallel ridges and troughs, in places standing one to one and a half kilometers high like a miniature folded mountain range, and scientists have compared parts of it to a fold belt, where ice was compressed and crumpled rather than simply pulled apart. Elsewhere the grooves record extension, so Samarkand preserves a complicated history of stresses in the shell, possibly from changes in the moon's rotation, its tidal bulge, or episodes when the interior warmed and the shell thinned. Near its southern end Cassini saw curious dark patches, five hundred to seven hundred fifty meters across, lying along ridge crests, possibly collapse pits or exposures of darker material. During Cassini's final close flyby of Enceladus in December twenty fifteen, the spacecraft imaged Samarkand's nearly parallel furrows and ridges in crisp detail. Belts like Samarkand, Hamah, and Harran frame the resurfaced plains of both hemispheres and may be older, now-quiet analogues of the active south polar terrain, places where heat once escaped and the surface was reworked. Samarkand is named from the Arabian Nights, for the realm of Shah Zaman. It is a reminder that Enceladus's activity has a geography, and a history, far beyond today's south pole.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "30.00°N · 32.50°E"
      },
      {
        "k": "Length",
        "v": "360 km (IAU)"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS"
      }
    ],
    "keywords": "samarkand sulci grooved terrain sarandib enceladus cassini"
  },
  {
    "id": "harran-sulci",
    "name": "Harran Sulci",
    "sub": "Grooved belt · Trailing hemisphere",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Frames Diyar Planitia",
    "lat": 26.39,
    "lng": 114.07,
    "zoom": 5,
    "labelSide": "right",
    "desc": "Harran Sulci is a belt of grooved terrain about two hundred ninety-one kilometers long, centered near twenty-six degrees north latitude on Enceladus's trailing hemisphere, the side that faces backward along its orbit around Saturn. It bounds Diyar Planitia to the north and east, mirroring the relationship between Samarkand Sulci and Sarandib Planitia on the opposite side of the moon, and scientists suspect the pairs formed by similar processes. Harran belongs to the curvilinear terrain that frames Enceladus's resurfaced plains: sinuous, roughly parallel ridges and troughs recording a mix of extension, compression, and shear in the ice shell. Such belts may mark where a warm, thin shell once deformed above a rising plume of heat from the interior, or where stresses from the moon's tidal shape concentrated as its rotation or orbit evolved. The terrain inside the frame, Diyar Planitia, is smoother and far less cratered than the ancient north, so the whole province was resurfaced at some point, though it is quiet today compared with the erupting south pole. Cassini's global mosaic lets us trace Harran's grooves across hundreds of kilometers and compare them with Samarkand's, testing ideas about true polar wander, in which the shell may have reoriented over the ocean and carried old active provinces away from the pole. Harran is named for the city where Khudadad's father ruled in the Arabian Nights. No single Cassini image is devoted to Harran alone, so its gallery uses honest regional views of the trailing hemisphere and the plains it frames.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "26.39°N · 114.07°E"
      },
      {
        "k": "Length",
        "v": "291 km (IAU)"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS"
      }
    ],
    "keywords": "harran sulci diyar planitia grooved terrain enceladus"
  },
  {
    "id": "diyar-planitia",
    "name": "Diyar Planitia",
    "sub": "Resurfaced plain · Trailing hemisphere",
    "cat": "landmark",
    "type": "basin",
    "tag": "Striated plains",
    "lat": -13.4,
    "lng": 108.05,
    "zoom": 5,
    "labelSide": "right",
    "desc": "Diyar Planitia is a broad region of relatively uncratered, striated terrain about three hundred twenty-five kilometers across, centered south of the equator on Enceladus's trailing hemisphere in the current gazetteer. Its surface is covered by fine, roughly parallel ridges and troughs, like a frozen plowed field, cut by larger grooves and framed to the north and east by the curving belt of Harran Sulci. The scarcity of impact craters shows Diyar was resurfaced long after the ancient northern terrain formed, probably when internal heat thinned the shell here and tectonic deformation, and possibly cryovolcanic flooding, renewed the surface. Scientists group Diyar with Sarandib Planitia on the Saturn-facing side as the moon's great resurfaced plains, each framed by a curvilinear grooved belt, a symmetry that hints at a global pattern of stress or heating in the shell. One leading idea is that Enceladus's ice shell has reoriented over its ocean through true polar wander, so provinces like Diyar and Sarandib might be former active regions, or their margins, carried to lower latitudes as the shell shifted. Cassini's mosaic of the trailing hemisphere, built from flyby images beginning in two thousand five, first revealed Diyar's striated texture in detail. Today Diyar is quiet: no jets, no measured heat anomaly like the south pole. But its smooth, grooved plains are a fossil record of an earlier episode of activity. Diyar is named for the country where Khudadad's father ruled in the Arabian Nights, and its gallery shows regional trailing-hemisphere views rather than a portrait of the plain alone.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "13.40°S · 108.05°E (IAU center)"
      },
      {
        "k": "Diameter",
        "v": "325 km (IAU)"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS"
      }
    ],
    "keywords": "diyar planitia striated plains trailing hemisphere enceladus"
  },
  {
    "id": "cufa-ebony-dorsa",
    "name": "Cufa Dorsa & Ebony Dorsum",
    "sub": "Ridged terrain · Trailing hemisphere",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Funiscular ridges",
    "lat": 3.19,
    "lng": 73.83,
    "zoom": 6,
    "labelSide": "right",
    "desc": "Near the equator of Enceladus's trailing hemisphere lies a strange province of rounded, branching ridges called the dorsa, of which Cufa Dorsa, about ninety kilometers across, and nearby Ebony Dorsum, about seventy kilometers across, are the named examples. The ridges are roughly five kilometers wide, convex and bulbous, running in semi-parallel patterns that planetary scientists call funiscular, from the Latin for rope-like. They are interpreted as thrust blocks: slabs of ice pushed up and over neighboring terrain by compression, crumpling the shell like a rug being shoved across a floor. That makes the dorsa important evidence that Enceladus's shell has not only been pulled apart, as at the tiger stripes and grooved belts, but also squeezed, perhaps as the moon's tidal shape changed, as its shell froze and expanded, or as it reoriented over the ocean. Similar ropey ridges appear inside the south polar terrain, suggesting the same compressional process operates there today on a smaller scale. The dorsa sit within the eastern hemisphere's network of deformed terrain, near the resurfaced plains, and their relatively fresh appearance suggests they are younger than the ancient cratered north. Cassini's global mosaic maps them clearly, though no single famous portrait is devoted to Cufa or Ebony alone, so this gallery uses honest regional views. Both names come from cities in the Tale of Kamar al-Zaman in the Arabian Nights. In a world famous for cracks that spray an ocean into space, Cufa and Ebony record the opposite motion: ice piling up under compression, a mountain-building episode on a moon smaller than Britain.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "3.19°N · 73.83°E (Cufa)"
      },
      {
        "k": "Ebony Dorsum",
        "v": "5.74°N · 79.46°E · 70 km"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS"
      }
    ],
    "keywords": "cufa dorsa ebony dorsum ridges thrust funiscular enceladus"
  },
  {
    "id": "anbar-fossae",
    "name": "Anbar Fossae",
    "sub": "Equatorial troughs · Saturn-facing side",
    "cat": "landmark",
    "type": "canyon",
    "tag": "Fossae system",
    "lat": -8.76,
    "lng": 36.68,
    "zoom": 5,
    "labelSide": "right",
    "desc": "Anbar Fossae is a system of narrow, shallow troughs, or fossae, about one hundred sixty-five kilometers across, centered just south of the equator on the Saturn-facing side of Enceladus. Fossae are graben-like depressions where a strip of crust has dropped down between roughly parallel faults as the surface was pulled apart, and Anbar's troughs record extensional stress in the ice shell at low latitudes, far from the active south pole. It lies in a neighborhood of other tectonic features, not far from Samarkand Sulci and Sarandib Planitia, in terrain that is moderately cratered and cut by curving fractures, an intermediate-age province between the ancient north and the young resurfaced plains. Mapping features like Anbar across the whole moon is how scientists reconstruct Enceladus's stress history: the orientations of troughs, grooves, and ridges at different latitudes and longitudes test models of tidal stress, shell thickening and thinning, and possible reorientation of the shell over the global ocean. Some equatorial fractures may even be related to the same tidal working that opens and closes the tiger stripes today, expressed more weakly where the shell is thicker and colder. Cassini's controlled global mosaic, at about one hundred meters per pixel, traces Anbar's troughs clearly, though no single portrait image is devoted to it, so its gallery shows honest regional and global views. Anbar is named for the city in the Tale of the Prior who became a Moslem, from the Arabian Nights. Small and quiet as it looks, Anbar is part of the global fracture pattern that makes Enceladus a tectonic world, not just a geyser at one pole.",
    "facts": [
      {
        "k": "Coordinates",
        "v": "8.76°S · 36.68°E"
      },
      {
        "k": "Diameter",
        "v": "165 km (IAU)"
      },
      {
        "k": "Source",
        "v": "NASA Cassini ISS"
      }
    ],
    "keywords": "anbar fossae troughs equator fractures enceladus"
  }
];
})();
