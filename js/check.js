/* Run a check: capture, observe, screen, and hand the submission to a reviewer. */
(function () {
  "use strict";
  var SV = window.SV, F = SV.freshness, A = window.SVApp;
  var CHECKER = "CH-12";

  var SCAN = [
    "Screening each photo for faces and number plates",
    "Reading the tap and the water flow",
    "Reading the lock and the door line",
    "Reading light level and fixture state",
    "Reading floor, seat and bin",
    "Comparing the photo reading with the checker's notes"
  ];

  function blank(id) {
    return { facilityId: id || null, captured: {}, observations: {}, phase: "form", result: null, error: "" };
  }

  function st() {
    if (!A.state.check) A.state.check = blank(SV.FACILITIES[0].id);
    return A.state.check;
  }

  function evalFor(id) {
    return F.evaluate(SV.FACILITIES.filter(function (f) { return f.id === id; })[0], A.now());
  }

  function keysFor(id) {
    var f = SV.FACILITIES.filter(function (x) { return x.id === id; })[0];
    return SV.TYPE_FEATURES[f.type];
  }

  function enter(id) {
    var s = st();
    if (id && id !== s.facilityId) {
      A.state.check = blank(id);
      s = A.state.check;
    }
    if (!s.facilityId) { A.state.check = blank(SV.FACILITIES[0].id); s = A.state.check; }
    s.phase = "form";
    s.result = null;
    render();
  }

  function onSitePass(id, key) {
    var f = SV.FACILITIES.filter(function (x) { return x.id === id; })[0];
    return !!(f.records[key] && f.records[key].pass);
  }

  function render() {
    var s = st();
    var e = evalFor(s.facilityId);
    var f = e.facility;
    var keys = keysFor(s.facilityId);

    var options = SV.FACILITIES.map(function (x) {
      var ev = F.evaluate(x, A.now());
      return '<option value="' + x.id + '"' + (x.id === s.facilityId ? " selected" : "") + ">" +
        A.esc(x.name) + " · " + A.STATE_LABEL[ev.state].toLowerCase() + "</option>";
    }).join("");

    var shots = keys.map(function (k) {
      var cap = s.captured[k];
      var pass = onSitePass(s.facilityId, k);
      return '<button type="button" class="shot" data-shot="' + k + '" data-captured="' + !!cap + '">' +
        '<span class="frame">' + (cap
          ? A.scene(k, cap.pass) + '<span class="tick">✓</span><span class="stamp">' +
            A.fmtDate(cap.at) + " · " + CHECKER + " · " + A.esc(f.locality) + "</span>"
          : '<span class="empty-msg">' + A.icon("camera", 18) + "<br>Tap to capture</span>") + "</span>" +
        '<span class="cap">' + A.icon(k, 13) + A.esc(SV.FEATURES[k].short) + "</span></button>";
    }).join("");

    var toggles = keys.map(function (k) {
      var on = s.observations[k] !== false;
      return '<div class="toggle-row"><span class="t-ic">' + A.icon(k, 17) + "</span>" +
        '<span class="t-txt"><b>' + A.esc(SV.FEATURES[k].label) + "</b><small>" + A.esc(SV.FEATURES[k].test) + "</small></span>" +
        '<span class="switch-label" id="swl-' + k + '" style="color:' + (on ? "var(--green)" : "var(--coral-ink)") + '">' +
        (on ? "Pass" : "Fail") + "</span>" +
        '<button type="button" class="switch" role="switch" aria-checked="' + on + '" aria-label="' +
        A.esc(SV.FEATURES[k].label) + '" data-toggle="' + k + '"></button></div>';
    }).join("");

    document.getElementById("panel-check").innerHTML =
      '<div class="panel"><h2>Run a check</h2>' +
      '<p class="sub">This is the flow a trained checker or a facility attendant uses. Photographs are dated and stamped ' +
      "in the app, an image model reads each one against the feature it should show, and a human reviewer approves the " +
      "record before any of it reaches the public listing.</p>" +

      '<div class="step"><span class="step-num">1</span><div class="step-body">' +
      '<h3><label for="checkFac">Choose the facility</label></h3>' +
      '<p class="hint">The record you are about to replace, and what is on it now.</p>' +
      '<select id="checkFac">' + options + "</select>" +
      '<p class="hint" id="checkLast">' + describeLast(e) + "</p></div></div>" +

      '<div class="step"><span class="step-num">2</span><div class="step-body">' +
      "<h3>Capture the photos</h3>" +
      '<p class="hint">One frame per feature. The demo camera returns a sample frame for what is on site today; a real ' +
      "capture carries the same date, time and facility stamp. There is no image model behind these frames: the screening " +
      "is a scripted walk through the review step, and the Evidence tab says so too.</p>" +
      '<div class="shots">' + shots + "</div>" +
      '<div class="run-row" style="margin-top:12px"><button class="btn btn-quiet" type="button" id="capAll" ' +
      'style="flex:0 0 auto;min-width:0;padding:11px 16px;font-size:14px">Capture the rest</button></div>' +
      "</div></div>" +

      '<div class="step"><span class="step-num">3</span><div class="step-body">' +
      "<h3>Record what you see</h3>" +
      '<p class="hint">Your note is compared with the photo reading. Where the two disagree, the submission goes to the ' +
      "reviewer flagged, because a disagreement is exactly the case that needs a person.</p>" +
      '<div class="toggle-list">' + toggles + "</div></div></div>" +

      '<div class="privacy">' + A.icon("shield", 20) +
      "<span><b>Privacy by design.</b> Empty facilities only: a frame with a person in it is rejected before anything " +
      "else happens. No account is attached to a check, photos are held against the facility rather than the checker, " +
      "and every record change is logged with who approved it.</span></div>" +

      '<p class="form-error" id="checkError" ' + (s.error ? "" : "hidden") + ">" + A.esc(s.error) + "</p>" +
      '<div class="run-row"><button class="btn btn-teal" type="button" id="submitCheck"' +
      (s.phase === "result" ? ' disabled aria-disabled="true"' : "") + ">" +
      (s.phase === "result" ? "Sent for review" : "Send for review") + "</button></div>" +
      '<div id="analysisBox" aria-live="polite"></div>' +
      "</div>";

    wire();
    if (s.phase === "result" && s.result) paintResult(s.result);
  }

  function describeLast(e) {
    var stale = e.features.filter(function (x) { return x.band !== "verified"; }).length;
    var parts = ["Last check " + A.fmtAgo(e.lastDays) + " by " + e.features[0].by + "."];
    if (stale) parts.push(stale + " of " + e.features.length + " features are outside the weekly cycle.");
    if (e.faults.length) parts.push(e.faults.length + " fault open on the listing.");
    return parts.join(" ");
  }

  function wire() {
    var s = st();
    document.getElementById("checkFac").addEventListener("change", function (ev) {
      A.state.check = blank(ev.target.value);
      render();
    });

    document.querySelectorAll("[data-shot]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.shot;
        s.captured[k] = { at: new Date(A.now()).toISOString(), pass: onSitePass(s.facilityId, k) };
        render();
        A.announce(SV.FEATURES[k].label + " photo captured.");
      });
    });

    document.getElementById("capAll").addEventListener("click", function () {
      keysFor(s.facilityId).forEach(function (k) {
        if (!s.captured[k]) s.captured[k] = { at: new Date(A.now()).toISOString(), pass: onSitePass(s.facilityId, k) };
      });
      render();
      A.announce("Photos captured for every feature.");
    });

    document.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.toggle;
        s.observations[k] = s.observations[k] === false ? true : false;
        var on = s.observations[k];
        b.setAttribute("aria-checked", on ? "true" : "false");
        var lab = document.getElementById("swl-" + k);
        lab.textContent = on ? "Pass" : "Fail";
        lab.style.color = on ? "var(--green)" : "var(--coral-ink)";
      });
    });

    document.getElementById("submitCheck").addEventListener("click", submit);
  }

  function submit() {
    var s = st();
    var keys = keysFor(s.facilityId);
    var missing = keys.filter(function (k) { return !s.captured[k]; });
    if (missing.length) {
      s.error = "Capture a photo for " + missing.map(function (k) { return SV.FEATURES[k].short.toLowerCase(); }).join(", ") +
        " before sending. A record without a photo is not a record.";
      render();
      document.getElementById("checkError").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    s.error = "";
    s.phase = "scanning";
    render();
    var btn = document.getElementById("submitCheck");
    btn.disabled = true;
    btn.textContent = "Screening";

    var box = document.getElementById("analysisBox");
    box.innerHTML = '<div class="analysis"><h3>' + A.icon("spark", 17) + "AI screening</h3><ul class=\"scan-steps\">" +
      SCAN.map(function (t, i) { return '<li data-step="' + i + '"><span class="s-ic"></span>' + t + "</li>"; }).join("") +
      "</ul></div>";
    box.scrollIntoView({ behavior: "smooth", block: "center" });

    var i = 0;
    (function tick() {
      if (i > 0) {
        var prev = box.querySelector('[data-step="' + (i - 1) + '"]');
        if (prev) { prev.classList.remove("doing"); prev.classList.add("done"); prev.querySelector(".s-ic").textContent = "✓"; }
      }
      if (i >= SCAN.length) { finish(); return; }
      box.querySelector('[data-step="' + i + '"]').classList.add("doing");
      i += 1;
      setTimeout(tick, 520);
    })();
  }

  function finish() {
    var s = st();
    var e = evalFor(s.facilityId);
    var f = e.facility;
    var keys = keysFor(s.facilityId);

    var rows = keys.map(function (k) {
      var reading = s.captured[k].pass;
      var observed = s.observations[k] !== false;
      var conf = 86 + ((f.id.length * 7 + k.charCodeAt(0) + k.length * 3) % 11);
      return { key: k, reading: reading, observed: observed, match: reading === observed, conf: conf };
    });

    var mismatches = rows.filter(function (r) { return !r.match; });
    var faults = rows.filter(function (r) { return !r.reading; });
    var allPass = faults.length === 0;
    var avg = Math.round(rows.reduce(function (a, r) { return a + r.conf; }, 0) / rows.length);
    var id = "SV-" + (2419 + SV.QUEUE.length);
    var at = new Date(A.now()).toISOString();

    var verdict = mismatches.length
      ? "Flagged: photo and note disagree"
      : allPass ? "All " + rows.length + " checks pass" : "Fault found: " + faults.map(function (r) { return SV.FEATURES[r.key].short.toLowerCase(); }).join(", ");

    SV.QUEUE.unshift({
      id: id, kind: "check", facilityId: s.facilityId, at: at, by: CHECKER,
      verdict: verdict, confidence: avg, mismatch: mismatches.length > 0,
      priority: mismatches.length ? "mismatch" : "routine",
      observations: rows.reduce(function (o, r) { o[r.key] = r.observed; return o; }, {}),
      reading: rows.reduce(function (o, r) { o[r.key] = r.reading; return o; }, {})
    });

    s.result = {
      id: id, rows: rows, mismatches: mismatches, faults: faults, allPass: allPass, avg: avg,
      before: e.score, after: allPass ? 100 : Math.max(0, 100 - 12 * faults.length)
    };
    s.phase = "result";
    render();
    A.find.render();
    A.ward.render();
    A.announce("Check sent for review as " + id + ". " + verdict + ". The public listing is unchanged until a reviewer approves it.");
  }

  function paintResult(res) {
    var s = st();
    var e = evalFor(s.facilityId);
    var f = e.facility;
    var notes = {
      water: ["Tap detected with water running", "Tap detected, no water running"],
      lock: ["Bolt engaged, door closes flush", "Bolt not engaging, gap at the door line"],
      light: ["Fixture on, interior brightness adequate", "Interior below the safe brightness threshold"],
      clean: ["Floor and seat visibly clean", "Soiling on the floor or the seat"],
      bin: ["Covered bin present", "No bin in the cubicle"],
      hours: ["Open through the posted hours", "Closed during the posted hours"]
    };

    var rows = res.rows.map(function (r) {
      var cls = !r.match ? "mismatch" : r.reading ? "pass" : "fail";
      var note = notes[r.key][r.reading ? 0 : 1];
      if (!r.match) note = "Photo reads " + (r.reading ? "pass" : "fail") + ", your note says " +
        (r.observed ? "pass" : "fail") + ". Sent to the reviewer flagged.";
      return '<div class="result-row ' + cls + '"><span class="r-ic">' + A.icon(r.key, 16) + "</span>" +
        '<span class="r-txt"><b>' + A.esc(SV.FEATURES[r.key].label) + " · " +
        (r.match ? (r.reading ? "Pass" : "Fail") : "Disagrees") + "</b>" +
        '<span class="r-note">' + A.esc(note) + "</span></span>" +
        '<span class="conf"><span class="conf-bar"><i style="width:' + r.conf + '%"></i></span>' +
        '<span>' + r.conf + "%</span></span></div>";
    }).join("");

    var head = res.mismatches.length
      ? "The photo and your note disagree."
      : res.allPass ? "Likely safe. Ready for the reviewer." : "A fault is on the photo.";

    var body = res.mismatches.length
      ? "On " + res.mismatches.map(function (r) { return SV.FEATURES[r.key].short.toLowerCase(); }).join(", ") +
        " the image model reads the frame differently from your note. That is a disagreement, not an error to smooth over, " +
        "so the reviewer sees both readings side by side."
      : res.allPass
        ? "Every feature reads pass on the photo and matches your note. The reviewer still signs it off before it publishes."
        : "The failing features match your note, so the reviewer can confirm the downgrade and raise the repair ticket in one step.";

    document.getElementById("analysisBox").innerHTML =
      '<div class="analysis"><div class="result-head"><div class="verdict">' +
      "<h3>" + A.esc(head) + "</h3><p>" + A.esc(f.name) + ". " + A.esc(body) +
      " These frames are samples and there is no image model behind them, so read the confidences as the review step " +
      "working, not as a model result.</p></div>" +
      '<div class="fresh-jump"><small>Public score now</small><div class="nums">' + res.before + "</div>" +
      '<small style="text-transform:none;letter-spacing:0;font-size:11px;margin-top:4px">' + res.after +
      " on approval</small></div></div>" +
      '<div class="result-rows">' + rows + "</div>" +
      '<div class="queue-state">' + A.icon("clock", 18) + "<span><b>Submission " + A.esc(res.id) + " is in the review queue, " +
      "position 1 of " + SV.QUEUE.length + ".</b> The listing above does not change until a reviewer approves it, and the " +
      "reviewer can send it back for a recheck. That is the step that keeps a model error from becoming a public fact.</span></div>" +
      '<div class="result-actions"><button class="btn btn-teal" type="button" id="toQueue">Open the review queue</button>' +
      '<button class="btn btn-quiet" type="button" id="another">Check another facility</button></div></div>';

    document.getElementById("toQueue").addEventListener("click", function () {
      location.hash = "#/ward";
      setTimeout(function () {
        var q = document.getElementById("queuePanel");
        if (q) q.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    });
    document.getElementById("another").addEventListener("click", function () {
      A.state.check = blank(SV.FACILITIES[0].id);
      render();
    });
  }

  function init() { render(); }

  window.SVApp.check = { init: init, enter: enter, render: render };
})();
