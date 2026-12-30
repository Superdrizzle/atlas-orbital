/* Ares Atlas — approximate rover traverse routes (lat, lng-east) + streamed gallery.
   Routes are simplified waypoints from published NASA traverse maps, for orientation. */
(function () {
  window.ROVER_ROUTES = {
    perseverance: { color: '#35d3e8', label: 'Perseverance route · 45+ km', points: [
      [18.4447,77.4508],[18.455,77.445],[18.470,77.438],[18.488,77.428],[18.505,77.420],
      [18.522,77.415],[18.540,77.410],[18.555,77.405],[18.545,77.392],[18.530,77.385],
      [18.512,77.390],[18.498,77.402],[18.490,77.415],[18.500,77.430],[18.515,77.438],
      [18.535,77.435],[18.550,77.425],[18.565,77.415],[18.580,77.405],[18.592,77.398]] },
    curiosity: { color: '#ffb054', label: 'Curiosity route · 35+ km', points: [
      [-4.5895,137.4417],[-4.610,137.445],[-4.635,137.450],[-4.660,137.455],[-4.685,137.460],
      [-4.710,137.468],[-4.735,137.475],[-4.760,137.482],[-4.785,137.488],[-4.810,137.495],
      [-4.835,137.502],[-4.860,137.510],[-4.885,137.518],[-4.910,137.525],[-4.935,137.532],
      [-4.960,137.540],[-4.985,137.548],[-5.010,137.555],[-5.040,137.565],[-5.070,137.575],
      [-5.100,137.588],[-5.135,137.600],[-5.170,137.615],[-5.205,137.632],[-5.240,137.650],
      [-5.275,137.670],[-5.310,137.692],[-5.345,137.715],[-5.375,137.740],[-5.400,137.800]] },
    opportunity: { color: '#7ee787', label: 'Opportunity route · 45.16 km', points: [
      [-1.9462,354.4734],[-1.960,354.470],[-1.985,354.465],[-2.010,354.460],[-2.035,354.455],
      [-2.060,354.450],[-2.085,354.445],[-2.110,354.440],[-2.135,354.435],[-2.160,354.428],
      [-2.185,354.420],[-2.205,354.410],[-2.225,354.400],[-2.245,354.390],[-2.265,354.380],
      [-2.285,354.368],[-2.300,354.355],[-2.312,354.342],[-2.320,354.330],[-2.325,354.318]] },
    spirit: { color: '#ff7eb6', label: 'Spirit route · 7.5 km', points: [
      [-14.5718,175.4785],[-14.580,175.483],[-14.588,175.488],[-14.596,175.493],[-14.604,175.498],
      [-14.610,175.504],[-14.615,175.510],[-14.618,175.516],[-14.620,175.522],[-14.621,175.528]] }
  };
  window.ROVER_GALLERY = {"perseverance": [{"file": "perseverance-1.jpg", "title": "Jezero Crater's Delta Is Getting Closer", "nasa_id": "PIA25212", "dims": "3000,462"}, {"file": "perseverance-2.jpg", "title": "Spanning the Delta of Mars' Jezero Crater", "nasa_id": "PIA25022", "dims": "934,518"}, {"file": "perseverance-3.jpg", "title": "Perseverance's Selfie With 'Cheyava Falls'", "nasa_id": "PIA26344", "dims": "3000,2130"}, {"file": "perseverance-4.jpg", "title": "WATSON Documents Final Tube Dropped at Three Forks Sample Depot", "nasa_id": "PIA25340", "dims": "1200,1648"}], "curiosity": [{"file": "curiosity-1.jpg", "title": "Landing Site Panorama, with the Heights of Mount Sharp", "nasa_id": "PIA16101", "dims": "3000,736"}, {"file": "curiosity-2.jpg", "title": "Curiosity's Selfie at \"Rock Hall\"", "nasa_id": "PIA22960", "dims": "3000,2790"}, {"file": "curiosity-3.jpg", "title": "Gale Crater Vista, in Glorious Color", "nasa_id": "PIA16029", "dims": "3000,620"}], "opportunity": [{"file": "opportunity-1.jpg", "title": "Opportunity's Surroundings on Sol 3105, Stereo View", "nasa_id": "PIA16559", "dims": "3000,776"}, {"file": "opportunity-3.jpg", "title": "Hematite-Rich Deposits in Capri Chasma", "nasa_id": "PIA21274", "dims": "2880,1800"}, {"file": "opportunity-4.jpg", "title": "Opportunity's Tracks in Perseverance Valley", "nasa_id": "PIA23246", "dims": "2000,1200"}], "spirit": [{"file": "spirit-1.jpg", "title": "Stereo Version of Spirit Seminole Panorama", "nasa_id": "PIA08751", "dims": "3000,480"}, {"file": "spirit-2.jpg", "title": "Spirit Surroundings on West Spur, Sol 305 3-D", "nasa_id": "PIA07262", "dims": "3000,576"}, {"file": "spirit-3.jpg", "title": "Calypso Panorama of Spirit View from Troy", "nasa_id": "PIA12203", "dims": "3000,660"}, {"file": "spirit-4.jpg", "title": "Intricately Rippled Sand Deposits", "nasa_id": "PIA03274", "dims": "3000,1050"}]};
})();
