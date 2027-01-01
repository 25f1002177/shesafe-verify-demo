/* SheSafe Verify — sample dataset for the demo.
   Every record is dated relative to page load so the demo always reads as current.
   Facilities, operators and reports are illustrative samples, not live coverage. */
(function () {
  "use strict";
  var NOW = Date.now();
  var D = 864e5;
  function ago(days) { return new Date(NOW - days * D).toISOString(); }
  function rec(days, by, pass) { return { at: ago(days), by: by, pass: pass }; }

  var FEATURES = {
    water: { label: "Running water", short: "Water", test: "Tap runs and the basin fills",
      icon: '<path d="M12 3c3.2 4 6 7.3 6 10.4A6 6 0 0 1 6 13.4C6 10.3 8.8 7 12 3z"/>' },
    lock: { label: "Lock from inside", short: "Lock", test: "Door closes and the bolt engages",
      icon: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' },
    light: { label: "Light after dark", short: "Light", test: "Interior light switches on",
      icon: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3z"/>' },
    clean: { label: "Floor and seat clean", short: "Clean", test: "Floor dry, seat and pan clean",
      icon: '<path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>' },
    bin: { label: "Bin with lid", short: "Bin", test: "Covered bin present and emptied",
      icon: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>' },
    hours: { label: "Hours match the sign", short: "Hours", test: "Open through the posted hours",
      icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>' }
  };

  var TYPE_FEATURES = {
    "Transport hub": ["water", "lock", "light", "clean", "hours"],
    "Public toilet": ["water", "lock", "light", "clean", "bin"],
    "Market": ["water", "lock", "light", "clean", "bin"],
    "School": ["water", "lock", "light", "clean", "bin"],
    "Workplace": ["water", "lock", "light", "clean", "bin"]
  };

  var FACILITIES = [
    {
      id: "sealdah", name: "Sealdah station, east concourse block", type: "Transport hub",
      locality: "Sealdah", cluster: "Sealdah–Taltala", x: 46, y: 29,
      managedBy: "Station authority", hours: "5 am – 11 pm", attendant: "Yes", fee: "Free",
      records: { water: rec(0.5, "CH-04", true), lock: rec(0.5, "CH-04", true), light: rec(0.5, "CH-04", true), clean: rec(0.5, "CH-04", true), hours: rec(0.5, "CH-04", true) }
    },
    {
      id: "parkstreet", name: "Park Street metro, gate 2 block", type: "Transport hub",
      locality: "Park Street", cluster: "Park Street–Camac Street", x: 38, y: 48,
      managedBy: "Station authority", hours: "6 am – 10 pm", attendant: "Yes", fee: "Rs 5",
      records: { water: rec(2.5, "CH-02", false), lock: rec(0.9, "CH-02", true), light: rec(0.9, "CH-02", true), clean: rec(0.9, "CH-02", true), hours: rec(0.9, "CH-02", true) }
    },
    {
      id: "gariahat", name: "Gariahat market, south block", type: "Market",
      locality: "Gariahat", cluster: "Ballygunge–Gariahat", x: 56, y: 70,
      managedBy: "Market committee", hours: "7 am – 9 pm", attendant: "No", fee: "Rs 5",
      records: { water: rec(0.45, "CH-07", true), lock: rec(0.45, "CH-07", false), light: rec(0.45, "CH-07", true), clean: rec(0.45, "CH-07", true), bin: rec(0.45, "CH-07", true) }
    },
    {
      id: "collegest", name: "Community toilet, College Street", type: "Public toilet",
      locality: "College Street", cluster: "College Street–Amherst", x: 42, y: 19,
      managedBy: "Municipal operator", hours: "6 am – 10 pm", attendant: "No", fee: "Free",
      records: { water: rec(17, "CH-11", true), lock: rec(17, "CH-11", true), light: rec(17, "CH-11", false), clean: rec(17, "CH-11", true), bin: rec(17, "CH-11", true) }
    },
    {
      id: "jadavpur", name: "Jadavpur 8B bus terminus block", type: "Transport hub",
      locality: "Jadavpur", cluster: "Jadavpur–Santoshpur", x: 63, y: 86,
      managedBy: "Station authority", hours: "5 am – 11 pm", attendant: "Yes", fee: "Rs 5",
      records: { water: rec(0.35, "CH-07", true), lock: rec(0.35, "CH-07", true), light: rec(0.35, "CH-07", true), clean: rec(0.35, "CH-07", true), hours: rec(0.35, "CH-07", true) }
    },
    {
      id: "behala", name: "Community toilet, Behala Chowrasta", type: "Public toilet",
      locality: "Behala", cluster: "Behala–Thakurpukur", x: 20, y: 78,
      managedBy: "Municipal operator", hours: "6 am – 9 pm", attendant: "No", fee: "Free",
      records: { water: rec(33, "CH-09", false), lock: rec(33, "CH-09", true), light: rec(33, "CH-09", false), clean: rec(33, "CH-09", false), bin: rec(33, "CH-09", true) }
    },
    {
      id: "camac", name: "Camac Street office block, third floor", type: "Workplace",
      locality: "Camac Street", cluster: "Park Street–Camac Street", x: 44, y: 57,
      managedBy: "Building manager", hours: "8 am – 8 pm", attendant: "Yes", fee: "Free",
      records: { water: rec(0.08, "CH-02", true), lock: rec(0.08, "CH-02", true), light: rec(0.08, "CH-02", true), clean: rec(0.08, "CH-02", true), bin: rec(0.08, "CH-02", true) }
    },
    {
      id: "school", name: "Girls' school, Ballygunge Circular Road", type: "School",
      locality: "Ballygunge", cluster: "Ballygunge–Gariahat", x: 52, y: 62,
      managedBy: "School authority", hours: "7 am – 4 pm", attendant: "Yes", fee: "Free",
      records: { water: rec(9, "CH-04", true), lock: rec(9, "CH-04", true), light: rec(9, "CH-04", true), clean: rec(9, "CH-04", true), bin: rec(9, "CH-04", false) }
    },
    {
      id: "shyambazar", name: "Community toilet, Shyambazar five-point", type: "Public toilet",
      locality: "Shyambazar", cluster: "Shyambazar–Belgachia", x: 50, y: 9,
      managedBy: "Municipal operator", hours: "5 am – 10 pm", attendant: "Yes", fee: "Free",
      records: { water: rec(9.5, "CH-11", true), lock: rec(9.5, "CH-11", true), light: rec(9.5, "CH-11", true), clean: rec(9.5, "CH-11", true), bin: rec(9.5, "CH-11", true) }
    },
    {
      id: "kalighat", name: "Community toilet, Kalighat tram depot side", type: "Public toilet",
      locality: "Kalighat", cluster: "Kalighat–Tollygunge", x: 34, y: 72,
      managedBy: "Municipal operator", hours: "5 am – 10 pm", attendant: "No", fee: "Free",
      records: { water: rec(1.2, "CH-09", true), lock: rec(1.2, "CH-09", true), light: rec(1.2, "CH-09", true), clean: rec(1.2, "CH-09", true), bin: rec(1.2, "CH-09", true) }
    }
  ];

  /* Fault tickets. Open tickets (repairedAt null) are what the public listing shows. */
  var FAULTS = [
    { id: "SV-2411", facilityId: "parkstreet", feature: "water", raisedAt: ago(2.5), ackAt: ago(2.2), repairedAt: null, source: "check", note: "Tap dry at both basins" },
    { id: "SV-2413", facilityId: "gariahat", feature: "lock", raisedAt: ago(0.45), ackAt: ago(0.4), repairedAt: null, source: "check", note: "Bolt does not engage on cubicle 3" },
    { id: "SV-2408", facilityId: "behala", feature: "water", raisedAt: ago(33), ackAt: ago(32.4), repairedAt: null, source: "check", note: "No supply to the block" },
    { id: "SV-2409", facilityId: "behala", feature: "light", raisedAt: ago(33), ackAt: ago(32.4), repairedAt: null, source: "check", note: "Fitting missing" },
    { id: "SV-2415", facilityId: "school", feature: "bin", raisedAt: ago(9), ackAt: ago(8.6), repairedAt: null, source: "check", note: "Bin removed, none replaced" },
    { id: "SV-2390", facilityId: "behala", feature: "water", raisedAt: ago(18), ackAt: ago(17.6), repairedAt: ago(15), source: "report", note: "Repeat water failure, third this month" },
    { id: "SV-2377", facilityId: "kalighat", feature: "water", raisedAt: ago(11), ackAt: ago(10.7), repairedAt: ago(9.2), source: "report", note: "Valve closed by cleaning staff" },
    { id: "SV-2361", facilityId: "collegest", feature: "light", raisedAt: ago(12), ackAt: ago(11.5), repairedAt: ago(9.4), source: "report", note: "Bulb replaced" },
    { id: "SV-2352", facilityId: "parkstreet", feature: "water", raisedAt: ago(14), ackAt: ago(13.5), repairedAt: ago(11.1), source: "report", note: "Supply restored after plumber visit" },
    { id: "SV-2340", facilityId: "jadavpur", feature: "hours", raisedAt: ago(16), ackAt: ago(15.2), repairedAt: ago(12), source: "report", note: "Gate time reset to the posted hours" },
    { id: "SV-2331", facilityId: "gariahat", feature: "clean", raisedAt: ago(19), ackAt: ago(18.4), repairedAt: ago(16.5), source: "check", note: "Cleaning schedule restored" },
    { id: "SV-2320", facilityId: "sealdah", feature: "water", raisedAt: ago(21), ackAt: ago(20.3), repairedAt: ago(17.8), source: "check", note: "Washer replaced" },
    { id: "SV-2308", facilityId: "behala", feature: "clean", raisedAt: ago(23), ackAt: ago(22.1), repairedAt: ago(20.4), source: "report", note: "Cleaning crew reassigned" },
    { id: "SV-2299", facilityId: "shyambazar", feature: "light", raisedAt: ago(25), ackAt: ago(24.2), repairedAt: ago(22.6), source: "check", note: "Tube light replaced" },
    { id: "SV-2287", facilityId: "camac", feature: "clean", raisedAt: ago(28), ackAt: ago(27.3), repairedAt: ago(25.9), source: "report", note: "Housekeeping frequency doubled" },
    { id: "SV-2275", facilityId: "school", feature: "water", raisedAt: ago(30), ackAt: ago(29.1), repairedAt: ago(27.4), source: "check", note: "Overhead tank cleaned" }
  ];

  /* User reports. minutesToAlert is the time from the report to the operator alert. */
  var REPORTS = [
    { id: "R-2071", facilityId: "kalighat", feature: "water", at: ago(0.12), lang: "English", text: "No water since this morning, the tap is dry.", minutesToAlert: 22, contradicts: true, status: "alerted" },
    { id: "R-2069", facilityId: "gariahat", feature: "lock", at: ago(0.5), lang: "Bengali", text: "The latch on the second door does not hold.", minutesToAlert: 18, contradicts: true, status: "alerted" },
    { id: "R-2066", facilityId: "parkstreet", feature: "water", at: ago(2.6), lang: "English", text: "Still no water at the basin, third day.", minutesToAlert: 31, contradicts: true, status: "alerted" },
    { id: "R-2061", facilityId: "sealdah", feature: "clean", at: ago(5), lang: "Hindi", text: "The floor was wet and the bucket was empty.", minutesToAlert: 39, contradicts: true, status: "resolved" },
    { id: "R-2057", facilityId: "jadavpur", feature: "hours", at: ago(6), lang: "English", text: "Gate was locked at 9 pm although the sign says 11.", minutesToAlert: 52, contradicts: true, status: "resolved" },
    { id: "R-2054", facilityId: "behala", feature: "light", at: ago(7), lang: "Bengali", text: "Dark after sunset, the bulb is gone.", minutesToAlert: 27, contradicts: true, status: "alerted" },
    { id: "R-2049", facilityId: "camac", feature: "water", at: ago(7.5), lang: "English", text: "No water in the washbasin on the third floor.", minutesToAlert: 35, contradicts: false, status: "resolved" },
    { id: "R-2044", facilityId: "school", feature: "bin", at: ago(9.2), lang: "English", text: "No bin in the cubicle, and the floor was wet.", minutesToAlert: 44, contradicts: true, status: "alerted" },
    { id: "R-2038", facilityId: "collegest", feature: "light", at: ago(12), lang: "Hindi", text: "No light, I had to use my phone torch.", minutesToAlert: 21, contradicts: true, status: "resolved" },
    { id: "R-2031", facilityId: "shyambazar", feature: "clean", at: ago(13), lang: "English", text: "Very dirty, no one cleaning since morning.", minutesToAlert: 47, contradicts: false, status: "resolved" },
    { id: "R-2024", facilityId: "kalighat", feature: "lock", at: ago(14.5), lang: "Bengali", text: "The door does not lock, anyone can push it open.", minutesToAlert: 24, contradicts: false, status: "resolved" },
    { id: "R-2019", facilityId: "parkstreet", feature: "clean", at: ago(15.2), lang: "English", text: "Floor was dirty but there was water.", minutesToAlert: 41, contradicts: false, status: "resolved" },
    { id: "R-2011", facilityId: "jadavpur", feature: "water", at: ago(16.4), lang: "English", text: "Tap works, but the basin fills slowly.", minutesToAlert: 58, contradicts: false, status: "resolved" },
    { id: "R-2003", facilityId: "sealdah", feature: "water", at: ago(17.8), lang: "Hindi", text: "Water was running fine today.", minutesToAlert: 55, contradicts: false, status: "resolved" },
    { id: "R-1996", facilityId: "school", feature: "water", at: ago(18.6), lang: "English", text: "Water ok, but the door of the second cubicle sticks.", minutesToAlert: 49, contradicts: false, status: "resolved" },
    { id: "R-1988", facilityId: "behala", feature: "clean", at: ago(19.4), lang: "Bengali", text: "Cleaning has not happened for days.", minutesToAlert: 33, contradicts: false, status: "resolved" },
    { id: "R-1979", facilityId: "camac", feature: "light", at: ago(20.2), lang: "English", text: "Light in the second cubicle flickers.", minutesToAlert: 36, contradicts: false, status: "resolved" },
    { id: "R-1971", facilityId: "gariahat", feature: "bin", at: ago(21), lang: "English", text: "Bin is overflowing, lid is missing.", minutesToAlert: 42, contradicts: false, status: "resolved" },
    { id: "R-1963", facilityId: "shyambazar", feature: "water", at: ago(22), lang: "Hindi", text: "Tap was working when I went at noon.", minutesToAlert: 57, contradicts: false, status: "resolved" },
    { id: "R-1955", facilityId: "collegest", feature: "clean", at: ago(23.5), lang: "English", text: "Floor was wet near the entrance.", minutesToAlert: 45, contradicts: false, status: "resolved" },
    { id: "R-1947", facilityId: "kalighat", feature: "light", at: ago(24.6), lang: "Bengali", text: "Light works, but it is dim in the corner.", minutesToAlert: 51, contradicts: false, status: "resolved" },
    { id: "R-1938", facilityId: "jadavpur", feature: "clean", at: ago(25.8), lang: "English", text: "Floor was clean when I used it.", minutesToAlert: 56, contradicts: false, status: "resolved" },
    { id: "R-1929", facilityId: "parkstreet", feature: "lock", at: ago(26.7), lang: "English", text: "Lock worked, but the door drags on the floor.", minutesToAlert: 44, contradicts: false, status: "resolved" },
    { id: "R-1920", facilityId: "behala", feature: "water", at: ago(27.6), lang: "Bengali", text: "No water again, third time this month.", minutesToAlert: 19, contradicts: true, status: "alerted" },
    { id: "R-1911", facilityId: "sealdah", feature: "hours", at: ago(28.4), lang: "English", text: "Open when the sign says it should be.", minutesToAlert: 59, contradicts: false, status: "resolved" },
    { id: "R-1902", facilityId: "school", feature: "lock", at: ago(29.2), lang: "English", text: "Lock on the first cubicle is stiff but works.", minutesToAlert: 48, contradicts: false, status: "resolved" },
    { id: "R-1894", facilityId: "camac", feature: "bin", at: ago(30.5), lang: "English", text: "Bin was full by the afternoon.", minutesToAlert: 40, contradicts: false, status: "resolved" },
    { id: "R-1886", facilityId: "gariahat", feature: "water", at: ago(31.4), lang: "Bengali", text: "Water was fine, queue was long.", minutesToAlert: 53, contradicts: false, status: "resolved" },
    { id: "R-1878", facilityId: "shyambazar", feature: "lock", at: ago(32.5), lang: "Hindi", text: "Lock was working properly.", minutesToAlert: 54, contradicts: false, status: "resolved" },
    { id: "R-1870", facilityId: "kalighat", feature: "clean", at: ago(33.6), lang: "English", text: "Reasonably clean for a public toilet.", minutesToAlert: 50, contradicts: false, status: "resolved" }
  ];

  /* Submissions waiting on a human reviewer. */
  var QUEUE = [
    {
      id: "SV-2418", kind: "check", facilityId: "shyambazar", at: ago(0.55), by: "CH-11",
      verdict: "All five checks pass", confidence: 94, mismatch: false, priority: "routine",
      observations: { water: true, lock: true, light: true, clean: true, bin: true },
      reading: { water: true, lock: true, light: true, clean: true, bin: true }
    },
    {
      id: "SV-2417", kind: "report", facilityId: "kalighat", at: ago(0.12), by: "Anonymous report",
      feature: "water", verdict: "Water fault, high urgency", confidence: 91, mismatch: true, priority: "contradiction",
      observations: { water: false }, reading: { water: false }
    }
  ];

  /* Reviewer decisions already taken. Used for the override rate: a reviewer who
     approves everything is not reviewing, so this number has to be visible. */
  var REVIEWS = [];
  (function () {
    var kinds = ["check", "check", "check", "report"];
    var outcomes = ["approved", "approved", "approved", "approved", "approved", "approved",
      "approved", "sent-back", "no-fault"];
    for (var i = 0; i < 48; i++) {
      REVIEWS.push({
        at: ago(1 + i * 0.55),
        kind: kinds[i % kinds.length],
        decision: outcomes[(i * 7 + 3) % outcomes.length]
      });
    }
  })();

  window.SV = {
    NOW: NOW,
    FEATURES: FEATURES,
    TYPE_FEATURES: TYPE_FEATURES,
    FACILITIES: FACILITIES,
    FAULTS: FAULTS,
    REPORTS: REPORTS,
    QUEUE: QUEUE,
    REVIEWS: REVIEWS,
    ago: ago,
    DAY: D
  };
})();
