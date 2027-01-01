/* Core: shared state, formatting, icons, sample photo scenes, tabs and routing. */
window.SVApp = (function () {
  "use strict";
  var SV = window.SV, F = SV.freshness;

  var state = {
    clockDays: 0,
    filter: "all",
    tab: "find",
    queueDone: [],
    check: null
  };

  function now() { return SV.NOW + state.clockDays * SV.DAY; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }

  var ICONS = {
    water: '<path d="M12 3c3.2 4 6 7.3 6 10.4A6 6 0 0 1 6 13.4C6 10.3 8.8 7 12 3z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    light: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3z"/>',
    clean: '<path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>',
    bin: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>',
    hours: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    alert: '<path d="M12 4L2.5 20h19L12 4z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
    spark: '<path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4L12 3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    shield: '<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    pin: '<path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 1 0 5 5L21 21l-3 .5-3.5-9.7a4 4 0 0 0 .2-5.5z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>'
  };
  function icon(name, size, cls) {
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' width="' + (size || 16) + '" height="' + (size || 16) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }

  var dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
  function fmtDate(iso) { return dateFmt.format(new Date(iso)).replace(",", ""); }
  function fmtDay(iso) { return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(iso)); }

  function fmtAgo(days) {
    if (days < 1 / 24) return "just now";
    if (days < 1) return Math.round(days * 24) + " h ago";
    if (days < 30) return Math.round(days) + " d ago";
    return Math.round(days / 30) + " mo ago";
  }
  function fmtHours(h) {
    if (h == null) return "—";
    if (h < 1) return Math.round(h * 60) + " min";
    if (h < 48) return (Math.round(h * 10) / 10) + " h";
    return (Math.round((h / 24) * 10) / 10) + " d";
  }

  var STATE_LABEL = { verified: "Verified", ageing: "Ageing", unverified: "Unverified", review: "In review", fault: "Fault open" };
  function pill(st) { return '<span class="pill ' + st + '">' + STATE_LABEL[st] + "</span>"; }

  function announce(msg) {
    var box = document.getElementById("status");
    if (box) { box.textContent = ""; setTimeout(function () { box.textContent = msg; }, 40); }
  }

  /* ---------- Sample photo frames for the check flow ----------
     The demo camera returns a sample frame for each feature in the state on site. */
  function scene(key, pass) {
    var w = 'viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="';
    var head = '<svg class="scene" ' + w;
    if (key === "water") {
      return pass
        ? head + 'Tap running over a basin">' +
          '<rect width="200" height="150" fill="#DCEFE8"/><rect x="0" y="96" width="200" height="54" fill="#BFE0D5"/>' +
          '<path d="M40 96 q60 34 120 0 l-10 24 q-50 16 -100 0 z" fill="#fff" stroke="#0B7A67" stroke-width="3"/>' +
          '<path d="M104 26 v26 M104 52 q0 12 16 12 h8" fill="none" stroke="#51655C" stroke-width="7" stroke-linecap="round"/>' +
          '<rect x="90" y="18" width="28" height="11" rx="4" fill="#0B7A67"/>' +
          '<path d="M128 74 q5 8 0 13 q-5-5 0-13" fill="#3D9FC4"/><path d="M128 90 q5 8 0 13 q-5-5 0-13" fill="#3D9FC4" opacity=".7"/>' +
          '<ellipse cx="128" cy="112" rx="14" ry="4" fill="#8FC7DE" opacity=".8"/></svg>'
        : head + 'Dry tap over a basin">' +
          '<rect width="200" height="150" fill="#E7EFEA"/><rect x="0" y="96" width="200" height="54" fill="#CBDDD5"/>' +
          '<path d="M40 96 q60 34 120 0 l-10 24 q-50 16 -100 0 z" fill="#F4F7F5" stroke="#7E8F88" stroke-width="3"/>' +
          '<path d="M104 26 v26 M104 52 q0 12 16 12 h8" fill="none" stroke="#51655C" stroke-width="7" stroke-linecap="round"/>' +
          '<rect x="90" y="18" width="28" height="11" rx="4" fill="#8A9A93"/>' +
          '<path d="M118 118 h26" stroke="#B9C6C1" stroke-width="3" stroke-dasharray="4 5"/></svg>';
    }
    if (key === "lock") {
      return pass
        ? head + 'Cubicle door with the bolt engaged">' +
          '<rect width="200" height="150" fill="#E7EFEA"/><rect x="54" y="6" width="92" height="144" rx="6" fill="#0B7A67"/>' +
          '<rect x="66" y="20" width="68" height="46" rx="4" fill="#128A6E"/>' +
          '<rect x="112" y="78" width="30" height="18" rx="4" fill="#FFD9A8" stroke="#8A5D05" stroke-width="2"/>' +
          '<path d="M96 87 h18" stroke="#FFD9A8" stroke-width="5" stroke-linecap="round"/>' +
          '<circle cx="70" cy="87" r="4" fill="#FFD9A8"/></svg>'
        : head + 'Cubicle door with a broken latch">' +
          '<rect width="200" height="150" fill="#E7EFEA"/><rect x="54" y="6" width="92" height="144" rx="6" fill="#0B7A67"/>' +
          '<rect x="66" y="20" width="68" height="46" rx="4" fill="#128A6E"/>' +
          '<rect x="112" y="74" width="26" height="15" rx="3" fill="#C9BFA8" stroke="#8A5D05" stroke-width="2" transform="rotate(16 125 82)"/>' +
          '<path d="M104 88 h10" stroke="#C0431F" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M96 104 l10 10 M106 104 l-10 10" stroke="#C0431F" stroke-width="3" stroke-linecap="round"/></svg>';
    }
    if (key === "light") {
      return pass
        ? head + 'Lit interior with a ceiling light on">' +
          '<rect width="200" height="150" fill="#FBF0D7"/><path d="M100 4 v18" stroke="#51655C" stroke-width="4"/>' +
          '<circle cx="100" cy="38" r="15" fill="#FFD166" stroke="#8A5D05" stroke-width="3"/>' +
          '<path d="M70 26 l-12-10 M130 26 l12-10 M100 62 v12 M74 52 l-11 9 M126 52 l11 9" stroke="#E9B44C" stroke-width="4" stroke-linecap="round"/>' +
          '<rect x="24" y="118" width="152" height="32" fill="#E7D9B8"/><rect x="82" y="100" width="36" height="22" rx="8" fill="#fff" stroke="#8A5D05" stroke-width="2.5"/></svg>'
        : head + 'Dark interior, light not working">' +
          '<rect width="200" height="150" fill="#2B3A36"/><path d="M100 4 v18" stroke="#54655E" stroke-width="4"/>' +
          '<circle cx="100" cy="38" r="15" fill="#4A5A54" stroke="#6D7C76" stroke-width="3"/>' +
          '<rect x="24" y="118" width="152" height="32" fill="#37453F"/><rect x="82" y="100" width="36" height="22" rx="8" fill="#44534D" stroke="#6D7C76" stroke-width="2.5"/>' +
          '<path d="M148 96 l6 10 M156 92 l-10 6" stroke="#FFD166" stroke-width="2.5" stroke-linecap="round" opacity=".55"/></svg>';
    }
    if (key === "clean") {
      return pass
        ? head + 'Clean tiled floor and seat">' +
          '<rect width="200" height="150" fill="#E9F1ED"/><rect x="0" y="70" width="200" height="80" fill="#CFE2D9"/>' +
          '<path d="M0 70 h200 M0 100 h200 M0 128 h200 M50 70 v80 M100 70 v80 M150 70 v80" stroke="#B4CCC2" stroke-width="2"/>' +
          '<rect x="120" y="46" width="46" height="26" rx="10" fill="#fff" stroke="#0B7A67" stroke-width="3"/>' +
          '<path d="M60 120 q14-8 26 0" stroke="#8FB3A6" stroke-width="2.5" fill="none"/></svg>'
        : head + 'Soiled floor and seat">' +
          '<rect width="200" height="150" fill="#E2E9E3"/><rect x="0" y="70" width="200" height="80" fill="#C8D6CB"/>' +
          '<path d="M0 70 h200 M0 100 h200 M0 128 h200 M50 70 v80 M100 70 v80 M150 70 v80" stroke="#AEBFB2" stroke-width="2"/>' +
          '<ellipse cx="70" cy="112" rx="24" ry="9" fill="#8E9A7A" opacity=".7"/><ellipse cx="140" cy="132" rx="30" ry="10" fill="#8E9A7A" opacity=".55"/>' +
          '<rect x="120" y="46" width="46" height="26" rx="10" fill="#E4E8E0" stroke="#7E8F80" stroke-width="3"/>' +
          '<ellipse cx="143" cy="58" rx="9" ry="4" fill="#8E9A7A" opacity=".7"/></svg>';
    }
    if (key === "bin") {
      return pass
        ? head + 'Covered bin beside the cubicle">' +
          '<rect width="200" height="150" fill="#EDF2EF"/><rect x="0" y="112" width="200" height="38" fill="#CBDDD5"/>' +
          '<rect x="66" y="52" width="58" height="64" rx="8" fill="#0B7A67"/><rect x="60" y="44" width="70" height="12" rx="5" fill="#128A6E"/>' +
          '<path d="M88 74 h14 M95 68 v12" stroke="#BFE9DC" stroke-width="3" stroke-linecap="round"/></svg>'
        : head + 'No bin in the cubicle">' +
          '<rect width="200" height="150" fill="#EDF2EF"/><rect x="0" y="112" width="200" height="38" fill="#CBDDD5"/>' +
          '<rect x="60" y="96" width="70" height="16" rx="3" fill="#B9C7C1"/>' +
          '<path d="M100 60 l10 10 M110 60 l-10 10" stroke="#8A9A93" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="105" cy="78" r="16" fill="none" stroke="#B9C7C1" stroke-width="3" stroke-dasharray="5 6"/></svg>';
    }
    return pass
      ? head + 'Gate open through the posted hours">' +
        '<rect width="200" height="150" fill="#DDEBE5"/><rect x="30" y="34" width="140" height="30" rx="6" fill="#0B7A67"/>' +
        '<path d="M46 50 h34 M92 50 h30 M132 50 h22" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
        '<rect x="40" y="72" width="120" height="78" fill="#B7D4C9"/><path d="M100 72 v78" stroke="#8FB3A6" stroke-width="4"/>' +
        '<circle cx="92" cy="112" r="3.5" fill="#0B7A67"/></svg>'
      : head + 'Shutter down during posted hours">' +
        '<rect width="200" height="150" fill="#E4EBE7"/><rect x="30" y="34" width="140" height="30" rx="6" fill="#7E8F88"/>' +
        '<path d="M46 50 h34 M92 50 h30 M132 50 h22" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>' +
        '<rect x="40" y="72" width="120" height="78" fill="#9FAAA5"/>' +
        '<path d="M40 84 h120 M40 96 h120 M40 108 h120 M40 120 h120 M40 132 h120" stroke="#8B9793" stroke-width="2"/>' +
        '<rect x="86" y="104" width="28" height="10" rx="3" fill="#5C6A64"/></svg>';
  }

  /* ---------- Tabs + routing ---------- */
  var TABS = ["find", "check", "ward", "evidence"];

  function showTab(name, opts) {
    if (TABS.indexOf(name) === -1) name = "find";
    state.tab = name;
    TABS.forEach(function (t) {
      var btn = document.getElementById("tab-" + t);
      var panel = document.getElementById("panel-" + t);
      var on = t === name;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });
    if (!opts || !opts.keepScroll) {
      var tabs = document.querySelector(".tabs");
      if (tabs && opts && opts.scroll) tabs.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function parseHash() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    return { tab: parts[0] || "find", arg: parts[1] || null };
  }

  var booted = false;
  function scrollToTabs() {
    var t = document.querySelector(".tabs");
    if (t) t.scrollIntoView({ block: "start" });
  }
  function route() {
    var r = parseHash();
    if (r.tab === "facility" && r.arg) {
      if (state.tab !== "find") showTab("find", { keepScroll: true });
      SVApp.find.openFacility(r.arg, { fromHash: true });
      return;
    }
    SVApp.find.closeSheet(true);
    showTab(r.tab);
    if (r.tab === "check") SVApp.check.enter(r.arg);
    /* Deep links and tab switches land on the panel, not on the hero. */
    if (booted || r.tab !== "find") scrollToTabs();
    booted = true;
  }

  function initTabs() {
    var list = document.querySelector(".tabs");
    list.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tab]");
      if (!btn) return;
      location.hash = "#/" + btn.dataset.tab;
    });
    list.addEventListener("keydown", function (e) {
      var keys = { ArrowRight: 1, ArrowLeft: -1 };
      var idx = TABS.indexOf(state.tab);
      if (e.key === "Home") { e.preventDefault(); location.hash = "#/find"; }
      else if (e.key === "End") { e.preventDefault(); location.hash = "#/evidence"; }
      else if (keys[e.key]) {
        e.preventDefault();
        var next = TABS[(idx + keys[e.key] + TABS.length) % TABS.length];
        location.hash = "#/" + next;
        document.getElementById("tab-" + next).focus();
      }
    });
  }

  function boot() {
    document.getElementById("barDate").textContent = new Intl.DateTimeFormat("en-IN", {
      weekday: "short", day: "numeric", month: "short", year: "numeric"
    }).format(new Date(SV.NOW));
    initTabs();
    SVApp.find.init();
    SVApp.check.init();
    SVApp.ward.init();
    SVApp.evidence.init();
    SVApp.tour.init();
    window.addEventListener("hashchange", route);
    route();
  }

  return {
    state: state, now: now, esc: esc, icon: icon, scene: scene,
    fmtDate: fmtDate, fmtDay: fmtDay, fmtAgo: fmtAgo, fmtHours: fmtHours,
    pill: pill, announce: announce, showTab: showTab, boot: boot,
    STATE_LABEL: STATE_LABEL
  };
})();
