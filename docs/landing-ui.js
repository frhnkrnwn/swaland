"use strict";
/* Swaland landing-ui: nav mobile sheet, wallpaper strip switcher,
   dock magnify berbasis layout, baris kostum Swa, dan tombol lapor bug. */
(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Nav mobile sheet ---------- */
  var burger = document.getElementById("navBurger");
  var sheet = document.getElementById("navSheet");
  function setSheet(open) {
    if (!burger || !sheet) return;
    sheet.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
  }
  if (burger && sheet) {
    burger.addEventListener("click", function () {
      setSheet(!sheet.classList.contains("open"));
    });
    sheet.addEventListener("click", function (ev) {
      if (ev.target.closest("a")) setSheet(false);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && sheet.classList.contains("open")) {
        setSheet(false);
        burger.focus();
      }
    });
    document.addEventListener("click", function (ev) {
      if (sheet.classList.contains("open") && !ev.target.closest(".nav")) {
        setSheet(false);
      }
    });
  }

  /* ---------- 2. Wallpaper Strip Switcher ---------- */
  var wpBackdrop = document.getElementById("wpBackdrop");
  var wpTag = document.getElementById("wpActiveTag");
  var wpCards = Array.prototype.slice.call(document.querySelectorAll(".wp-card"));
  wpCards.forEach(function (card) {
    card.addEventListener("click", function () {
      wpCards.forEach(function (c) {
        var on = c === card;
        c.classList.toggle("active", on);
        c.setAttribute("aria-pressed", String(on));
      });
      if (!wpBackdrop) return;
      wpBackdrop.className = "wp-backdrop";
      var grad = card.getAttribute("data-grad");
      var img = card.getAttribute("data-img");
      if (grad) {
        wpBackdrop.style.backgroundImage = "";
        wpBackdrop.classList.add(grad);
      } else if (img) {
        wpBackdrop.style.backgroundImage = "url('" + img + "')";
      }
      if (wpTag) {
        wpTag.textContent = card.getAttribute("data-kind") + " · " + card.getAttribute("data-label");
      }
    });
  });

  /* ---------- 3. Dock kaca magnify (width/height layout, baseline terkunci) ---------- */
  var dock = document.getElementById("dock");
  var notchText = document.querySelector(".wp-notch-text");
  if (dock) {
    var icons = Array.prototype.slice.call(dock.querySelectorAll(".dock-icon"));
    var baseSize = function () {
      return parseFloat(getComputedStyle(dock).getPropertyValue("--dock-base")) || 40;
    };
    var magnify = function (center) {
      var base = baseSize();
      icons.forEach(function (icon, i) {
        var dist = Math.abs(i - center);
        var factor = reduced ? 1 : Math.max(1, 1.42 - dist * 0.22);
        var px = Math.round(base * factor) + "px";
        icon.style.width = px;
        icon.style.height = px;
      });
    };
    var resetDock = function () {
      icons.forEach(function (icon) {
        icon.style.width = "";
        icon.style.height = "";
      });
    };
    icons.forEach(function (icon, i) {
      icon.addEventListener("mouseenter", function () { magnify(i); });
      icon.addEventListener("focus", function () { magnify(i); });
      icon.addEventListener("blur", resetDock);
      icon.addEventListener("click", function () {
        if (notchText) notchText.textContent = "Dock · " + icon.getAttribute("aria-label");
      });
    });
    dock.addEventListener("mouseleave", resetDock);
  }

  /* ---------- 4. Swa Costumes Row -> Live Capsule Toast ---------- */
  var toastImg = document.getElementById("toastImg");
  var toastTitle = document.getElementById("toastTitle");
  var toastLine = document.getElementById("toastLine");
  var costumeCards = Array.prototype.slice.call(document.querySelectorAll(".costume-card"));
  costumeCards.forEach(function (card) {
    card.addEventListener("click", function () {
      costumeCards.forEach(function (c) { c.classList.toggle("active", c === card); });
      if (toastImg) toastImg.src = card.getAttribute("data-img");
      if (toastTitle) toastTitle.textContent = card.getAttribute("data-title");
      if (toastLine) toastLine.textContent = card.getAttribute("data-line");
    });
  });

  /* ---------- 5. Floating Lapor Bug Button ---------- */
  var fab = document.getElementById("bugFab");
  if (fab) {
    var blocked = new Set();
    var scrollTimer = null, scrolling = false;
    var renderFab = function () {
      fab.classList.toggle("show", blocked.size === 0 && !scrolling && window.scrollY > 260);
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) blocked.add(en.target);
          else blocked.delete(en.target);
        });
        renderFab();
      }, { threshold: 0.08 });
      [document.getElementById("unduh"), document.querySelector(".site-footer")].forEach(function (el) {
        if (el) io.observe(el);
      });
    }
    window.addEventListener("scroll", function () {
      scrolling = true;
      renderFab();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        scrolling = false;
        renderFab();
      }, 500);
    }, { passive: true });
    renderFab();
  }
})();
