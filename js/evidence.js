/* Evidence tab: the audit you can re-run, the rules, the risks and what is not claimed. */
(function () {
  "use strict";
  var SV = window.SV, F = SV.freshness, A = window.SVApp;
  var lastAudit = null;

  function runAudit() {
    var C = SV.classify;
    function score(rows) {
      var out = rows.map(function (x) {
        var r = C(x.t);
        return { t: x.t, gold: x.f || null, got: r.feature || null, goldU: x.u, gotU: r.urgency };
      });
      var n = out.length;
      var ok = out.filter(function (x) { return x.gold === x.got; }).length;
      var okU = out.filter(function (x) { return x.goldU === x.gotU; }).length;
      return { n: n, ok: ok, okU: okU, misses: out.filter(function (x) { return x.gold !== x.got; }) };
    }
    var tune = score(SV.LABELS.filter(function (x) { return x.s === "tune"; }));
    var test = score(SV.LABELS.filter(function (x) { return x.s === "test"; }));
    var hard = score(SV.HARD);

    /* Per-feature recall on the held-out and hard sentences together. */
    var all = SV.LABELS.filter(function (x) { return x.s === "test"; }).concat(SV.HARD);
    var feats = ["water", "lock", "light", "clean", "bin", "hours", null];
    var per = feats.map(function (k) {
      var gold = all.filter(function (x) { return (x.f || null) === k; });
      var tp = gold.filter(function (x) { return (C(x.t).feature || null) === k; }).length;
      var fp = all.filter(function (x) { return (x.f || null) !== k && (C(x.t).feature || null) === k; }).length;
      return { key: k, n: gold.length, tp: tp, fp: fp };
    });
    return { tune: tune, test: test, hard: hard, per: per };
  }

  function pct(a, b) { return Math.round((a / b) * 100) + "%"; }

  function render() {
    var a = lastAudit || (lastAudit = runAudit());
    var m = F.metrics(A.now());
    var reviews = SV.REVIEWS;
    var notApproved = reviews.filter(function (r) { return r.decision !== "approved"; }).length;
    var overridePct = Math.round((notApproved / reviews.length) * 100);

    var auditRows = [
      ["Tuning set", a.tune, "Used while the rules were being written"],
      ["Held-out set", a.test, "Written before the rules were frozen, never used to tune"],
      ["Messy set", a.hard, "Several issues per sentence, code-mixed, positive and fault in one line"]
    ].map(function (row) {
      var s = row[1];
      return "<tr><td>" + row[0] + '<br><small style="color:var(--muted);font-weight:700">' + row[2] + "</small></td>" +
        '<td class="num">' + s.n + "</td>" +
        '<td class="num"><b>' + s.ok + "/" + s.n + "</b> · " + pct(s.ok, s.n) + "</td>" +
        '<td class="num">' + s.okU + "/" + s.n + " · " + pct(s.okU, s.n) + "</td></tr>";
    }).join("");

    var perRows = a.per.map(function (p) {
      var label = p.key ? SV.FEATURES[p.key].label : "No feature (goes to a person)";
      var bar = p.n ? Math.round((p.tp / p.n) * 100) : 0;
      return "<tr><td>" + A.esc(label) + '</td><td class="num">' + p.n + '</td><td class="num">' + p.tp +
        '</td><td class="bar-cell"><span class="mini-bar ' +
        (bar >= 80 ? "" : "ageing") + '"><i style="width:' + bar + '%"></i></span></td></tr>';
    }).join("");

    var missRows = a.hard.misses.map(function (x) {
      return "<tr><td>" + A.esc(x.t) + '</td><td>' + (x.gold ? A.esc(SV.FEATURES[x.gold].short) : "none") +
        '</td><td>' + (x.got ? A.esc(SV.FEATURES[x.got].short) : "none") + "</td></tr>";
    }).join("");

    var days = [0, 3, 7, 10, 14, 21, 30, 45];
    var decayRows = days.map(function (d) {
      var s = Math.round(F.decay(d));
      var band = F.band(s);
      return "<tr><td class=\"num\">" + d + " d</td><td class=\"num\">" + s + "</td><td>" +
        '<span class="pill ' + band + '">' + A.STATE_LABEL[band] + "</span></td></tr>";
    }).join("");

    document.getElementById("panel-evidence").innerHTML =
      '<div class="ward-head"><div><h2>What this demo proves, and what it does not</h2>' +
      "<p>The classifier below is real and you can re-run it. The freshness rule is arithmetic and you can check " +
      "it. The photo screening is not real, and the next paragraph says so before anything else does.</p></div></div>" +

      '<div class="kpis">' +
      '<div class="kpi ' + (a.hard.ok / a.hard.n >= 0.75 ? "warn" : "bad") + '"><div class="k-num">' +
        pct(a.hard.ok, a.hard.n) + '</div><div class="k-label">Classifier, messy input</div>' +
        '<div class="k-sub">' + a.hard.ok + " of " + a.hard.n + " sentences with several issues in one line</div></div>" +
      '<div class="kpi good"><div class="k-num">' + pct(a.test.ok, a.test.n) + '</div><div class="k-label">Classifier, held-out</div>' +
        '<div class="k-sub">' + a.test.ok + " of " + a.test.n + " short single-issue sentences</div></div>" +
      '<div class="kpi ai"><div class="k-num">' + overridePct + '%</div><div class="k-label">Reviewer override rate</div>' +
        '<div class="k-sub">' + notApproved + " of " + reviews.length + " submissions not approved as sent</div></div>" +
      '<div class="kpi ' + (m.coveragePct >= 90 ? "good" : "warn") + '"><div class="k-num">' + m.coveragePct + '%</div>' +
        '<div class="k-label">Listings checked in 30 days</div><div class="k-sub">' + m.covered + " of " + m.total +
        " · pilot target 90%</div></div>" +
      "</div>" +

      '<div class="dash-grid">' +

      '<div class="panel wide"><h2 style="font-size:18px">The classifier, run in front of you</h2>' +
      '<p class="sub" style="font-size:13px">A report like "no water since morning" has to become a feature and an ' +
      "urgency before it can become a timed alert. The version in this demo is a keyword and phrase baseline: about " +
      "150 phrases across English, Hindi and Bengali, written out in <span class=\"mono\">js/classify.js</span>. There is no " +
      "model behind it. It is here so that a number can be measured rather than claimed, and so the swap to a language " +
      "model has a baseline to beat.</p>" +
      '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Set</th>' +
      '<th class="num">Sentences</th><th class="num">Feature right</th><th class="num">Urgency agrees</th></tr></thead><tbody>' +
      auditRows + "</tbody></table></div>" +
      '<div class="run-row" style="margin-top:12px"><button class="btn btn-quiet" type="button" id="rerunAudit" ' +
      'style="flex:0 0 auto;min-width:0;padding:11px 16px;font-size:14px">Re-run the audit</button>' +
      '<span class="hint" style="margin:0">Computed in the browser from the sentences in ' +
      '<span class="mono">js/labels.js</span>. Change a label there and the number changes.</span></div>' +
      '<p class="hint" style="margin-top:12px"><b>The honest caveat.</b> The same person wrote the rules and the labels, ' +
      "and the 80 short sentences were written to be realistic rather than sampled from real reports. So these numbers " +
      "measure whether the rules do what they were meant to do, not how the system would perform in the field. Real " +
      "reports are longer, misspelt, code-mixed, and often mention three things at once, which is exactly what the messy " +
      "set is for. The feature call holds up better than the urgency call, and that is the useful finding: what is wrong " +
      "is readable, how bad it is needs a person.</p>" +
      '<h3 style="font-size:14px;margin-top:18px">Per feature, on the held-out and messy sets together</h3>' +
      '<div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Feature</th>' +
      '<th class="num">Labelled</th><th class="num">Right</th><th>Recall</th>' +
      "</tr></thead><tbody>" + perRows + "</tbody></table></div>" +
      (missRows ? '<h3 style="font-size:14px;margin-top:18px">Every miss on the messy set</h3>' +
        '<div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Report</th>' +
        '<th>Should be</th><th>Read as</th></tr></thead><tbody>' + missRows + "</tbody></table></div>" : "") +
      "</div>" +

      '<div class="panel"><h2 style="font-size:18px">Where AI, where a rule, where a person</h2>' +
      '<p class="sub" style="font-size:13px">The design claim, and the part of the demo that carries it.</p>' +
      '<div class="three-way">' +
      '<div><h4>AI</h4><p>Reading a photo against the feature it should show. Reading a report into a feature and an ' +
      "urgency. Both are pattern problems that are painful to write as rules.</p></div>" +
      '<div><h4>A rule</h4><p>Freshness, coverage, the 48 hour repair clock, the contradiction count. Arithmetic, ' +
      "shown in the open, because a black-box score would be worse than a visible date.</p></div>" +
      '<div><h4>A person</h4><p>Every downgrade, every dispute, every report the classifier cannot place. The reviewer ' +
      "is named on the record and the operator can answer with a fresh photo.</p></div>" +
      "</div></div>" +

      '<div class="panel"><h2 style="font-size:18px">Freshness is arithmetic, not a model</h2>' +
      '<p class="sub" style="font-size:13px">Days since the check, score, and the status a woman sees.</p>' +
      '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th class="num">Age</th>' +
      '<th class="num">Score</th><th>Listing reads</th></tr></thead><tbody>' + decayRows + "</tbody></table></div>" +
      '<p class="hint" style="margin-top:10px">Below 45 the listing reads unverified and a recheck is requested. A report ' +
      "that contradicts a current record takes 8 points off and sends the facility to review before the next check.</p>" +
      "</div>" +

      '<div class="panel"><h2 style="font-size:18px">Top three risks, and who carries them</h2>' +
      '<div class="risk"><b>A staged or reused photo passes as fresh.</b><span>Dated in-app capture, random rechecks, and ' +
      "the contradiction count published. Carried by SheSafe Verify.</span></div>" +
      '<div class="risk"><b>A model reads a poor photo and publishes a wrong record.</b><span>Confidence threshold, no ' +
      "publication without a reviewer, per-feature quality reporting. Carried by the reviewer.</span></div>" +
      '<div class="risk"><b>A woman trusts a stale record and arrives to a locked door.</b><span>Dates on every listing, ' +
      "the unverified state after a fortnight, and a report route that needs no account. Carried by the operator and the " +
      "municipality.</span></div>" +
      '<p class="hint" style="margin-top:10px">Reviewer override rate is the early warning on the second risk. At ' +
      overridePct + "% the reviewer is disagreeing sometimes, which is what oversight should look like. If this sat at " +
      "zero, the reviewer would have stopped reading.</p>" +
      "</div>" +

      '<div class="panel"><h2 style="font-size:18px">What this demo does not claim</h2>' +
      '<ul class="claims">' +
      "<li>No partnership with Kolkata Municipal Corporation or any other body. The municipal route is a proposed pilot.</li>" +
      "<li>No operating coverage, users or revenue. SheSafe is under development.</li>" +
      "<li>The facilities, records and reports in this demo are illustrative samples, not live data.</li>" +
      "<li><b>The photo screening is scripted.</b> There is no image model behind the frames on this page. The classifier " +
      "is real and measurable; the screening is a demonstration of the review step, and it says so on screen.</li>" +
      "<li>The 1.72 odds ratio is an association from a secondary analysis, not a causal finding.</li>" +
      "</ul></div>" +

      '<div class="panel wide"><h2 style="font-size:18px">The evidence behind the problem</h2>' +
      '<p class="sub" style="font-size:13.5px;line-height:1.6">In a secondary analysis of the Lewis et al. sanitation ' +
      "panel archived at UK Data Service ReShare (DOI 10.5255/UKDA-SN-857073), covering 3,091 household-weeks from 264 " +
      "households in informal settlements in Kenya, Peru and South Africa from 2020 to 2024, water-based toilet weeks were " +
      "associated with higher odds of reported difficulty getting water for the latrine (odds ratio 1.72, 95% confidence " +
      "interval 1.16 to 2.55). Within the same household over time, reported difficulty ran 7.3 percentage points higher " +
      "in water-based weeks. Across the sample, 57% of water-based weeks carried a reported water constraint.</p>" +
      '<p class="hint" style="margin-top:8px">Observational, self-reported data. Association only, no causal claim. The ' +
      "measurement lesson transfers: a toilet that needs water carries a recurring water requirement, and any shortfall is " +
      "absorbed by the user while the coverage count stays unchanged.</p></div>" +

      "</div>";

    document.getElementById("rerunAudit").addEventListener("click", function () {
      lastAudit = runAudit();
      render();
      A.announce("Audit re-run. The numbers are the same because they are computed, not stored.");
    });
  }

  function init() { render(); }
  window.SVApp.evidence = { init: init, render: render };
})();
