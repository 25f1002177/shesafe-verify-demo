/* Guided walkthrough: drives the real UI through the whole loop, in order. */
(function () {
  "use strict";
  var SV = window.SV, A = window.SVApp;
  var KEY = "sv-tour";
  var bar = null, busy = false;

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function click(sel) { var el = document.querySelector(sel); if (el) { el.click(); return true; } return false; }
  function scrollTo(sel) {
    var el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  /* A modal sheet sits in the top layer above any fixed bar, so while a sheet is open
     the bar is moved inside it and pinned to the bottom of the sheet instead. */
  var placer = null;
  function place() {
    if (!bar) return;
    var dlg = document.querySelector("dialog.sheet[open]");
    var host = dlg || document.body;
    if (bar.parentNode !== host) host.appendChild(bar);
    bar.classList.toggle("in-sheet", !!dlg);
    Array.prototype.forEach.call(document.querySelectorAll("dialog.sheet"), function (d) {
      d.classList.toggle("tour-open", !!dlg && d === dlg);
    });
  }
  function raise() { place(); }

  var steps = [
    {
      t: "A woman, Gariahat, 9 pm",
      d: "She needs a toilet on the way home. This is what she sees before she decides.",
      run: function () {
        location.hash = "#/find";
        return wait(450);
      }
    },
    {
      t: "A record, not a rating",
      d: "Water checked eleven hours ago, lock failed this morning. Five features, five dates.",
      run: function () {
        A.find.openFacility("gariahat");
        return wait(500).then(raise);
      }
    },
    {
      t: "She reports the lock",
      d: "One line, no account. The classifier reads the words into a feature and an urgency.",
      run: function () {
        A.find.closeSheet(true);
        return wait(250).then(function () {
          A.find.openReport("gariahat");
          return wait(350);
        }).then(function () {
          var ta = document.getElementById("repText");
          ta.value = "The latch on the second door does not hold.";
          ta.dispatchEvent(new Event("input"));
          return wait(250);
        }).then(raise);
      }
    },
    {
      t: "The listing drops to review",
      d: "It contradicts the record, so the recheck clock starts. No model downgraded it.",
      run: function () {
        click("#repSend");
        return wait(500).then(raise);
      }
    },
    {
      t: "A checker visits",
      d: "Photos are stamped with date, time and facility. A disagreement with the note is flagged, not smoothed over.",
      run: function () {
        click("#repDone");
        return wait(400).then(function () {
          location.hash = "#/check/gariahat";
          return wait(500);
        }).then(function () {
          click("#capAll");
          return wait(350);
        }).then(function () {
          click("#submitCheck");
          return wait(4300);
        }).then(raise);
      }
    },
    {
      t: "A person decides",
      d: "Approve, or send it back. Nothing moves until a person signs it.",
      run: function () {
        location.hash = "#/ward";
        return wait(500).then(function () { scrollTo("#queuePanel"); return wait(400); }).then(raise);
      }
    },
    {
      t: "The ward sees it",
      d: "Coverage, open faults, the 48 hour clock, repeat water failures, overdue rechecks. All counted, not typed in.",
      run: function () {
        scrollTo("#panel-ward");
        return wait(500);
      }
    },
    {
      t: "What is measured",
      d: "The classifier audited in front of you, the decay rule, the risks, and what this demo does not claim.",
      run: function () {
        location.hash = "#/evidence";
        return wait(600);
      }
    }
  ];

  function idx() {
    var v = sessionStorage.getItem(KEY);
    return v === null ? -1 : parseInt(v, 10);
  }

  function start() {
    sessionStorage.setItem(KEY, "0");
    location.hash = "#/find";
    location.reload();
  }

  function stop() {
    sessionStorage.removeItem(KEY);
    if (placer) { clearInterval(placer); placer = null; }
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    bar = null;
  }

  function renderBar(i) {
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "tour";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "Guided walkthrough");
      document.body.appendChild(bar);
      placer = setInterval(place, 250);
    }
    var s = steps[i];
    bar.innerHTML = '<div class="tour-in">' +
      '<span class="tour-count mono">' + (i + 1) + " / " + steps.length + "</span>" +
      '<div class="tour-txt"><b>' + A.esc(s.t) + "</b><span>" + A.esc(s.d) + "</span></div>" +
      '<div class="tour-actions">' +
      '<button type="button" class="btn btn-teal" id="tourNext">' +
      (i === steps.length - 1 ? "Finish" : "Next") + "</button>" +
      '<button type="button" class="btn btn-quiet" id="tourExit">Exit</button>' +
      "</div></div>";
    place();
    document.getElementById("tourNext").addEventListener("click", next);
    document.getElementById("tourExit").addEventListener("click", function () {
      stop();
      A.announce("Walkthrough closed.");
    });
  }

  function go(i) {
    if (busy) return;
    if (i >= steps.length) { stop(); return; }
    busy = true;
    sessionStorage.setItem(KEY, String(i));
    renderBar(i);
    var btn = document.getElementById("tourNext");
    if (btn) btn.disabled = true;
    Promise.resolve()
      .then(function () { return steps[i].run(); })
      .catch(function () {})
      .then(function () {
        busy = false;
        var b = document.getElementById("tourNext");
        if (b) b.disabled = false;
        raise();
      });
  }

  function next() {
    var i = idx();
    if (i < 0) return;
    if (i >= steps.length - 1) { stop(); A.announce("End of the walkthrough."); return; }
    go(i + 1);
  }

  function init() {
    var i = idx();
    if (i >= 0) setTimeout(function () { go(i); }, 400);
    var startBtn = document.getElementById("startTour");
    if (startBtn) startBtn.addEventListener("click", function (e) { e.preventDefault(); start(); });
  }

  window.SVApp.tour = { init: init, start: start, stop: stop };
})();
