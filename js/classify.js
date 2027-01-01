/* Report classifier: a transparent keyword and pattern baseline.
   No model, no training. Every rule is visible in this file so the audit on the
   Evidence tab can be reproduced by anyone reading it. */
window.SV = window.SV || {};
window.SV.classify = (function () {
  "use strict";

  /* Phrase weights: 4 = says the thing plainly, 2 = names the thing, 1 = hints at it. */
  var LEX = {
    water: [
      ["no water", 4], ["water cut", 4], ["water nahi", 4], ["paani nahi", 4], ["pani nahi", 4],
      ["paani band", 4], ["jal nei", 4], ["water not", 4], ["tap is dry", 4], ["dry tap", 4],
      ["tap dry", 4], ["tap is leaking", 4], ["no supply", 4], ["no water at all", 4],
      ["পানি নেই", 4], ["জল নেই", 4], ["पानी नहीं", 4], ["पानी बंद", 4], ["নল নেই", 4],
      ["water", 2], ["tap", 2], ["paani", 2], ["pani", 2], ["jal", 2], ["basin", 2], ["flush", 2],
      ["bucket", 2], ["পানি", 2], ["জল", 2], ["पानी", 2], ["नल", 2], ["ধারা", 2]
    ],
    lock: [
      ["does not lock", 4], ["does not close", 4], ["will not close", 4], ["no latch", 4],
      ["latch is broken", 4], ["latch broken", 4], ["bolt does not", 4], ["lock is broken", 4],
      ["kundi kharab", 4], ["door does not lock", 4], ["তালা নেই", 4], ["ভাঙা", 4],
      ["चिटकनी", 4], ["ताला नहीं", 4], ["दरवाज़ा बंद नहीं", 4],
      ["lock", 2], ["latch", 2], ["bolt", 2], ["kundi", 2], ["তালা", 2], ["चिटकनी", 2], ["door", 1]
    ],
    light: [
      ["no light", 4], ["light is off", 4], ["light was off", 4], ["light not working", 4],
      ["bulb is missing", 4], ["bulb missing", 4], ["batti jolche na", 4], ["had to use phone torch", 4],
      ["completely dark", 4], ["light nahi", 4], ["লাইট নেই", 4], ["আলো নেই", 4],
      ["लाइट नहीं", 4], ["बत्ती नहीं", 4], ["अंधेरा", 4],
      ["light", 2], ["bulb", 2], ["dark", 2], ["torch", 2], ["batti", 2], ["bijli", 2],
      ["লাইট", 2], ["আলো", 2], ["लाइट", 2], ["बत्ती", 2]
    ],
    clean: [
      ["very dirty", 4], ["not cleaned", 4], ["no cleaning", 4], ["floor is filthy", 4],
      ["smells terrible", 4], ["smells of urine", 4], ["gandagi hai", 4], ["safai nahi", 4],
      ["খুব নোংরা", 4], ["ময়লা জমে", 4], ["साफ नहीं", 4], ["बहुत गंदा", 4],
      ["dirty", 3], ["filthy", 4], ["wet", 2], ["soiled", 3], ["smell", 3], ["mud", 3],
      ["clean", 2], ["floor", 2], ["seat", 1], ["নোংরা", 3], ["সাফাই", 2], ["मयला", 3],
      ["गंदा", 3], ["सफाई", 2], ["safai", 2], ["gandagi", 3]
    ],
    bin: [
      ["no bin", 4], ["no dustbin", 4], ["bin is missing", 4], ["bin missing", 4],
      ["dustbin is overflowing", 4], ["no place to throw", 4], ["কুড়ের বাক্স নেই", 4],
      ["ডাস্টবিন নেই", 4], ["कूड़ादान नहीं", 4], ["डस्टबिन नहीं", 4],
      ["bin", 3], ["dustbin", 3], ["kuda", 3], ["বাক্স", 2], ["ডাস্টবিন", 3], ["कूड़ा", 3], ["डस्टबिन", 3]
    ],
    hours: [
      ["gate was locked", 4], ["sign says", 4], ["board says", 4], ["posted hours", 4],
      ["shutter was down", 4], ["closed when", 4], ["समय से पहले बंद", 4], ["बंद थी", 4],
      ["সময়ের আগে বন্ধ", 4],
      ["closed", 3], ["shut", 2], ["hours", 2], ["open", 1], ["gate", 2], ["sign", 2],
      ["समय", 2], ["बंद", 3], ["সময়", 2], ["বন্ধ", 3]
    ]
  };

  var NEG = ["no ", "not", "n't", "nahi", "nei", "nai", "bondho", "band", "broken", "dry", "dark",
    "dirty", "filthy", "missing", "gone", "closed", "locked", "shut", "overflow", "full", "wet",
    "smell", "mud", "empty", "leak", "low", "unusable", "worst", "bad", "nothing", "none",
    "kharab", "jolche na", "ভাঙা", "নেই", "নোংরা", "ভর্তি", "नहीं", "बंद", "गंदा", "खराब", "टूट"];
  var POS = ["fine", "works", "working", "ok", "okay", "clean enough", "running", "good", "thik",
    "ঠিক", "ঠিক আছে", "ঠीক", "flows well", "flowing", "present", "back today", "does hold"];
  /* Phrases that state a fault outright. A report using one of these is fault
     evidence even without a separate negative word. */
  var FAULT_PHRASES = ["no water", "water cut", "water nahi", "paani nahi", "pani nahi", "paani band",
    "jal nei", "water not", "tap is dry", "dry tap", "tap dry", "tap is leaking", "no supply",
    "no water at all", "পানি নেই", "জল নেই", "पानी नहीं", "पानी बंद", "নল নেই",
    "does not lock", "does not close", "will not close", "no latch", "latch is broken", "latch broken",
    "bolt does not", "lock is broken", "kundi kharab", "door does not lock", "তালা নেই", "ভাঙা",
    "चिटकनी", "ताला नहीं", "दरवाज़ा बंद नहीं",
    "no light", "light is off", "light was off", "light not working", "bulb is missing", "bulb missing",
    "batti jolche na", "had to use phone torch", "completely dark", "light nahi", "লাইট নেই",
    "আলো নেই", "लाइट नहीं", "बत्ती नहीं", "अंधेरा",
    "very dirty", "not cleaned", "no cleaning", "floor is filthy", "smells terrible", "smells of urine",
    "gandagi hai", "safai nahi", "খুব নোংরা", "ময়লা জমে", "साफ नहीं", "बहुत गंदा",
    "no bin", "no dustbin", "bin is missing", "bin missing", "dustbin is overflowing",
    "no place to throw", "কুড়ের বাক্স নেই", "ডাস্টবিন নেই", "कूड़ादान नहीं", "डस्टबिन नहीं",
    "gate was locked", "shutter was down", "closed when", "समय से पहले बंद", "बंद थी", "সময়ের আগে বন্ধ"];

  var HIGH = ["no water", "dry", "broken", "missing", "dark", "not working", "does not", "will not",
    "since morning", "since yesterday", "days", "night", "safety", "shut", "closed", "overflow",
    "locked", "had to", "jolche na", "তালা নেই", "আলো নেই", "পানি নেই"];

  var ORDER = ["water", "lock", "light", "clean", "bin", "hours"];

  function norm(s) {
    return (" " + String(s || "").toLowerCase().replace(/[.,;:!?"“”()\[\]]/g, " ").replace(/\s+/g, " ") + " ");
  }
  function hits(text, list) {
    var out = [];
    list.forEach(function (pair) {
      if (text.indexOf(" " + pair[0]) > -1 || text.indexOf(pair[0]) > -1) out.push(pair);
    });
    return out;
  }
  function anyOf(text, list) { return list.some(function (w) { return hasWord(text, w); }); }
  /* Short tokens need a word boundary, or "ok" would match "smoke". */
  function hasWord(text, w) {
    if (/^[a-z']+$/.test(w)) return new RegExp("(^|[^a-z])" + w + "([^a-z]|$)").test(text);
    return text.indexOf(w) > -1;
  }

  function classify(raw) {
    var text = norm(raw).replace(/no complaints/g, " ");
    var scores = {}, matched = {};
    ORDER.forEach(function (k) {
      var h = hits(text, LEX[k]);
      var sum = h.reduce(function (a, p) { return a + p[1]; }, 0);
      scores[k] = sum;
      matched[k] = h.map(function (p) { return p[0]; });
    });

    var best = null, bestScore = 0;
    ORDER.forEach(function (k) {
      if (scores[k] > bestScore) { best = k; bestScore = scores[k]; }
    });
    /* Two features named in one report: the one mentioned first is usually the point.
       Applied only when the scores are close, so a passing mention cannot win. */
    var firstAt = {};
    ORDER.forEach(function (k) {
      var idx = -1;
      (matched[k] || []).forEach(function (p) { var i = text.indexOf(p); if (i > -1 && (idx < 0 || i < idx)) idx = i; });
      firstAt[k] = idx;
    });
    ORDER.forEach(function (k) {
      if (k !== best && scores[k] > 0 && bestScore - scores[k] <= 2 &&
          firstAt[k] > -1 && (firstAt[best] < 0 || firstAt[k] < firstAt[best])) {
        best = k; bestScore = scores[k];
      }
    });

    var neg = anyOf(text, NEG);
    var pos = anyOf(text, POS);
    /* A phrase that states the fault outright ("no water", "shutter was down") is
       fault evidence on its own, even without a separate negative word. */
    var statedFault = FAULT_PHRASES.some(function (ph) { return text.indexOf(ph) > -1; });
    var polarity = (neg || statedFault) && !pos ? "fault" : (neg || statedFault) && pos ? "mixed"
      : pos ? "works" : "unknown";

    var safety = best === "water" || best === "lock" || best === "light";
    var strongFault = statedFault;
    var urgency = "none";
    if (polarity === "fault") {
      urgency = safety ? "high" : "medium";
      if (urgency === "medium" && anyOf(text, HIGH)) urgency = "high";
    } else if (polarity === "mixed") {
      urgency = safety && strongFault ? "high" : "medium";
    }

    var ranked = ORDER.map(function (k) { return { key: k, score: scores[k] }; })
      .filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });

    return {
      ranked: ranked,
      multi: ranked.filter(function (x) { return x.score >= 3; }).length > 1,
      feature: bestScore >= 2 ? best : null,
      score: bestScore,
      urgency: urgency,
      polarity: polarity,
      matched: best ? matched[best] : [],
      lowConfidence: bestScore < 4
    };
  }

  return classify;
})();
