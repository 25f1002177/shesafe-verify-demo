/* Municipal view: ward numbers, service levels, the review queue and the report log. */
(function () {
  "use strict";
  var SV = window.SV, F = SV.freshness, A = window.SVApp;
  var cluster = "all";

  function facilityById(id) { return SV.FACILITIES.filter(function (f) { return f.id === id; })[0]; }
  function inScope(e) { return cluster === "all" || e.facility.cluster === cluster; }

  function clusters() {
    var seen = [];
    SV.FACILITIES.forEach(function (f) { if (seen.indexOf(f.cluster) === -1) seen.push(f.cluster); });
    return seen.sort();
  }

  function kpi(num, label, sub, cls) {
    return '<div class="kpi ' + (cls || "") + '"><div class="k-num">' + num + '</div><div class="k-label">' +
      label + '</div><div class="k-sub">' + sub + "</div></div>";
  }

  function render() {
    var m = F.metrics(A.now());
    var scope = m.evals.filter(inScope);
    var ids = scope.map(function (e) { return e.id; });
    var faults = SV.FAULTS.filter(function (x) { return !x.repairedAt && ids.indexOf(x.facilityId) > -1; });
    var reports = SV.REPORTS.filter(function (r) { return ids.indexOf(r.facilityId) > -1; });
    var queue = SV.QUEUE.filter(function (q) { return ids.indexOf(q.facilityId) > -1; });
    var covered = scope.filter(function (e) { return e.features.every(function (x) { return x.days <= 30; }); }).length;
    var overdue = scope.filter(function (e) { return e.band === "unverified"; }).length;
    var breaches = faults.filter(function (x) { return (A.now() - Date.parse(x.raisedAt)) / 36e5 > 48; }).length;
    var avg = scope.length ? Math.round(scope.reduce(function (a, e) { return a + e.score; }, 0) / scope.length) : 0;

    var typeRows = Object.keys(SV.TYPE_FEATURES).map(function (t) {
      var n = faults.filter(function (x) { return facilityById(x.facilityId).type === t; }).length;
      var max = Math.max(1, faults.length);
      return '<div class="zone-row"><span>' + A.esc(t) + '</span><span class="zone-bar"><i style="width:' +
        Math.round((n / max) * 100) + '%"></i></span><span class="z-val">' + n + "</span></div>";
    }).join("");

    var clusterRows = clusters().map(function (c) {
      var ev = m.evals.filter(function (e) { return e.facility.cluster === c; });
      var cov = ev.filter(function (e) { return e.features.every(function (x) { return x.days <= 30; }); }).length;
      var sc = Math.round(ev.reduce(function (a, e) { return a + e.score; }, 0) / ev.length);
      var openF = SV.FAULTS.filter(function (x) {
        return !x.repairedAt && ev.some(function (e) { return e.id === x.facilityId; });
      });
      var over = ev.filter(function (e) { return e.band === "unverified"; }).length;
      var br = openF.filter(function (x) { return (A.now() - Date.parse(x.raisedAt)) / 36e5 > 48; }).length;
      var band = sc >= 85 ? "verified" : sc >= 55 ? "ageing" : "unverified";
      return "<tr><td>" + A.esc(c) + "</td>" +
        '<td class="num">' + ev.length + "</td>" +
        '<td class="num">' + cov + "/" + ev.length + "</td>" +
        '<td class="bar-cell"><span class="mini-bar ' + band + '"><i style="width:' + sc + '%"></i></span></td>' +
        '<td class="num">' + sc + "</td>" +
        '<td class="num">' + openF.length + "</td>" +
        '<td class="num">' + over + "</td>" +
        '<td class="num">' + br + "</td></tr>";
    }).join("");

    var queueHtml = queue.length ? queue.map(function (q) {
      var f = facilityById(q.facilityId);
      var flags = [];
      if (q.mismatch && q.kind === "check") flags.push('<span class="pill review">Photo and note disagree</span>');
      if (q.priority === "contradiction") flags.push('<span class="pill fault">Contradicts the listing</span>');
      if (q.kind === "report" && !q.mismatch) flags.push('<span class="pill review">Needs a person</span>');
      if (!flags.length) flags.push('<span class="pill verified">Routine</span>');
      return '<div class="queue-card"><div class="q-top"><div>' +
        "<h4>" + A.esc(f.name) + "</h4>" +
        '<p class="q-meta">' + A.esc(q.id) + " · " + A.esc(q.verdict) + " · " + A.esc(q.by) + " · " +
        A.fmtAgo(F.daysSince(q.at, A.now())) + " · confidence " + q.confidence + "%</p></div>" +
        '<span class="pill ' + (q.kind === "check" ? "review" : "fault") + '">' +
        (q.kind === "check" ? "Photo check" : "User report") + "</span></div>" +
        '<div class="q-flags">' + flags.join("") + "</div>" +
        '<div class="q-actions">' +
        '<button class="btn btn-teal" type="button" data-decide="approve" data-id="' + q.id + '">' +
        (q.kind === "check" ? "Approve and publish" : "Confirm fault") + "</button>" +
        '<button class="btn btn-quiet" type="button" data-decide="' + (q.kind === "check" ? "recheck" : "dismiss") +
        '" data-id="' + q.id + '">' + (q.kind === "check" ? "Send back for recheck" : "No fault found") + "</button>" +
        "</div></div>";
    }).join("") : '<p class="sub" style="margin-top:6px">Nothing waiting. Every submission and report has been decided.</p>';

    var doneHtml = A.state.queueDone.slice(0, 3).map(function (d) {
      return '<div class="queue-done">' + A.esc(d.text) + "</div>";
    }).join("");

    var recent = reports.slice(0, 8).map(function (r) {
      var f = facilityById(r.facilityId);
      return "<tr><td>" + A.fmtAgo(F.daysSince(r.at, A.now())) + "</td>" +
        "<td>" + A.esc(f.locality) + "</td>" +
        "<td>" + A.esc(SV.FEATURES[r.feature].short) + "</td>" +
        "<td>" + A.esc(r.lang) + "</td>" +
        '<td class="num">' + r.minutesToAlert + " min</td>" +
        "<td>" + (r.contradicts ? "Contradicted the listing" : "Consistent with the listing") + "</td></tr>";
    }).join("");

    var repeat = m.repeat.map(function (r) {
      return '<div class="alert-row ' + (r.count >= 3 ? "bad" : "warn") + '"><span class="a-ic">' +
        A.icon("water", 17) + "</span><span class=\"a-txt\"><b>" + A.esc(r.facility.name) + "</b>" +
        "<small>" + r.count + " water faults on record" + (r.count >= 3 ? " · escalated to ward review" : "") +
        "</small></span></div>";
    }).join("") || '<p class="sub">No facility has more than one water fault on record.</p>';

    var sl = [
      ["Water fault acknowledged", "24 h", F.median(SV.FAULTS.filter(function (x) { return x.ackAt; })
        .map(function (x) { return (Date.parse(x.ackAt) - Date.parse(x.raisedAt)) / 36e5; })), "h"],
      ["Repair closed", "48 h", m.medianRepairDays, "d"],
      ["Recheck after a flag", "7 d", m.recheckWithin7, "%"],
      ["Listings checked in 30 days", "90%", m.coveragePct, "%"]
    ].map(function (row) {
      var v = row[2];
      return "<tr><td>" + row[0] + "</td>" + '<td class="num">' + row[1] + "</td>" +
        '<td class="num">' + (v == null ? "—" : (Math.round(v * 10) / 10) + " " + row[3]) + "</td></tr>";
    }).join("");

    document.getElementById("panel-ward").innerHTML =
      '<div class="ward-head"><div><h2>Municipal view</h2>' +
      "<p>Faults by ward cluster and facility type, repeat failures, acknowledgement and repair times, and the listings " +
      "that are overdue for a recheck. Every figure is counted from the records on the listings, not entered by hand.</p></div>" +
      '<div class="ward-filter"><label for="wardSel" class="form-label" style="margin:0">Ward cluster</label>' +
      '<select id="wardSel"><option value="all">All clusters</option>' +
      clusters().map(function (c) { return '<option value="' + A.esc(c) + '"' + (cluster === c ? " selected" : "") + ">" + A.esc(c) + "</option>"; }).join("") +
      "</select></div></div>" +

      '<div class="kpis">' +
      kpi(scope.length, "Facilities", cluster === "all" ? "Across " + clusters().length + " ward clusters" : A.esc(cluster), "") +
      kpi(m.coveragePct + "%", "Checked in 30 days", covered + " of " + scope.length + " · target 90%", m.coveragePct >= 90 ? "good" : "warn") +
      kpi(faults.length, "Open faults", breaches + " past the 48 h target", breaches ? "bad" : "good") +
      kpi(overdue, "Overdue recheck", "No check in 14 days", overdue ? "bad" : "good") +
      kpi(m.medianAckHours == null ? "—" : A.fmtHours(m.medianAckHours), "Median acknowledgement", "Water faults, target 24 h", "ai") +
      kpi(m.medianAlertMins + " min", "Report to alert", "Median over " + reports.length + " reports", "ai") +
      kpi(m.contradictionPct + "%", "Contradiction rate", m.contradictions + " of " + m.reports + " reports · the trust test", "warn") +
      kpi(avg, "Average freshness", "Across the listings in view", "") +
      "</div>" +

      '<div class="dash-grid">' +
      '<div class="panel"><h2 style="font-size:18px">Ward clusters</h2>' +
      '<p class="sub" style="font-size:13px">Coverage and freshness by cluster. Low clusters go to the top of the verifier round.</p>' +
      '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr>' +
      "<th>Cluster</th><th class=\"num\">Sites</th><th class=\"num\">≤30 d</th><th>Freshness</th><th class=\"num\">Score</th>" +
      '<th class="num">Faults</th><th class="num">Overdue</th><th class="num">48 h+</th></tr></thead><tbody>' +
      clusterRows + "</tbody></table></div></div>" +

      '<div class="panel" id="queuePanel"><h2 style="font-size:18px">Review queue</h2>' +
      '<p class="sub" style="font-size:13px">AI screens, a person decides. Nothing publishes from this queue without an approval, ' +
      "and a downgrade is logged against the reviewer.</p>" + doneHtml +
      '<div style="margin-top:10px">' + queueHtml + "</div></div>" +

      '<div class="panel"><h2 style="font-size:18px">Open faults by facility type</h2>' +
      '<p class="sub" style="font-size:13px">Where the repairs are sitting right now.</p>' +
      '<div style="margin-top:10px">' + typeRows + "</div>" +
      '<h2 style="font-size:18px;margin-top:20px">Repeat water failures</h2>' +
      '<p class="sub" style="font-size:13px">A site that keeps losing water is a supply or plumbing problem, not a cleaning one.</p>' +
      '<div style="margin-top:6px">' + repeat + "</div></div>" +

      '<div class="panel"><h2 style="font-size:18px">Service levels against target</h2>' +
      '<p class="sub" style="font-size:13px">The numbers a maintenance contract can be held to.</p>' +
      '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Measure</th>' +
      '<th class="num">Target</th><th class="num">Measured</th></tr></thead><tbody>' + sl + "</tbody></table></div></div>" +

      '<div class="panel wide"><h2 style="font-size:18px">Reports in the last 30 days</h2>' +
      '<p class="sub" style="font-size:13px">Each report is classified into a feature and an urgency, then timed to the operator alert.</p>' +
      '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>When</th><th>Area</th>' +
      '<th>Feature</th><th>Language</th><th class="num">To alert</th><th>Against the listing</th></tr></thead><tbody>' +
      (recent || '<tr><td colspan="6">No reports in view.</td></tr>') + "</tbody></table></div></div>" +
      "</div>" +

      '<div class="how">' +
      '<div class="panel"><div class="h-num">01</div><h3>Verify on site</h3><p>A checker photographs the tap, the lock, ' +
      "the light and the floor, and records five simple checks. The frame is stamped with the date, the time and the facility.</p></div>" +
      '<div class="panel"><div class="h-num">02</div><h3>Screen, then a person decides</h3><p>An image model reads each frame ' +
      "and returns pass, fault or low confidence. A reviewer approves, sends it back, or confirms a fault from a report.</p></div>" +
      '<div class="panel"><div class="h-num">03</div><h3>Freshness drives the round</h3><p>Scores fall with the age of a check, ' +
      "a stale listing reads unverified, and the ward view puts the lowest clusters at the top of the next verifier round.</p></div>" +
      "</div>";

    document.getElementById("countQueue").textContent = SV.QUEUE.length;

    document.getElementById("wardSel").addEventListener("change", function (e) {
      cluster = e.target.value;
      render();
    });
    document.querySelectorAll("[data-decide]").forEach(function (b) {
      b.addEventListener("click", function () { decide(b.dataset.id, b.dataset.decide); });
    });
  }

  function decide(id, action) {
    var item = SV.QUEUE.filter(function (q) { return q.id === id; })[0];
    if (!item) return;
    SV.QUEUE.splice(SV.QUEUE.indexOf(item), 1);
    var f = facilityById(item.facilityId);
    var at = new Date(A.now()).toISOString();
    var text = "";

    if (action === "approve") {
      if (item.kind === "check") {
        Object.keys(item.observations).forEach(function (k) {
          var pass = item.reading[k] !== item.observations[k] ? item.reading[k] : item.observations[k];
          f.records[k] = { at: item.at, by: item.by, pass: pass };
        });
        var closed = 0;
        SV.FAULTS.forEach(function (x) {
          if (x.facilityId === f.id && !x.repairedAt && f.records[x.feature] && f.records[x.feature].pass) {
            x.repairedAt = item.at; closed += 1;
          }
        });
        text = "Approved " + item.id + " for " + f.name + ": record updated from the check" +
          (closed ? ", " + closed + " fault" + (closed > 1 ? "s" : "") + " closed on a passing frame" : "") + ".";
      } else {
        SV.FAULTS.push({
          id: "SV-" + (2420 + SV.FAULTS.length), facilityId: f.id, feature: item.feature || "water",
          raisedAt: item.at, ackAt: at, repairedAt: null, source: "report",
          note: "Confirmed from a user report"
        });
        text = "Confirmed the report on " + f.name + ": fault ticket raised with the operator and the recheck clock started.";
      }
    } else if (action === "recheck") {
      text = "Sent " + item.id + " back for a recheck on " + f.name + ". The listing stays as it is until a new check lands.";
    } else {
      text = "Closed the report on " + f.name + " with no fault found. The listing stands.";
    }

    A.state.queueDone.unshift({ text: text, at: at });
    render();
    A.find.render();
    A.check.render();
    A.announce(text);
  }

  function init() { render(); }

  window.SVApp.ward = { init: init, render: render };
})();
