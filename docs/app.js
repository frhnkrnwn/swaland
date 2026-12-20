"use strict";
/* Swaland — demo interaktif kapsul, sapaan waktu, & jadwal sholat lokal.
   Kriteria Kemenag RI: Subuh 20°, Isya 18°, Ashar faktor bayangan 1,
   ihtiyath +2 menit (Terbit -2 menit). Dihitung lokal di perangkat. */

var DEG = Math.PI / 180;
function fixAngle(a) { a = a % 360; return a < 0 ? a + 360 : a; }
function fixHour(a) { a = a % 24; return a < 0 ? a + 24 : a; }
function julianDay(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}
function sunPosition(jd) {
  var d = jd - 2451545.0;
  var g = fixAngle(357.529 + 0.98560028 * d);
  var q = fixAngle(280.459 + 0.98564736 * d);
  var L = fixAngle(q + 1.915 * Math.sin(g * DEG) + 0.020 * Math.sin(2 * g * DEG));
  var e = 23.439 - 0.00000036 * d;
  var ra = Math.atan2(Math.cos(e * DEG) * Math.sin(L * DEG), Math.cos(L * DEG)) / DEG / 15;
  var decl = Math.asin(Math.sin(e * DEG) * Math.sin(L * DEG)) / DEG;
  var eqt = q / 15 - fixHour(ra);
  if (eqt > 12) eqt -= 24;
  return { declination: decl, equation: eqt };
}
function hourAngleHours(altitudeDeg, lat, decl) {
  var cosH = (Math.sin(altitudeDeg * DEG) - Math.sin(decl * DEG) * Math.sin(lat * DEG)) /
             (Math.cos(decl * DEG) * Math.cos(lat * DEG));
  if (cosH < -1 || cosH > 1) return NaN;
  return Math.acos(cosH) / DEG / 15;
}
function computePrayerTimes(year, month, day, lat, lon, tzOffset) {
  var jd = julianDay(year, month, day);
  var sun = sunPosition(jd);
  var midDay = fixHour(12 - sun.equation);
  var asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - sun.declination) * DEG))) / DEG;
  var raw = {
    Subuh:   midDay - hourAngleHours(-20, lat, sun.declination),
    Terbit:  midDay - hourAngleHours(-0.833, lat, sun.declination),
    Dzuhur:  midDay,
    Ashar:   midDay + hourAngleHours(asrAlt, lat, sun.declination),
    Maghrib: midDay + hourAngleHours(-0.833, lat, sun.declination),
    Isya:    midDay + hourAngleHours(-18, lat, sun.declination)
  };
  var ihtiyath = { Subuh: 2, Terbit: -2, Dzuhur: 2, Ashar: 2, Maghrib: 2, Isya: 2 };
  var out = {};
  Object.keys(raw).forEach(function (k) {
    var local = fixHour(raw[k] + tzOffset - lon / 15);
    out[k] = Math.round(local * 60) + ihtiyath[k];
  });
  return out;
}
function fmtMinutes(mins) {
  mins = ((mins % 1440) + 1440) % 1440;
  var h = Math.floor(mins / 60), m = mins % 60;
  return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { computePrayerTimes: computePrayerTimes, fmtMinutes: fmtMinutes };
}

if (typeof document !== "undefined") {
  var $ = function (id) { return document.getElementById(id); };
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function fmtSec(s) {
    return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }

  /* ---------- 1. Sapaan Swa berdasarkan waktu lokal ---------- */
  function getGreetingByHour(h) {
    if (h >= 4 && h < 11) return "Selamat pagi! Swa udah siap nemenin kerjaanmu.";
    if (h >= 11 && h < 15) return "Selamat siang! Jangan lupa minum air sebentar ya.";
    if (h >= 15 && h < 18) return "Selamat sore! Dikit lagi beres, Swa temenin di atas layar.";
    return "Selamat malam! Lembur santai bareng Swa yuk.";
  }

  var greetingEl = $("timeGreeting");
  if (greetingEl) {
    greetingEl.textContent = getGreetingByHour(new Date().getHours());
  }

  var swaReplies = [
    null,
    "Meong! Aku nongkrong tenang di atas layar, nggak bakal ganggu FPS.",
    "Haus nggak? Jangan keasyikan ngetik sampai lupa minum ya.",
    "Kalau butuh timer atau jadwal sholat, tinggal arahin kursor ke atas!"
  ];
  var swaReplyIdx = 0;
  var heroSwaBtn = $("heroSwaBtn");
  var heroSwaImg = $("heroSwa");
  if (heroSwaBtn && heroSwaImg) {
    heroSwaBtn.addEventListener("click", function () {
      heroSwaImg.classList.remove("lompat");
      void heroSwaImg.offsetWidth;
      heroSwaImg.classList.add("lompat");
      swaReplyIdx = (swaReplyIdx + 1) % swaReplies.length;
      greetingEl.textContent = swaReplies[swaReplyIdx] || getGreetingByHour(new Date().getHours());
    });
  }

  /* ---------- 2. Jam live di kapsul hero & preview wallpaper ---------- */
  function tickClock() {
    var now = new Date();
    var hh = now.getHours(), mm = now.getMinutes();
    var s = (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;
    if ($("heroClock")) $("heroClock").textContent = s;
    if ($("wpClock")) $("wpClock").textContent = s;
  }
  tickClock();
  setInterval(tickClock, 10000);

  /* ---------- 3. Data lagu bersama (Hero capsule & Tab Musik) ---------- */
  var tracks = [
    {
      title: "Senja di Kota",
      artist: "Grup Indie · Lirik sinkron LRCLIB",
      dur: 188,
      lyrics: [
        "“Langit berubah jingga perlahan di ujung jalan…”",
        "“Kita pulang membawa cerita hari ini…”",
        "“Lampu kota mulai menyala satu per satu…”",
        "“Dan lagu kecil ini tetap menemani…”"
      ]
    },
    {
      title: "Pagi yang Tenang",
      artist: "Penyanyi Solo · Lirik sinkron LRCLIB",
      dur: 210,
      lyrics: [
        "“Embun masih singgah di ujung daun…”",
        "“Kopi hangat dan daftar rencana baru…”",
        "“Langkah pelan, pikiran tetap lapang…”",
        "“Semua kerjaan beres pada waktunya…”"
      ]
    },
    {
      title: "Lagu Favoritmu",
      artist: "Dari Spotify / YouTube / pemutar PC",
      dur: 204,
      lyrics: [
        "“Baris lirik berjalan sinkron di kapsul atas…”",
        "“Mengikuti irama lagu yang sedang berputar…”",
        "“Nggak perlu pindah tab buat ikut nyanyi…”",
        "“Karaoke kecil rapi di layar Windows kamu…”"
      ]
    }
  ];

  /* ---------- 4. HERO LIVE ISLAND DEMO (hover/tap expand + play + lyrics + dots) ---------- */
  var heroIsland = $("heroIsland");
  var heroToggle = $("heroPillToggle");
  var heroPanel = $("heroIslandPanel");
  var heroStatus = $("heroPillStatus");
  var heroEq = $("heroPillEq");
  var heroPinned = false;
  var heroCloseTimer = null;
  var hTrackIdx = 0, hElapsed = 68, hPlaying = true, hPage = "0";

  function syncHeroStatus() {
    if (!heroStatus || !heroIsland) return;
    var isOpen = heroIsland.getAttribute("data-open") === "true";
    if (!isOpen) {
      heroStatus.textContent = "Arahkan kursor / ketuk";
      return;
    }
    if (hPage === "1") {
      heroStatus.textContent = "Jadwal sholat";
    } else if (hPage === "2") {
      heroStatus.textContent = "Status ringan";
    } else {
      heroStatus.textContent = hPlaying ? "Sedang diputar" : "Dijeda";
    }
  }

  function setHeroOpen(open) {
    if (!heroIsland || !heroPanel || !heroToggle) return;
    heroIsland.setAttribute("data-open", String(open));
    heroToggle.setAttribute("aria-expanded", String(open));
    heroPanel.hidden = !open;
    syncHeroStatus();
  }

  function renderHeroMusic() {
    var tr = tracks[hTrackIdx];
    if ($("heroTrackTitle")) $("heroTrackTitle").textContent = tr.title;
    if ($("heroTrackArtist")) $("heroTrackArtist").textContent = tr.artist;
    if ($("heroProgBar")) $("heroProgBar").style.width = Math.min(100, (hElapsed / tr.dur) * 100) + "%";
    var line = tr.lyrics[Math.floor(hElapsed / 5) % tr.lyrics.length];
    if ($("heroLyricText")) $("heroLyricText").textContent = line;
    else if ($("heroLyricLine")) $("heroLyricLine").textContent = line;
  }

  function setHeroPlaying(on) {
    hPlaying = on;
    var btn = $("heroPlayBtn"), ico = $("heroPlayIcon");
    if (btn) {
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "Jeda musik" : "Putar musik");
    }
    if (ico) {
      ico.innerHTML = on
        ? '<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>'
        : '<path d="M8 5v14l11-7z"/>';
    }
    if (heroEq) heroEq.classList.toggle("paused", !on);
    syncHeroStatus();
  }

  if (heroIsland && heroToggle) {
    if (canHover) {
      heroIsland.addEventListener("mouseenter", function () {
        clearTimeout(heroCloseTimer);
        setHeroOpen(true);
      });
      heroIsland.addEventListener("mouseleave", function () {
        if (heroPinned) return;
        heroCloseTimer = setTimeout(function () { setHeroOpen(false); }, 260);
      });
    }
    heroToggle.addEventListener("click", function () {
      var isOpen = heroIsland.getAttribute("data-open") === "true";
      if (isOpen && heroPinned) {
        heroPinned = false;
        setHeroOpen(false);
      } else if (isOpen && !heroPinned && !canHover) {
        setHeroOpen(false);
      } else {
        heroPinned = !isOpen ? true : !heroPinned;
        setHeroOpen(isOpen ? heroPinned : true);
      }
    });
    heroIsland.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && heroIsland.getAttribute("data-open") === "true") {
        heroPinned = false;
        setHeroOpen(false);
        heroToggle.focus();
      }
    });
  }

  if ($("heroPlayBtn")) {
    $("heroPlayBtn").addEventListener("click", function () {
      heroPinned = true;
      setHeroPlaying(!hPlaying);
    });
  }
  if ($("heroPrevBtn")) {
    $("heroPrevBtn").addEventListener("click", function () {
      heroPinned = true;
      hTrackIdx = (hTrackIdx - 1 + tracks.length) % tracks.length;
      hElapsed = 0;
      renderHeroMusic();
    });
  }
  if ($("heroNextBtn")) {
    $("heroNextBtn").addEventListener("click", function () {
      heroPinned = true;
      hTrackIdx = (hTrackIdx + 1) % tracks.length;
      hElapsed = 0;
      renderHeroMusic();
    });
  }

  var heroDots = Array.prototype.slice.call(document.querySelectorAll(".hdot"));
  heroDots.forEach(function (dot) {
    dot.addEventListener("click", function () {
      heroPinned = true;
      var target = dot.getAttribute("data-hpage");
      hPage = target || "0";
      heroDots.forEach(function (d) {
        var active = d === dot;
        d.classList.toggle("active", active);
        d.setAttribute("aria-pressed", String(active));
      });
      ["0", "1", "2"].forEach(function (idx) {
        var p = $("heroPage" + idx);
        if (p) p.hidden = idx !== target;
      });
      syncHeroStatus();
    });
  });

  renderHeroMusic();

  /* ---------- 5. SECTION 2: 5-TAB WORK ISLAND ---------- */
  var tabSubtitles = {
    musik: "Musik & lirik sinkron",
    sholat: "Jadwal sholat Kemenag offline",
    timer: "Pomodoro & pengatur fokus",
    shelf: "Parkir file sementara",
    tanya: "Tanya Swa langsung di kapsul"
  };

  var tabs = Array.prototype.slice.call(document.querySelectorAll('.wi-tabs [role="tab"]'));
  function selectTab(name, moveFocus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = $("panel-" + t.getAttribute("data-tab"));
      if (panel) panel.hidden = !on;
      if (on && moveFocus) t.focus();
    });
    if ($("wiSubtitle")) $("wiSubtitle").textContent = tabSubtitles[name] || "";
  }

  tabs.forEach(function (t, idx) {
    t.addEventListener("click", function () { selectTab(t.getAttribute("data-tab"), false); });
    t.addEventListener("keydown", function (ev) {
      var next = null;
      if (ev.key === "ArrowRight") next = (idx + 1) % tabs.length;
      if (ev.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
      if (ev.key === "Home") next = 0;
      if (ev.key === "End") next = tabs.length - 1;
      if (next !== null) {
        ev.preventDefault();
        selectTab(tabs[next].getAttribute("data-tab"), true);
      }
    });
  });

  /* Tab 1: Musik */
  var mIdx = 2, mPlaying = false, mElapsed = 42;
  function renderWorkMusic() {
    var tr = tracks[mIdx];
    if ($("mTitle")) $("mTitle").textContent = tr.title;
    if ($("mArtist")) $("mArtist").textContent = tr.artist;
    if ($("mProg")) $("mProg").style.width = Math.min(100, (mElapsed / tr.dur) * 100) + "%";
    if ($("mNow")) $("mNow").textContent = fmtSec(mElapsed);
    if ($("mDur")) $("mDur").textContent = fmtSec(tr.dur);
    if ($("mLyric")) $("mLyric").textContent = tr.lyrics[Math.floor(mElapsed / 5) % tr.lyrics.length];
  }
  var PLAY_SVG = '<polygon points="6 4 20 12 6 20 6 4"/>';
  var PAUSE_SVG = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';

  function setWorkPlaying(on) {
    mPlaying = on;
    var btn = $("mPlay"), ico = $("mPlayIcon"), lbl = $("mPlayLabel");
    if (btn) {
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "Jeda lagu" : "Putar lagu");
    }
    if (ico) ico.innerHTML = on ? PAUSE_SVG : PLAY_SVG;
    if (lbl) lbl.textContent = on ? "Jeda" : "Putar";
    else if (btn) btn.textContent = on ? "Jeda" : "Putar";
    if ($("mWave")) $("mWave").classList.toggle("playing", on);
  }
  if ($("mPlay")) $("mPlay").addEventListener("click", function () { setWorkPlaying(!mPlaying); });
  if ($("mPrev")) $("mPrev").addEventListener("click", function () { mIdx = (mIdx - 1 + tracks.length) % tracks.length; mElapsed = 0; renderWorkMusic(); });
  if ($("mNext")) $("mNext").addEventListener("click", function () { mIdx = (mIdx + 1) % tracks.length; mElapsed = 0; renderWorkMusic(); });
  renderWorkMusic();

  setInterval(function () {
    if (hPlaying && heroIsland && heroIsland.getAttribute("data-open") === "true") {
      hElapsed += 1;
      if (hElapsed >= tracks[hTrackIdx].dur) {
        hTrackIdx = (hTrackIdx + 1) % tracks.length;
        hElapsed = 0;
      }
      renderHeroMusic();
    }
    if (mPlaying) {
      mElapsed += 1;
      if (mElapsed >= tracks[mIdx].dur) {
        mIdx = (mIdx + 1) % tracks.length;
        mElapsed = 0;
      }
      renderWorkMusic();
    }
  }, 1000);

  /* Tab 2: Sholat */
  var cities = {
    jakarta:  { lat: -6.2088, lon: 106.8456, tz: 7, label: "Jakarta" },
    bandung:  { lat: -6.9175, lon: 107.6191, tz: 7, label: "Bandung" },
    surabaya: { lat: -7.2575, lon: 112.7521, tz: 7, label: "Surabaya" },
    medan:    { lat: 3.5952,  lon: 98.6722,  tz: 7, label: "Medan" },
    makassar: { lat: -5.1477, lon: 119.4327, tz: 8, label: "Makassar" },
    jayapura: { lat: -2.5507, lon: 140.7017, tz: 9, label: "Jayapura" }
  };
  var place = cities.jakarta;
  var order = ["Subuh", "Terbit", "Dzuhur", "Ashar", "Maghrib", "Isya"];
  var fardhu = ["Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya"];

  function renderSholat() {
    var n = new Date(Date.now() + place.tz * 3600000);
    var today = computePrayerTimes(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate(), place.lat, place.lon, place.tz);
    var nowMin = n.getUTCHours() * 60 + n.getUTCMinutes() + n.getUTCSeconds() / 60;
    var nextName = null, nextMin = null, addDay = 0;

    for (var i = 0; i < fardhu.length; i++) {
      if (today[fardhu[i]] > nowMin) {
        nextName = fardhu[i];
        nextMin = today[fardhu[i]];
        break;
      }
    }
    if (nextName === null) {
      var tmr = new Date(n.getTime() + 86400000);
      var tt = computePrayerTimes(tmr.getUTCFullYear(), tmr.getUTCMonth() + 1, tmr.getUTCDate(), place.lat, place.lon, place.tz);
      nextName = "Subuh";
      nextMin = tt.Subuh;
      addDay = 1440;
    }

    var timeStr = fmtMinutes(nextMin);
    if ($("nextName")) $("nextName").textContent = nextName + (addDay ? " (besok)" : "");
    if ($("nextTime")) $("nextTime").textContent = timeStr;

    var diffSec = Math.max(0, Math.floor((nextMin + addDay - nowMin) * 60));
    var h = Math.floor(diffSec / 3600), m = Math.floor((diffSec % 3600) / 60), s = diffSec % 60;
    var cdStr = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    if ($("countdown")) $("countdown").textContent = cdStr;

    if ($("heroPrayerSummary")) $("heroPrayerSummary").textContent = nextName + " " + timeStr + " · " + place.label;
    if ($("heroPrayerCountdown")) $("heroPrayerCountdown").textContent = "-" + (h > 0 ? h + "j " : "") + m + "m";

    if ($("jadwalList")) {
      $("jadwalList").innerHTML = order.map(function (k) {
        return '<li' + (k === nextName && !addDay ? ' class="next"' : "") +
               "><small>" + k + "</small><strong>" + fmtMinutes(today[k]) + "</strong></li>";
      }).join("");
    }
  }
  renderSholat();
  setInterval(renderSholat, 1000);
  if ($("citySel")) {
    $("citySel").addEventListener("change", function () {
      if (cities[this.value]) {
        place = cities[this.value];
        renderSholat();
      }
    });
  }

  /* Tab 3: Timer (actually counts down) */
  var presets = [
    { sec: 1500, label: "Fokus Pomodoro", nextBtn: "Ganti 5 mnt" },
    { sec: 300,  label: "Istirahat Singkat", nextBtn: "Ganti 15 dtk" },
    { sec: 15,   label: "Demo Cepat 15 Detik", nextBtn: "Ganti 25 mnt" }
  ];
  var presetIdx = 0;
  var timerTotal = presets[0].sec, timerLeft = timerTotal, timerOn = false;

  function renderTimer() {
    if ($("timerFace")) $("timerFace").textContent = fmtSec(timerLeft);
    if ($("timerBar")) $("timerBar").style.width = ((timerTotal - timerLeft) / timerTotal * 100) + "%";
    var btn = $("timerToggle"), ico = $("timerToggleIcon"), lbl = $("timerToggleLabel");
    var text = timerOn ? "Jeda" : (timerLeft < timerTotal && timerLeft > 0 ? "Lanjut" : "Mulai hitung");
    if (ico) ico.innerHTML = timerOn ? PAUSE_SVG : PLAY_SVG;
    if (lbl) lbl.textContent = text;
    else if (btn) btn.textContent = text;
    if (btn) btn.setAttribute("aria-pressed", String(timerOn));
  }
  if ($("timerToggle")) {
    $("timerToggle").addEventListener("click", function () {
      if (timerLeft <= 0) {
        timerLeft = timerTotal;
        $("timerLabel").textContent = presets[presetIdx].label;
      }
      timerOn = !timerOn;
      renderTimer();
    });
  }
  if ($("timerReset")) {
    $("timerReset").addEventListener("click", function () {
      timerOn = false;
      timerLeft = timerTotal;
      $("timerLabel").textContent = presets[presetIdx].label;
      renderTimer();
    });
  }
  if ($("timerPreset")) {
    $("timerPreset").addEventListener("click", function () {
      presetIdx = (presetIdx + 1) % presets.length;
      timerTotal = presets[presetIdx].sec;
      timerLeft = timerTotal;
      timerOn = false;
      $("timerLabel").textContent = presets[presetIdx].label;
      this.textContent = presets[presetIdx].nextBtn;
      renderTimer();
    });
  }
  setInterval(function () {
    if (!timerOn) return;
    timerLeft -= 1;
    if (timerLeft <= 0) {
      timerLeft = 0;
      timerOn = false;
      if ($("timerLabel")) $("timerLabel").textContent = "Selesai! Swa kasih topi pesta.";
    }
    renderTimer();
  }, 1000);
  renderTimer();

  /* Tab 4: Shelf (drag-over state + simulated drop) */
  var shelfDrop = $("shelfDrop");
  var shelfPrompt = $("shelfPrompt");
  var shelfList = $("shelfList");
  var sampleDrops = [
    { ext: "ZIP", name: "aset-kampanye-q4.zip", size: "3,4 MB" },
    { ext: "JPG", name: "bukti-transfer.jpg", size: "420 KB" },
    { ext: "DOCX", name: "draft-kontrak.docx", size: "185 KB" }
  ];
  var sampleIdx = 0;

  function addShelfItem(ext, name, size) {
    if (!shelfList) return;
    var li = document.createElement("li");
    var b = document.createElement("span");
    b.className = "ext-badge";
    b.textContent = ext;
    var fn = document.createElement("span");
    fn.className = "fname";
    fn.textContent = name;
    var sm = document.createElement("small");
    sm.textContent = size;
    li.appendChild(b);
    li.appendChild(fn);
    li.appendChild(sm);
    shelfList.insertBefore(li, shelfList.firstChild);
    while (shelfList.children.length > 4) {
      shelfList.removeChild(shelfList.lastChild);
    }
  }

  if (shelfDrop) {
    ["dragenter", "dragover"].forEach(function (evName) {
      shelfDrop.addEventListener(evName, function (ev) {
        ev.preventDefault();
        shelfDrop.classList.add("is-dragover");
        if (shelfPrompt) shelfPrompt.textContent = "Lepas sekarang buat parkir di Shelf!";
      });
    });
    ["dragleave", "dragend"].forEach(function (evName) {
      shelfDrop.addEventListener(evName, function () {
        shelfDrop.classList.remove("is-dragover");
        if (shelfPrompt) shelfPrompt.textContent = "Seret file apa aja ke sini buat parkir sementara";
      });
    });
    shelfDrop.addEventListener("drop", function (ev) {
      ev.preventDefault();
      shelfDrop.classList.remove("is-dragover");
      var files = ev.dataTransfer && ev.dataTransfer.files;
      if (files && files.length) {
        var f = files[0];
        var parts = f.name.split(".");
        var ext = (parts.length > 1 ? parts.pop() : "FILE").toUpperCase().slice(0, 4);
        var kb = Math.max(1, Math.round(f.size / 1024));
        addShelfItem(ext, f.name, kb > 1024 ? (kb / 1024).toFixed(1).replace(".", ",") + " MB" : kb + " KB");
      } else {
        var s = sampleDrops[sampleIdx++ % sampleDrops.length];
        addShelfItem(s.ext, s.name, s.size);
      }
      if (shelfPrompt) shelfPrompt.textContent = "Tersimpan sementara di Shelf, siap ditarik keluar!";
    });
  }

  if ($("shelfSimBtn") && shelfDrop) {
    $("shelfSimBtn").addEventListener("click", function () {
      shelfDrop.classList.add("is-dragover");
      if (shelfPrompt) shelfPrompt.textContent = "Menarik file ke kapsul… lepas!";
      setTimeout(function () {
        shelfDrop.classList.remove("is-dragover");
        var s = sampleDrops[sampleIdx++ % sampleDrops.length];
        addShelfItem(s.ext, s.name, s.size);
        if (shelfPrompt) shelfPrompt.textContent = s.name + " mendarat rapi di Shelf.";
      }, 420);
    });
  }

  /* Tab 5: Tanya Swa canned chat */
  var cannedQa = [
    {
      q: "Ringkasin catatan rapat ini dong, Swa.",
      a: "Siap! Intinya: rilis tetap Jumat pagi, Farhan cek QA akhir, dan laporan wajib lampirkan screenshot."
    },
    {
      q: "Bahasa Inggris santainya 'kabari kalau sudah sampai' apa?",
      a: "Bisa pakai: “Let me know once you get there!” atau lebih singkat “Text me when you make it!”"
    },
    {
      q: "Kalau 145 dolar bagi 3 orang jadi berapaan?",
      a: "Per orang sekitar 48,33 USD — kalau kurs ±Rp16.000 berarti kurang lebih Rp773 ribuan per orang."
    }
  ];
  var promptBtns = Array.prototype.slice.call(document.querySelectorAll(".chat-prompts [data-q]"));
  promptBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = cannedQa[parseInt(btn.getAttribute("data-q"), 10)] || cannedQa[0];
      promptBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
      if ($("chatQ")) $("chatQ").textContent = item.q;
      if ($("chatA")) $("chatA").textContent = item.a;
    });
  });

  /* ---------- 6. FAQ Accordion ---------- */
  document.querySelectorAll(".faq-item > button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      if (btn.nextElementSibling) btn.nextElementSibling.hidden = open;
    });
  });
}
