/* Freshness rule, listing status and the ward metrics.
   Deliberately plain arithmetic: no model decides a score. */
(function () {
  "use strict";
  var SV = window.SV, D = SV.DAY;

  /* Days since a check -> 0..100.
     0-7 days: 100 -> 85 (weekly check cycle keeps a listing verified)
     7-14 days: 85 -> 60 (ageing: the record is still useful, no longer current)
     14-30 days: 60 -> 20 (unverified: outside the 30-day coverage target)
     after 30 days: 20 -> 0 */
  function decay(days) {
    var d = Math.max(0, days);
    if (d <= 7) return 100 - 15 * (d / 7);
    if (d <= 14) return 85 - 25 * ((d - 7) / 7);
    if (d <= 30) return 60 - 40 * ((d - 14) / 16);
    return Math.max(0, 20 - 20 * ((d - 30) / 30));
  }
  function band(score) { return score >= 85 ? "verified" : score >= 55 ? "ageing" : "unverified"; }
  function daysSince(iso, now) { return Math.max(0, (now - Date.parse(iso)) / D); }
  function daysUntil(iso, now) { return (Date.parse(iso) - now) / D; }

  function openFaults(facilityId) {
    return SV.FAULTS.filter(function (x) { return x.facilityId === facilityId && !x.repairedAt; });
  }

  /* One facility, evaluated at `now`. */
  function evaluate(f, now) {
    var keys = SV.TYPE_FEATURES[f.type] || ["water", "lock", "light", "clean", "bin"];
    var faults = openFaults(f.id);
    var conflict = SV.REPORTS.some(function (r) {
      return r.facilityId === f.id && r.contradicts && r.status === "alerted" && daysSince(r.at, now) < 2;
    });
    var pending = SV.QUEUE.some(function (q) { return q.facilityId === f.id && q.kind === "check"; });

    var features = keys.map(function (k) {
      var r = f.records[k] || { at: new Date(now).toISOString(), by: "—", pass: false };
      var days = daysSince(r.at, now);
      var score = decay(days);
      var fault = faults.filter(function (x) { return x.feature === k; })[0] || null;
      return {
        key: k, label: SV.FEATURES[k].label, short: SV.FEATURES[k].short,
        at: r.at, by: r.by, pass: r.pass, days: days,
        score: Math.round(score), band: band(score), fault: fault
      };
    });

    var mean = features.reduce(function (a, x) { return a + x.score; }, 0) / features.length;
    var score = Math.max(0, Math.round(mean - (conflict ? 8 : 0)));
    var worst = features.reduce(function (a, x) { return x.score < a.score ? x : a; }, features[0]);
    var lastDays = Math.min.apply(null, features.map(function (x) { return x.days; }));

    var state = faults.length ? "fault" : conflict ? "review" : pending ? "review" : worst.band;

    return {
      id: f.id, facility: f, features: features, score: score, band: worst.band,
      state: state, faults: faults, conflict: conflict, pending: pending,
      lastDays: lastDays, failing: features.filter(function (x) { return !x.pass; }),
      breach: faults.some(function (x) { return (now - Date.parse(x.raisedAt)) / 36e5 > 48; })
    };
  }

  function evaluateAll(now) { return SV.FACILITIES.map(function (f) { return evaluate(f, now); }); }

  function median(nums) {
    if (!nums.length) return null;
    var a = nums.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  /* Ward-level numbers, all counted from the records above. */
  function metrics(now) {
    var evals = evaluateAll(now);
    var total = evals.length;
    var covered = evals.filter(function (e) {
      return e.features.every(function (x) { return x.days <= 30; });
    }).length;
    var open = SV.FAULTS.filter(function (x) { return !x.repairedAt; });
    var acked = SV.FAULTS.filter(function (x) { return x.ackAt; });
    var resolved = SV.FAULTS.filter(function (x) { return x.repairedAt; });
    var ackHours = acked.map(function (x) { return (Date.parse(x.ackAt) - Date.parse(x.raisedAt)) / 36e5; });
    var repairDays = resolved.map(function (x) { return daysSince(x.raisedAt, Date.parse(x.repairedAt)); });
    var alertMins = SV.REPORTS.map(function (r) { return r.minutesToAlert; });
    var contradictions = SV.REPORTS.filter(function (r) { return r.contradicts; }).length;

    var byFeature = {};
    open.forEach(function (x) { byFeature[x.feature] = (byFeature[x.feature] || 0) + 1; });
    var byType = {};
    open.forEach(function (x) {
      var f = SV.FACILITIES.filter(function (y) { return y.id === x.facilityId; })[0];
      if (f) byType[f.type] = (byType[f.type] || 0) + 1;
    });

    var waterCount = {};
    SV.FAULTS.filter(function (x) { return x.feature === "water"; }).forEach(function (x) {
      waterCount[x.facilityId] = (waterCount[x.facilityId] || 0) + 1;
    });
    var repeat = Object.keys(waterCount).filter(function (k) { return waterCount[k] >= 2; })
      .sort(function (a, b) { return waterCount[b] - waterCount[a]; })
      .map(function (k) {
        return {
          facility: SV.FACILITIES.filter(function (y) { return y.id === k; })[0],
          count: waterCount[k]
        };
      });

    return {
      evals: evals, total: total, covered: covered,
      coveragePct: Math.round((covered / total) * 100),
      openFaults: open.length,
      breaches: open.filter(function (x) { return (now - Date.parse(x.raisedAt)) / 36e5 > 48; }).length,
      overdue: evals.filter(function (e) { return e.band === "unverified"; }).length,
      medianAckHours: median(ackHours),
      medianRepairDays: median(repairDays),
      medianAlertMins: median(alertMins),
      recheckWithin7: resolved.length
        ? Math.round((resolved.filter(function (x) { return daysSince(x.raisedAt, Date.parse(x.repairedAt)) <= 7; }).length / resolved.length) * 100)
        : null,
      contradictions: contradictions, reports: SV.REPORTS.length,
      contradictionPct: Math.round((contradictions / SV.REPORTS.length) * 100),
      byFeature: byFeature, byType: byType, repeat: repeat,
      avgFreshness: Math.round(evals.reduce(function (a, e) { return a + e.score; }, 0) / total),
      queue: SV.QUEUE.length
    };
  }

  window.SV.freshness = {
    decay: decay, band: band, daysSince: daysSince, daysUntil: daysUntil,
    evaluate: evaluate, evaluateAll: evaluateAll, metrics: metrics, median: median
  };
})();
