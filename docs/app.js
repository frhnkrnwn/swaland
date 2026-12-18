"use strict";
/* Swaland — demo interaktif + kalkulasi jadwal sholat.
   Kriteria Kemenag: Subuh 20 derajat, Isya 18 derajat, Ashar faktor bayangan 1,
   ihtiyath +2 menit (Terbit -2 menit). Dihitung lokal, tanpa internet. */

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
/* Mengembalikan menit-dari-tengah-malam waktu lokal kota untuk tiap waktu sholat. */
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
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Jam live ---------- */
  function tickClock() {
    var now = new Date();
    var s = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":");
    $("liveClock").textContent = s;
    $("dockClock").textContent = s;
  }
  tickClock(); setInterval(tickClock, 10000);

  /* ---------- Island ciut / lebar ---------- */
  var island = $("island"), toggle = $("islandToggle");
  toggle.addEventListener("click", function () {
    var collapsed = island.classList.toggle("collapsed");
    toggle.setAttribute("aria-expanded", String(!collapsed));
    $("headSub").textContent = collapsed ? "Klik untuk membuka lagi" : headSubs[currentTab];
  });

  /* ---------- Tab ---------- */
  var headSubs = {
    musik: "Sedang diputar", sholat: "Jadwal hari ini",
    timer: "Sesi fokus", shelf: "File & clipboard"
  };
  var currentTab = "musik";
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(name, focus) {
    currentTab = name;
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      $("panel-" + t.getAttribute("data-tab")).hidden = !on;
      if (on && focus) t.focus();
    });
    if (!island.classList.contains("collapsed")) $("headSub").textContent = headSubs[name];
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t.getAttribute("data-tab")); });
    t.addEventListener("keydown", function (ev) {
      var j = null;
      if (ev.key === "ArrowRight") j = (i + 1) % tabs.length;
      if (ev.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
      if (j !== null) { ev.preventDefault(); selectTab(tabs[j].getAttribute("data-tab"), true); }
    });
  });

  /* ---------- Musik mock ---------- */
  var tracks = [
    { title: "Lagu Favoritmu", artist: "Artis Kesayangan · dari pemutar musikmu", dur: 204,
      lyrics: ["“Baris lirik berjalan sinkron di sini…”", "“Mengikuti irama lagu yang kamu putar…”", "“Tanpa membuka jendela lain…”", "“Karaoke kecil di atas layarmu…”"] },
    { title: "Senja di Kota", artist: "Grup Indie · dari pemutar musikmu", dur: 187,
      lyrics: ["“Langit berubah jingga perlahan…”", "“Kita pulang membawa cerita…”", "“Lampu kota mulai menyala…”", "“Dan lagu ini tetap menemani…”"] },
    { title: "Pagi yang Tenang", artist: "Penyanyi Solo · dari pemutar musikmu", dur: 223,
      lyrics: ["“Embun masih di ujung daun…”", "“Hari baru mulai menyapa…”", "“Langkah kecil, hati lapang…”", "“Semua akan baik-baik saja…”"] }
  ];
  var trackIdx = 0, playing = false, elapsed = 42;
  function fmtSec(s) { return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
  function renderTrack() {
    var tr = tracks[trackIdx];
    document.querySelector(".track-meta strong").textContent = tr.title;
    document.querySelector(".track-meta small").textContent = tr.artist;
    $("progBar").style.width = (elapsed / tr.dur * 100) + "%";
    $("timeNow").textContent = fmtSec(elapsed);
    document.querySelector(".times span:last-child").textContent = fmtSec(tr.dur);
    $("lyricLine").textContent = tr.lyrics[Math.floor(elapsed / 6) % tr.lyrics.length];
  }
  function setPlaying(on) {
    playing = on;
    $("btnPlay").textContent = on ? "⏸" : "▶";
    $("btnPlay").setAttribute("aria-label", on ? "Jeda" : "Putar");
    $("btnPlay").setAttribute("aria-pressed", String(on));
  }
  $("btnPlay").addEventListener("click", function () { setPlaying(!playing); });
  $("btnNext").addEventListener("click", function () { trackIdx = (trackIdx + 1) % tracks.length; elapsed = 0; renderTrack(); });
  $("btnPrev").addEventListener("click", function () { trackIdx = (trackIdx - 1 + tracks.length) % tracks.length; elapsed = 0; renderTrack(); });
  setInterval(function () {
    if (!playing) return;
    elapsed += 1;
    if (elapsed >= tracks[trackIdx].dur) { trackIdx = (trackIdx + 1) % tracks.length; elapsed = 0; }
    renderTrack();
  }, 1000);
  renderTrack();

  /* ---------- Sholat: jadwal + hitung mundur ---------- */
  var cities = {
    jakarta:  { lat: -6.2088, lon: 106.8456, tz: 7 },
    bandung:  { lat: -6.9175, lon: 107.6191, tz: 7 },
    surabaya: { lat: -7.2575, lon: 112.7521, tz: 7 },
    medan:    { lat: 3.5952,  lon: 98.6722,  tz: 7 },
    makassar: { lat: -5.1477, lon: 119.4327, tz: 8 },
    jayapura: { lat: -2.5507, lon: 140.7017, tz: 9 }
  };
  var place = cities.jakarta;
  var order = ["Subuh", "Terbit", "Dzuhur", "Ashar", "Maghrib", "Isya"];
  var mainOrder = ["Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya"];
  function cityNow() { return new Date(Date.now() + place.tz * 3600000); }
  function renderSholat() {
    var n = cityNow();
    var today = computePrayerTimes(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate(), place.lat, place.lon, place.tz);
    var nowMin = n.getUTCHours() * 60 + n.getUTCMinutes() + n.getUTCSeconds() / 60;
    var nextName = null, nextMin = null;
    for (var i = 0; i < mainOrder.length; i++) {
      if (today[mainOrder[i]] > nowMin) { nextName = mainOrder[i]; nextMin = today[mainOrder[i]]; break; }
    }
    var addDay = 0;
    if (nextName === null) {
      var tmr = new Date(n.getTime() + 86400000);
      var tt = computePrayerTimes(tmr.getUTCFullYear(), tmr.getUTCMonth() + 1, tmr.getUTCDate(), place.lat, place.lon, place.tz);
      nextName = "Subuh"; nextMin = tt.Subuh; addDay = 1440;
    }
    $("nextName").textContent = nextName + (addDay ? " (besok)" : "");
    $("nextTime").textContent = fmtMinutes(nextMin);
    var diffSec = Math.max(0, Math.floor((nextMin + addDay - nowMin) * 60));
    var h = Math.floor(diffSec / 3600), m = Math.floor(diffSec % 3600 / 60), s = diffSec % 60;
    $("countdown").textContent = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    $("jadwalList").innerHTML = order.map(function (k) {
      return '<li' + (k === nextName && !addDay ? ' class="next"' : "") + "><small>" + k +
             "</small><strong>" + fmtMinutes(today[k]) + "</strong></li>";
    }).join("");
  }
  renderSholat(); setInterval(renderSholat, 1000);
  $("citySel").addEventListener("change", function () {
    var v = this.value;
    $("manualRow").hidden = v !== "manual";
    if (v !== "manual") { place = cities[v]; renderSholat(); }
  });
  $("applyManual").addEventListener("click", function () {
    var lat = parseFloat($("latIn").value), lon = parseFloat($("lonIn").value);
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      $("headSub").textContent = "Lat/lon tidak valid, cek lagi ya";
      return;
    }
    place = { lat: lat, lon: lon, tz: parseInt($("tzSel").value, 10) };
    renderSholat();
  });

  /* ---------- Timer / Pomodoro ---------- */
  var timerTotal = 25 * 60, timerLeft = timerTotal, timerOn = false;
  function renderTimer() {
    $("timerFace").textContent = fmtSec(timerLeft);
    $("timerBar").style.width = ((timerTotal - timerLeft) / timerTotal * 100) + "%";
    $("timerToggle").textContent = timerOn ? "Jeda" : (timerLeft < timerTotal && timerLeft > 0 ? "Lanjut" : "Mulai fokus");
    $("timerToggle").setAttribute("aria-pressed", String(timerOn));
  }
  $("timerToggle").addEventListener("click", function () {
    if (timerLeft <= 0) timerLeft = timerTotal;
    timerOn = !timerOn; renderTimer();
  });
  $("timerReset").addEventListener("click", function () { timerOn = false; timerLeft = timerTotal; $("timerLabel").textContent = timerTotal === 1500 ? "Fokus Pomodoro" : "Istirahat singkat"; renderTimer(); });
  $("timerMode").addEventListener("click", function () {
    timerTotal = timerTotal === 1500 ? 300 : 1500;
    timerLeft = timerTotal; timerOn = false;
    this.textContent = timerTotal === 1500 ? "5′" : "25′";
    $("timerLabel").textContent = timerTotal === 1500 ? "Fokus Pomodoro" : "Istirahat singkat";
    renderTimer();
  });
  setInterval(function () {
    if (!timerOn) return;
    timerLeft -= 1;
    if (timerLeft <= 0) { timerLeft = 0; timerOn = false; $("timerLabel").textContent = "Selesai! Kerja bagus"; }
    renderTimer();
  }, 1000);
  renderTimer();

  /* ---------- Shelf / clipboard mock ---------- */
  var clips = [
    "“Teks yang kamu salin muncul di sini, siap ditempel lagi.”",
    "“https://contoh tautan yang baru disalin…”",
    "“Catatan rapat: kirim laporan sebelum Jumat.”",
    "“Alamat tujuan pengiriman paket…”"
  ];
  var clipIdx = 0;
  $("clipBtn").addEventListener("click", function () {
    clipIdx = (clipIdx + 1) % clips.length;
    $("clipText").textContent = clips[clipIdx];
  });

  /* ---------- Skala island 75–130% ---------- */
  $("scaleRange").addEventListener("input", function () {
    var v = parseInt(this.value, 10);
    $("scaleVal").textContent = v + "%";
    island.style.width = "min(" + Math.round(520 * v / 100) + "px, 100%)";
    island.style.fontSize = (v / 100) + "rem";
  });

  /* ---------- Dock magnify ---------- */
  var dockIcons = Array.prototype.slice.call(document.querySelectorAll(".dock-icon"));
  function magnify(center) {
    dockIcons.forEach(function (icon, i) {
      var dist = Math.abs(i - center);
      var scale = reduced ? 1 : Math.max(1, 1.45 - dist * 0.22);
      icon.style.transform = "scale(" + scale + ") translateY(" + (-(scale - 1) * 14) + "px)";
    });
  }
  dockIcons.forEach(function (icon, i) {
    icon.addEventListener("mouseenter", function () { magnify(i); });
    icon.addEventListener("focus", function () { magnify(i); });
    icon.addEventListener("click", function () { $("headSub").textContent = "Dock: " + icon.getAttribute("aria-label"); });
  });
  $("dock").addEventListener("mouseleave", function () {
    dockIcons.forEach(function (icon) { icon.style.transform = ""; });
  });

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq-item > button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      btn.nextElementSibling.hidden = open;
    });
  });

  /* ---------- Animasi muncul saat gulir ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  var vEl = document.getElementById("versiUnduhan");
  if (vEl && window.fetch) {
    fetch("https://api.github.com/repos/frhnkrnwn/swaland/releases")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rel) {
        if (!rel || !rel.length) return;
        var total = 0;
        rel.forEach(function (x) { (x.assets || []).forEach(function (a) { total += a.download_count || 0; }); });
        vEl.textContent = "Swaland " + rel[0].tag_name + " \u00b7 " + total.toLocaleString("id-ID") + " unduhan \u00b7 Windows 10/11 64-bit";
      }).catch(function () {});
  }
}
