/* Find a toilet: filters, listing cards, map pins, the facility record, and the report flow. */
(function () {
  "use strict";
  var SV = window.SV, F = SV.freshness, A = window.SVApp;

  var filters = [
    { key: "all", label: "All" },
    { key: "verified", label: "Verified" },
    { key: "ageing", label: "Ageing" },
    { key: "unverified", label: "Unverified" },
    { key: "fault", label: "Fault open" },
    { key: "water", label: "No water" }
  ];

  var lastFocus = null;
  var sheet = null, reportDlg = null;
  var report = { facilityId: null, feature: null };

  function evals() { return F.evaluateAll(A.now()); }
  function matches(e, key) {
    if (key === "all") return true;
    if (key === "fault") return e.faults.length > 0;
    if (key === "water") return e.faults.some(function (x) { return x.feature === "water"; }) ||
      e.features.some(function (x) { return x.key === "water" && !x.pass; });
    return e.state === key;
  }

  function renderFilters() {
    var list = evals();
    document.getElementById("filters").innerHTML = filters.map(function (f) {
      var n = list.filter(function (e) { return matches(e, f.key); }).length;
      return '<button type="button" class="chip" data-filter="' + f.key + '" aria-pressed="' +
        (A.state.filter === f.key) + '">' + f.label + ' <span class="n">' + n + "</span></button>";
    }).join("");
  }

  function checksHtml(e) {
    return e.features.map(function (f) {
      var cls = f.pass ? "pass" : "fail";
      return '<li class="check ' + cls + '">' + A.icon(f.key, 13) + A.esc(f.short) +
        (f.pass ? " ✓" : " ✕") + "</li>";
    }).join("");
  }

  function faultLine(e) {
    if (!e.faults.length) return "";
    var f = e.faults[0];
    var hours = (A.now() - Date.parse(f.raisedAt)) / 36e5;
    var extra = e.faults.length > 1 ? " · " + (e.faults.length - 1) + " more open" : "";
    return '<p class="fault-line">' + A.icon("alert", 15) +
      "<span>" + A.esc(SV.FEATURES[f.feature].label) + " fault open " + A.fmtHours(hours) +
      (hours > 48 ? " · past the 48 h target" : "") + extra +
      "<small>" + A.esc(f.note) + "</small></span></p>";
  }

  function cardHtml(e, n) {
    var f = e.facility;
    return '<a class="fac-card" href="#/facility/' + f.id + '">' +
      '<span class="fac-top"><span><span class="fac-name">' + A.esc(f.name) + "</span>" +
      '<span class="fac-meta">' + A.esc(f.type) + " · " + A.esc(f.locality) + " · open " + A.esc(f.hours) + "</span></span>" +
      A.pill(e.state) + "</span>" +
      '<ul class="checks">' + checksHtml(e) + "</ul>" +
      '<span class="fresh-row"><span class="fresh-when">Freshness</span>' +
      '<span class="fresh-bar ' + e.band + '"><i style="width:' + e.score + '%"></i></span>' +
      '<span class="fresh-num">' + e.score + "/100</span>" +
      '<span class="fresh-when">checked ' + A.fmtAgo(e.lastDays) + "</span></span>" +
      faultLine(e) +
      "</a>";
  }

  function renderCards() {
    var list = evals().filter(function (e) { return matches(e, A.state.filter); });
    var box = document.getElementById("cards");
    box.innerHTML = list.length
      ? list.map(cardHtml).join("")
      : '<div class="empty">No facility matches this filter right now. Clear it to see all ' +
        SV.FACILITIES.length + ".</div>";
    var all = evals();
    document.getElementById("listNote").textContent = list.length + " of " + all.length +
      " facilities · " + all.filter(function (e) { return e.band === "verified"; }).length +
      " in verified freshness band · " + all.filter(function (e) { return e.faults.length; }).length + " with an open fault";
    document.getElementById("countFacilities").textContent = all.length;
    document.getElementById("mapCount").textContent = list.length + " shown";
  }

  function renderPins() {
    var list = evals().filter(function (e) { return matches(e, A.state.filter); });
    document.getElementById("pins").innerHTML = list.map(function (e) {
      var f = e.facility;
      var n = SV.FACILITIES.indexOf(f) + 1;
      return '<a class="pin ' + e.state + (e.faults.length ? " has-fault" : "") + '" href="#/facility/' + f.id +
        '" style="left:' + f.x + "%;top:" + f.y + '%" aria-label="' + A.esc(f.name) + ", " +
        A.STATE_LABEL[e.state] + ', freshness ' + e.score + ' out of 100">' +
        '<span class="tip">' + A.esc(f.locality) + " · " + e.score + "/100</span>" +
        '<span class="dot"><i>' + n + "</i></span></a>";
    }).join("");
  }

  function render() { renderFilters(); renderCards(); renderPins(); }

  /* ---------- Facility record ---------- */
  function openFacility(id, opts) {
    var e = evals().filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    var f = e.facility;

    var featureRows = e.features.map(function (x) {
      return "<li>" +
        '<span class="f-name">' + A.icon(x.key, 15) + A.esc(x.label) + "</span>" +
        '<span class="f-when">' + A.fmtDate(x.at) + " · " + A.esc(x.by) + "</span>" +
        '<span class="f-state ' + (x.pass ? "pass" : "fail") + '">' + (x.pass ? "Pass" : "Fail") + "</span>" +
        "</li>";
    }).join("");

    var faultBlock = e.faults.length ? '<div class="section-label">Open fault' +
      (e.faults.length > 1 ? "s" : "") + "<span>48 h repair target</span></div>" +
      e.faults.map(function (x) {
        var hours = (A.now() - Date.parse(x.raisedAt)) / 36e5;
        var ack = (Date.parse(x.ackAt) - Date.parse(x.raisedAt)) / 36e5;
        return '<div class="fault-line" style="margin-top:0;margin-bottom:8px">' + A.icon("alert", 15) +
          "<span>" + A.esc(SV.FEATURES[x.feature].label) + " · " + A.esc(x.note) +
          "<small>Ticket " + A.esc(x.id) + " raised " + A.fmtDate(x.raisedAt) + ", acknowledged after " +
          A.fmtHours(ack) + ", open " + A.fmtHours(hours) +
          (hours > 48 ? " · past the 48 h target" : "") + "</small></span></div>";
      }).join("") : "";

    var reports = SV.REPORTS.filter(function (r) { return r.facilityId === f.id; });
    var timeline = reports.slice(0, 4).map(function (r) {
      return '<li><span class="t-dot ' + (r.contradicts ? "warn" : "") + '"></span><span><b>' +
        (r.contradicts ? "Report contradicted the listing" : "Report received") + "</b> · " +
        A.esc(SV.FEATURES[r.feature].label) + ", " + A.esc(r.lang) + " · alert to operator in " +
        r.minutesToAlert + " min<time>" + A.fmtDate(r.at) + "</time></span></li>";
    }).join("");

    var queueItem = SV.QUEUE.filter(function (q) { return q.facilityId === f.id; })[0];
    var reviewNote = queueItem
      ? '<p class="queue-state" style="margin-top:14px">' + A.icon("clock", 18) +
        "<span><b>Waiting on a reviewer.</b> " + A.esc(queueItem.verdict) +
        " submitted " + A.fmtAgo(F.daysSince(queueItem.at, A.now())) +
        ". The public record below is unchanged until a person approves it.</span></p>"
      : "";

    var html =
      '<div class="sheet-in">' +
      '<div class="sheet-head"><div>' + A.pill(e.state) +
      '<h2 id="sheetTitle" style="margin-top:8px">' + A.esc(f.name) + "</h2>" +
      '<p class="sheet-sub">' + A.esc(f.type) + " · " + A.esc(f.locality) + " · " + A.esc(f.cluster) +
      " · managed by " + A.esc(f.managedBy) + "</p></div>" +
      '<button class="close" type="button" id="sheetClose" aria-label="Close">✕</button></div>' +

      '<div class="fresh-row" style="border-top:none;padding-top:14px;margin-top:6px">' +
      '<span class="fresh-when">Freshness</span><span class="fresh-bar ' + e.band + '"><i style="width:' +
      e.score + '%"></i></span><span class="fresh-num">' + e.score + "/100</span>" +
      '<span class="fresh-when">last check ' + A.fmtAgo(e.lastDays) + "</span></div>" +
      '<p class="fresh-explain">The score falls with the age of the oldest check on the record: 100 at a fresh check, ' +
      "85 after a week, 55 after a fortnight, and a listing reads unverified below 45. Reports that contradict " +
      "a current record cut the score further and send the facility to review. No model decides this number.</p>" +

      '<div class="section-label">The record<span>' + e.features.length + " features · dates shown</span></div>" +
      '<ul class="feature-list">' + featureRows + "</ul>" +
      faultBlock + reviewNote +

      '<div class="detail-grid">' +
      '<div class="detail-cell"><small>Open hours</small><b>' + A.esc(f.hours) + "</b></div>" +
      '<div class="detail-cell"><small>Attendant</small><b>' + A.esc(f.attendant) + "</b></div>" +
      '<div class="detail-cell"><small>Fee</small><b>' + A.esc(f.fee) + "</b></div>" +
      '<div class="detail-cell"><small>Reports on file</small><b>' + reports.length + "</b></div>" +
      "</div>" +

      '<div class="section-label">Recent reports<span>' + reports.length + " total</span></div>" +
      '<ul class="timeline">' + (timeline || '<li><span class="t-dot"></span><span>No user reports on this facility.</span></li>') + "</ul>" +

      '<div class="sheet-actions">' +
      '<button class="btn btn-quiet" type="button" id="sheetReport">Report a problem</button>' +
      '<button class="btn btn-teal" type="button" id="sheetCheck">Run a check here</button>' +
      "</div></div>";

    lastFocus = document.activeElement;
    sheet.innerHTML = html;
    sheet.showModal();
    document.getElementById("sheetClose").addEventListener("click", function () { closeSheet(); });
    document.getElementById("sheetReport").addEventListener("click", function () { openReport(f.id); });
    document.getElementById("sheetCheck").addEventListener("click", function () {
      closeSheet();
      location.hash = "#/check/" + f.id;
    });
  }

  function closeSheet(silent) {
    if (sheet && sheet.open) sheet.close();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (err) {} }
    if (!silent) {
      var r = (location.hash || "").replace(/^#\/?/, "").split("/");
      if (r[0] === "facility") location.hash = "#/" + (A.state.tab || "find");
    }
  }

  /* ---------- Report flow ---------- */
  function openReport(facilityId) {
    var e = evals().filter(function (x) { return x.id === facilityId; })[0];
    if (!e) return;
    report.facilityId = facilityId;
    report.feature = e.faults.length ? e.faults[0].feature : "water";
    closeSheet(true);

    reportDlg.innerHTML =
      '<div class="sheet-in">' +
      '<div class="sheet-head"><div><h2 id="reportTitle">Report a problem</h2>' +
      '<p class="sheet-sub">' + A.esc(e.facility.name) + "</p></div>" +
      '<button class="close" type="button" id="repClose" aria-label="Close">✕</button></div>' +
      '<p class="hint" style="margin-top:12px">No account or name needed. Reports go to the operator with the date and ' +
      "the time it was sent, and a report that contradicts a current record starts a recheck.</p>" +

      '<div class="form-row"><span class="form-label" id="repFeatureLabel">What is wrong?</span>' +
      '<div class="pick" role="group" aria-labelledby="repFeatureLabel" id="repPick">' +
      e.features.map(function (x) {
        return '<button type="button" data-pick="' + x.key + '" aria-pressed="' + (report.feature === x.key) + '">' +
          A.esc(x.label) + "</button>";
      }).join("") + "</div></div>" +

      '<div class="form-row"><label for="repText">What did you see?</label>' +
      '<textarea id="repText" placeholder="For example: no water since morning, the tap is dry."></textarea>' +
      '<p class="hint mono" id="repLive" aria-live="polite" style="min-height:1.2em"></p></div>' +

      '<div class="form-row"><label for="repLang">Report language</label>' +
      '<select id="repLang"><option>English</option><option>Hindi</option><option>Bengali</option></select>' +
      '<p class="hint">Speech and language models classify the text into a feature and an urgency, so a short note ' +
      "in any of these becomes a timed fault alert.</p></div>" +

      '<p class="form-error" id="repError" hidden>Pick what is wrong and add a line about what you saw.</p>' +
      '<div class="run-row"><button class="btn btn-teal" type="button" id="repSend">Send report</button></div>' +
      '<div id="repResult" aria-live="polite"></div>' +
      "</div>";

    reportDlg.showModal();
    document.getElementById("repClose").addEventListener("click", function () { reportDlg.close(); });
    document.getElementById("repPick").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-pick]");
      if (!b) return;
      report.feature = b.dataset.pick;
      Array.prototype.forEach.call(document.querySelectorAll("#repPick [data-pick]"), function (x) {
        x.setAttribute("aria-pressed", x.dataset.pick === report.feature ? "true" : "false");
      });
    });
    document.getElementById("repSend").addEventListener("click", sendReport);
    var live = document.getElementById("repLive");
    var ta = document.getElementById("repText");
    function preview() {
      var t = ta.value.trim();
      if (!t) { live.textContent = ""; return; }
      var c = SV.classify(t);
      live.textContent = c.feature
        ? "Classifier reads: " + SV.FEATURES[c.feature].label + " · " + c.urgency + " urgency" +
          (c.ranked && c.ranked.filter(function (x) { return x.key !== c.feature && x.score >= 3; }).length
            ? " · also mentions " + c.ranked.filter(function (x) { return x.key !== c.feature && x.score >= 3; })
                .map(function (x) { return SV.FEATURES[x.key].short.toLowerCase(); }).join(", ") : "")
        : "Classifier cannot place this: it will go to a person.";
    }
    ta.addEventListener("input", preview);
  }

  function sendReport() {
    var text = document.getElementById("repText").value.trim();
    var lang = document.getElementById("repLang").value;
    var err = document.getElementById("repError");
    if (!text) { err.hidden = false; document.getElementById("repText").focus(); return; }
    err.hidden = true;

    var e = evals().filter(function (x) { return x.id === report.facilityId; })[0];
    /* The classifier reads the words. The chip the reporter picked is a hint, not the answer. */
    var c = SV.classify(text);
    var feature = c.feature || report.feature;
    var disagreed = !!c.feature && c.feature !== report.feature;
    var featureRec = e.features.filter(function (x) { return x.key === feature; })[0];
    var contradicts = !!(featureRec && featureRec.pass);
    var urgency = c.urgency === "high" ? "High" : c.urgency === "medium" ? "Medium" : "Low";
    var mins = 14 + Math.floor(Math.random() * 22);
    var others = c.ranked ? c.ranked.filter(function (x) { return x.key !== feature && x.score >= 3; }) : [];

    var r = {
      id: "R-" + (2072 + SV.REPORTS.length),
      facilityId: report.facilityId,
      feature: report.feature,
      at: new Date(A.now()).toISOString(),
      lang: lang,
      text: text,
      minutesToAlert: mins,
      contradicts: contradicts,
      status: "alerted"
    };
    SV.REPORTS.unshift(r);

    if (contradicts) {
      SV.QUEUE.unshift({
        id: "SV-" + (2419 + SV.QUEUE.length), kind: "report", facilityId: report.facilityId,
        at: r.at, by: "Anonymous report", feature: report.feature, verdict: SV.FEATURES[report.feature].label + " fault, " + urgency.toLowerCase() + " urgency",
        confidence: 88 + Math.floor(Math.random() * 9), mismatch: true, priority: "contradiction",
        observations: {}, reading: {}
      });
    }

    document.getElementById("repResult").innerHTML =
      '<div class="classify"><h4>' + A.icon("spark", 16) + "Classified and routed</h4><dl>" +
      "<dt>Reads as</dt><dd>" + A.esc(SV.FEATURES[feature].label) +
      (c.feature ? "" : " (no feature named, so a person reads it first)") + "</dd>" +
      "<dt>Urgency</dt><dd>" + urgency + (c.urgency === "none" ? " · no fault stated" : "") + "</dd>" +
      (others.length ? "<dt>Also mentions</dt><dd>" + others.map(function (x) { return A.esc(SV.FEATURES[x.key].label); }).join(", ") + "</dd>" : "") +
      (disagreed ? "<dt>Your pick</dt><dd>" + A.esc(SV.FEATURES[report.feature].label) +
        " · differs from the reading, so a person confirms before any ticket is raised</dd>" : "") +
      "<dt>Language</dt><dd>" + A.esc(lang) + "</dd>" +
      "<dt>Operator alert</dt><dd>" + A.esc(e.facility.managedBy) + ", sent in " + mins + " min</dd>" +
      "<dt>Against the listing</dt><dd>" + (contradicts
        ? "Contradicts the current record: recheck clock started, facility now in review"
        : "Consistent with the current record: added to the fault log") + "</dd>" +
      "</dl></div>" +
      '<div class="run-row"><button class="btn btn-teal" type="button" id="repDone">Back to the record</button>' +
      '<button class="btn btn-quiet" type="button" id="repWard">See it in the municipal view</button></div>';

    document.getElementById("repSend").disabled = true;
    A.announce("Report sent. " + SV.FEATURES[feature].label + " fault, " + urgency.toLowerCase() +
      " urgency, operator alerted in " + mins + " minutes.");
    render();
    A.ward.render();

    document.getElementById("repDone").addEventListener("click", function () {
      reportDlg.close();
      openFacility(report.facilityId);
    });
    document.getElementById("repWard").addEventListener("click", function () {
      reportDlg.close();
      location.hash = "#/ward";
    });
  }

  function init() {
    sheet = document.getElementById("sheet");
    reportDlg = document.getElementById("reportDlg");

    document.getElementById("filters").addEventListener("click", function (e) {
      var b = e.target.closest("[data-filter]");
      if (!b) return;
      A.state.filter = b.dataset.filter;
      render();
    });

    var clockBtn = document.getElementById("clockBtn");
    var clockReset = document.getElementById("clockReset");
    clockBtn.addEventListener("click", function () {
      A.state.clockDays += 7;
      updateClockUi();
      render();
      A.ward.render();
      A.announce("Showing the records as they would read " + A.state.clockDays + " days from now.");
    });
    clockReset.addEventListener("click", function () {
      A.state.clockDays = 0;
      updateClockUi();
      render();
      A.ward.render();
    });

    sheet.addEventListener("close", function () { closeSheet(true); });
    sheet.addEventListener("click", function (e) { if (e.target === sheet) closeSheet(); });
    reportDlg.addEventListener("close", function () { openFacility(report.facilityId); });

    updateClockUi();
    render();
  }

  function updateClockUi() {
    var note = document.getElementById("clockNote");
    var btn = document.getElementById("clockBtn");
    var reset = document.getElementById("clockReset");
    if (A.state.clockDays === 0) {
      note.textContent = "Records as of today";
      btn.textContent = "Show it 7 days later";
      reset.hidden = true;
    } else {
      note.textContent = "Previewing " + A.fmtDate(new Date(A.now()).toISOString());
      btn.textContent = "Another 7 days";
      reset.hidden = false;
    }
  }

  window.SVApp.find = {
    init: init, render: render, openFacility: openFacility, closeSheet: closeSheet,
    openReport: openReport, updateClockUi: updateClockUi
  };
})();
