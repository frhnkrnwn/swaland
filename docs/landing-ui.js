"use strict";
/* Swaland landing-ui: interaksi halus saja — nav sheet mobile, dock magnify
   berbasis layout (width/height, bukan transform scale), fab yang sopan. */
(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Nav mobile sheet ---------- */
  var burger = document.getElementById("navBurger");
  var sheet = document.getElementById("navSheet");
  function setSheet(open) {
    sheet.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
  }
  burger.addEventListener("click", function () {
    setSheet(!sheet.classList.contains("open"));
  });
  sheet.addEventListener("click", function (ev) {
    if (ev.target.closest("a")) setSheet(false);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && sheet.classList.contains("open")) {
      setSheet(false); burger.focus();
    }
  });
  document.addEventListener("click", function (ev) {
    if (sheet.classList.contains("open") && !ev.target.closest(".nav")) setSheet(false);
  });

  /* ---------- Dock magnify: width/height layout, baseline bawah terkunci.
     Tile membesar mendorong tetangga lewat layout, tidak pernah tumpang tindih.
     Glyph persen dari tile + grid center = selalu tepat tengah. ---------- */
  var dock = document.getElementById("dock");
  var icons = Array.prototype.slice.call(dock.querySelectorAll(".dock-icon"));
  function baseSize() {
    return parseFloat(getComputedStyle(dock).getPropertyValue("--dock-base")) || 42;
  }
  function magnify(center) {
    var base = baseSize();
    icons.forEach(function (icon, i) {
      var dist = Math.abs(i - center);
      var factor = reduced ? 1 : Math.max(1, 1.5 - dist * 0.24);
      var px = Math.round(base * factor) + "px";
      icon.style.width = px;
      icon.style.height = px;
    });
  }
  function resetDock() {
    icons.forEach(function (icon) { icon.style.width = ""; icon.style.height = ""; });
  }
  icons.forEach(function (icon, i) {
    icon.addEventListener("mouseenter", function () { magnify(i); });
    icon.addEventListener("focus", function () { magnify(i); });
    icon.addEventListener("blur", resetDock);
    icon.addEventListener("click", function () {
      document.getElementById("headSub").textContent = "Dock: " + icon.getAttribute("aria-label");
    });
  });
  dock.addEventListener("mouseleave", resetDock);

  /* ---------- Fab Lapor bug: muncul hanya di tengah halaman.
     Sembunyi saat statistik hero, penutup, atau footer terlihat (tidak
     menimpa teksnya), dan meredup sesaat selama menggulir. ---------- */
  var fab = document.getElementById("bugFab");
  var blocked = new Set();
  var scrollTimer = null, scrolling = false;
  function renderFab() {
    fab.classList.toggle("show", blocked.size === 0 && !scrolling && window.scrollY > 240);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) blocked.add(en.target); else blocked.delete(en.target);
      });
      renderFab();
    }, { threshold: 0.08 });
    [document.querySelector(".stats"), document.getElementById("penutup"),
     document.querySelector("footer")].forEach(function (el) { if (el) io.observe(el); });
  }
  window.addEventListener("scroll", function () {
    scrolling = true; renderFab();
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { scrolling = false; renderFab(); }, 650);
  }, { passive: true });
  renderFab();
})();

document.getElementById('heroSwa')?.addEventListener('click',e=>{e.currentTarget.classList.remove('lompat');void e.currentTarget.offsetWidth;e.currentTarget.classList.add('lompat')});

/* Video promo: autoplay muted hanya bila gerak & data mengizinkan.
   Reduced-motion / hemat data / koneksi lambat = poster diam, user yang putar. */
(function () {
  var video = document.getElementById("promoVideo");
  var btn = document.getElementById("promoSound");
  if (!video || !btn) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var conn = navigator.connection || {};
  var hemat = conn.saveData || /^(slow-2g|2g)$/.test(conn.effectiveType || "");
  if (!reduced && !hemat && "IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { video.play().catch(function () {}); }
        else { video.pause(); }
      });
    }, { threshold: 0.35 });
    vio.observe(video);
  } else {
    btn.textContent = "▶ Putar video";
  }
  btn.addEventListener("click", function () {
    if (video.paused) {
      video.muted = false;
      video.play().catch(function () {});
      btn.textContent = "🔇 Matikan suara";
      btn.setAttribute("aria-pressed", "true");
    } else {
      video.muted = !video.muted;
      btn.textContent = video.muted ? "🔊 Nyalakan suara" : "🔇 Matikan suara";
      btn.setAttribute("aria-pressed", String(!video.muted));
    }
  });
})();
