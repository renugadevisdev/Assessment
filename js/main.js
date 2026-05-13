/**
 * Mangalam HDPE — vanilla JS: sticky header, carousels + hover zoom, accordion, tabs, mobile nav
 */
(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sticky header (after first fold, show on scroll down, hide on scroll up) ---------- */
  var headerSticky = document.getElementById("headerSticky");
  var heroFold = document.getElementById("heroFold");
  var lastY = window.scrollY || 0;
  var ticking = false;
  var foldBottom = 0;

  function measureFold() {
    if (!heroFold) return;
    var rect = heroFold.getBoundingClientRect();
    foldBottom = window.scrollY + rect.bottom;
  }

  function updateSticky() {
    var y = window.scrollY || 0;
    var delta = y - lastY;
    var pastFold = y > foldBottom - 80;

    if (headerSticky && heroFold) {
      if (pastFold && delta > 2) {
        headerSticky.classList.add("is-visible");
        document.body.classList.add("is-sticky-active");
      } else if (delta < -2 || !pastFold) {
        headerSticky.classList.remove("is-visible");
        document.body.classList.remove("is-sticky-active");
      }
    }

    lastY = y;
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(updateSticky);
      ticking = true;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    measureFold();
    onScroll();
  });
  measureFold();
  updateSticky();

  /* ---------- Mobile navigation ---------- */
  var navToggles = document.querySelectorAll("[data-nav-toggle]");
  var mobileNav = document.getElementById("mobileNav");

  function setNavExpanded(expanded) {
    navToggles.forEach(function (btn) {
      btn.setAttribute("aria-expanded", expanded ? "true" : "false");
    });
  }

  function closeMobileNav() {
    if (!mobileNav) return;
    mobileNav.hidden = true;
    setNavExpanded(false);
  }

  if (navToggles.length && mobileNav) {
    navToggles.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        setNavExpanded(!open);
        mobileNav.hidden = open;
      });
    });
    mobileNav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") closeMobileNav();
    });
  }

  /* ---------- Carousels + circular zoom preview ---------- */
  var ZOOM_SCALE = 2.2;

  function initCarousel(root) {
    var slides = root.querySelectorAll(".carousel__slide");
    var thumbs = root.querySelectorAll(".carousel__thumb");
    var zoomHost = root.querySelector(".carousel__zoom-host");
    var zoomPreview = root.querySelector("[data-zoom-preview]");
    var index = 0;

    function setActive(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, j) {
        s.classList.toggle("active", j === index);
      });
      thumbs.forEach(function (t, j) {
        t.classList.toggle("active", j === index);
        t.setAttribute("aria-selected", j === index ? "true" : "false");
      });
    }

    var prev = root.querySelector(".carousel__arrow--prev");
    var next = root.querySelector(".carousel__arrow--next");

    function go(delta) {
      setActive(index + delta);
    }

    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });

    thumbs.forEach(function (thumb, j) {
      thumb.addEventListener("click", function () { setActive(j); });
    });

    if (zoomHost && zoomPreview && !prefersReducedMotion && window.matchMedia("(hover: hover)").matches) {
      var imgEl = function () {
        return zoomHost.querySelector(".carousel__slide.active .carousel__img");
      };

      function onEnter() {
        zoomHost.classList.add("is-zooming");
      }

      function onLeave() {
        zoomHost.classList.remove("is-zooming");
      }

      function onMove(e) {
        var img = imgEl();
        if (!img || !img.complete) return;
        var rect = zoomHost.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var nx = Math.max(0, Math.min(1, x / rect.width));
        var ny = Math.max(0, Math.min(1, y / rect.height));
        var lens = 70;
        zoomPreview.style.left = x - lens + "px";
        zoomPreview.style.top = y - lens + "px";
        var bpX = nx * 100;
        var bpY = ny * 100;
        zoomPreview.style.backgroundImage = "url(" + JSON.stringify(img.currentSrc || img.src) + ")";
        zoomPreview.style.backgroundSize = rect.width * ZOOM_SCALE + "px " + rect.height * ZOOM_SCALE + "px";
        zoomPreview.style.backgroundPosition = bpX + "% " + bpY + "%";
      }

      zoomHost.addEventListener("mouseenter", onEnter);
      zoomHost.addEventListener("mouseleave", onLeave);
      zoomHost.addEventListener("mousemove", onMove);
    }
  }

  document.querySelectorAll("[data-carousel]").forEach(initCarousel);

  /* ---------- Applications: arrow-driven carousel (no scrollbar) ---------- */
  function initApplicationsCarousel() {
    var nav = document.querySelector("[data-applications-nav]");
    var viewport = document.getElementById("applicationsViewport");
    var track = document.getElementById("applicationsTrack");
    if (!nav || !viewport || !track) return;

    var prev = nav.querySelector('[data-app-dir="-1"]');
    var next = nav.querySelector('[data-app-dir="1"]');
    var cards = Array.prototype.slice.call(track.querySelectorAll(".app-card"));
    if (!cards.length) return;

    var GAP = 16;
    var idx = 0;

    function visibleCount() {
      var w = window.innerWidth;
      if (w < 640) return 1;
      if (w < 1024) return 2;
      return 3;
    }

    function cardWidthPx() {
      var v = visibleCount();
      var vw = viewport.clientWidth;
      return (vw - GAP * (v - 1)) / v;
    }

    function maxIndex() {
      return Math.max(0, cards.length - visibleCount());
    }

    function applySizes() {
      var v = visibleCount();
      var w = cardWidthPx();
      cards.forEach(function (c) {
        c.style.flex = "0 0 " + w + "px";
        c.style.width = w + "px";
      });
    }

    function setTransform() {
      var w = cardWidthPx();
      var m = maxIndex();
      if (idx > m) idx = m;
      track.style.transform = "translateX(-" + idx * (w + GAP) + "px)";
      var atStart = idx <= 0;
      var atEnd = idx >= m;
      if (prev) {
        prev.disabled = atStart;
        prev.setAttribute("aria-disabled", atStart ? "true" : "false");
      }
      if (next) {
        next.disabled = atEnd;
        next.setAttribute("aria-disabled", atEnd ? "true" : "false");
      }
    }

    function layout() {
      applySizes();
      setTransform();
    }

    function step(dir) {
      var m = maxIndex();
      if (dir < 0 && idx > 0) idx -= 1;
      else if (dir > 0 && idx < m) idx += 1;
      setTransform();
    }

    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 100);
    });

    layout();
  }

  initApplicationsCarousel();

  /* ---------- Testimonials: arrow carousel (no scrollbar) ---------- */
  function initTestimonialsCarousel() {
    var nav = document.querySelector("[data-testimonials-nav]");
    var viewport = document.getElementById("testimonialsViewport");
    var track = document.getElementById("testimonialsTrack");
    if (!nav || !viewport || !track) return;

    var prev = nav.querySelector('[data-test-dir="-1"]');
    var next = nav.querySelector('[data-test-dir="1"]');
    var cards = Array.prototype.slice.call(track.querySelectorAll(".testimonial-card"));
    if (!cards.length) return;

    var GAP = 16;
    var idx = 0;

    function visibleCount() {
      var w = window.innerWidth;
      if (w < 640) return 1;
      if (w < 1024) return 2;
      return 3;
    }

    function cardWidthPx() {
      var v = visibleCount();
      var vw = viewport.clientWidth;
      return (vw - GAP * (v - 1)) / v;
    }

    function maxIndex() {
      return Math.max(0, cards.length - visibleCount());
    }

    function applySizes() {
      var w = cardWidthPx();
      cards.forEach(function (c) {
        c.style.flex = "0 0 " + w + "px";
        c.style.width = w + "px";
      });
    }

    function setTransform() {
      var w = cardWidthPx();
      var m = maxIndex();
      if (idx > m) idx = m;
      track.style.transform = "translateX(-" + idx * (w + GAP) + "px)";
      var atStart = idx <= 0;
      var atEnd = idx >= m;
      if (prev) {
        prev.disabled = atStart;
        prev.setAttribute("aria-disabled", atStart ? "true" : "false");
      }
      if (next) {
        next.disabled = atEnd;
        next.setAttribute("aria-disabled", atEnd ? "true" : "false");
      }
    }

    function layout() {
      applySizes();
      setTransform();
    }

    function step(dir) {
      var m = maxIndex();
      if (dir < 0 && idx > 0) idx -= 1;
      else if (dir > 0 && idx < m) idx += 1;
      setTransform();
    }

    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 100);
    });

    layout();
  }

  initTestimonialsCarousel();

  /* ---------- FAQ accordion ---------- */
  var accordion = document.querySelector("[data-accordion]");
  if (accordion) {
    accordion.querySelectorAll(".accordion__item").forEach(function (item) {
      var trigger = item.querySelector(".accordion__trigger");
      var panel = item.querySelector(".accordion__panel");
      if (!trigger || !panel) return;

      trigger.addEventListener("click", function () {
        var open = item.classList.contains("is-open");
        accordion.querySelectorAll(".accordion__item").forEach(function (other) {
          var t = other.querySelector(".accordion__trigger");
          var p = other.querySelector(".accordion__panel");
          other.classList.remove("is-open");
          if (t) t.setAttribute("aria-expanded", "false");
          if (p) p.hidden = true;
        });
        if (!open) {
          item.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
          panel.hidden = false;
        }
      });
    });
  }

  /* ---------- Manufacturing process tabs ---------- */
  var PROCESS_STEP_PHOTO = "assets/process-main.png";

  var processData = [
    {
      title: "High-Grade Raw Material Selection",
      desc: "We source PE100-grade resin with optimal molecular weight distribution for long-term pressure performance and durability.",
      bullets: ["PE100 grade material", "Optimal molecular weight distribution"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Workers on deck handling industrial netting and equipment" },
        { src: PROCESS_STEP_PHOTO, alt: "Marine deck operations with safety gear" }
      ]
    },
    {
      title: "Precision Extrusion",
      desc: "State-of-the-art extrusion lines maintain tight tolerances on wall thickness and ovality for reliable fusion joints.",
      bullets: ["Single-screw and barrier screw options", "Melt temperature monitoring", "Inline gauging"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Extrusion and pipe manufacturing" },
        { src: PROCESS_STEP_PHOTO, alt: "Industrial production line" }
      ]
    },
    {
      title: "Controlled Cooling",
      desc: "Calibrated cooling zones reduce residual stress and preserve mechanical properties through the pipe wall.",
      bullets: ["Spray and immersion cooling", "Graduated temperature profiling", "Diameter stabilization"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Cooling and material handling" },
        { src: PROCESS_STEP_PHOTO, alt: "Production floor overview" }
      ]
    },
    {
      title: "Vacuum Sizing",
      desc: "Vacuum sizing tanks ensure accurate outer diameter and roundness before marking and cutting.",
      bullets: ["Vacuum calibration sleeves", "Closed-loop sizing control", "Consistent OD across batches"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Sizing and quality on the line" },
        { src: PROCESS_STEP_PHOTO, alt: "Equipment and crew at work" }
      ]
    },
    {
      title: "Quality Control",
      desc: "Destructive and non-destructive tests validate dimensions, melt flow, and long-term hydrostatic strength.",
      bullets: ["Hydrostatic pressure testing", "Dimension audits", "Documentation per standards"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Quality inspection" },
        { src: PROCESS_STEP_PHOTO, alt: "Industrial operations" }
      ]
    },
    {
      title: "Laser Marking",
      desc: "Durable markings include manufacturer, standard, dimension, and production traceability codes.",
      bullets: ["High-contrast laser marking", "Batch and line identification", "Compliance labeling"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Marking and traceability" },
        { src: PROCESS_STEP_PHOTO, alt: "Manufacturing environment" }
      ]
    },
    {
      title: "Precision Cutting",
      desc: "Automatic cutting to length with square ends supports efficient coupling and field installation.",
      bullets: ["Length accuracy", "Chamfer options", "Coil and stick formats"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Cutting and finishing" },
        { src: PROCESS_STEP_PHOTO, alt: "Deck operations" }
      ]
    },
    {
      title: "Protective Packaging",
      desc: "Packaging protects pipe surfaces during transport and storage in harsh site conditions.",
      bullets: ["End caps and wrapping", "Palletized coils", "Export-ready bundling"],
      images: [
        { src: PROCESS_STEP_PHOTO, alt: "Packaging and logistics" },
        { src: PROCESS_STEP_PHOTO, alt: "Industrial marine operations" }
      ]
    }
  ];

  var processTabs = document.querySelectorAll(".process-tab");
  var panelTitle = document.getElementById("processPanelTitle");
  var panelDesc = document.getElementById("processPanelDesc");
  var panelList = document.getElementById("processPanelList");
  var processCarouselEl = document.querySelector(".carousel--process");

  function renderProcess(stepIndex) {
    var d = processData[stepIndex];
    if (!d || !panelTitle || !panelDesc || !panelList) return;
    panelTitle.textContent = d.title;
    panelDesc.textContent = d.desc;
    panelList.innerHTML = "";
    d.bullets.forEach(function (b) {
      var li = document.createElement("li");
      li.textContent = b;
      panelList.appendChild(li);
    });

    if (processCarouselEl && d.images && d.images.length) {
      var slides = processCarouselEl.querySelectorAll(".carousel__slide");
      var imgs = processCarouselEl.querySelectorAll(".carousel__slide .carousel__img");
      d.images.forEach(function (imgData, j) {
        if (imgs[j]) {
          imgs[j].src = imgData.src;
          imgs[j].alt = imgData.alt || "";
        }
      });
      slides.forEach(function (slide, j) {
        slide.classList.toggle("active", j === 0);
      });
    }
  }

  processTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var step = parseInt(tab.getAttribute("data-step"), 10);
      processTabs.forEach(function (t) {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      renderProcess(step);
    });
  });

  /* ---------- Forms (demo) ---------- */
  function handleForm(id, message) {
    var form = document.getElementById(id);
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      window.alert(message);
    });
  }

  handleForm("catalogueForm", "Thank you — we will email the catalogue shortly.");
  handleForm("contactForm", "Thank you — our team will contact you soon.");
})();
