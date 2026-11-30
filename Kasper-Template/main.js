/* ==========================================================================
   Amer Karim - Kasper Template
   Vanilla JavaScript: navigation, landing slider, portfolio filter and
   search, animated counters, progress bars, scroll reveal and forms.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* 1. Mobile navigation ------------------------------------------------- */
  var navToggle = $("#navToggle");
  var navList = $("#navList");

  if (navToggle && navList) {
    navToggle.addEventListener("click", function () {
      var open = navList.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      navToggle.innerHTML = open
        ? '<i class="fas fa-times" aria-hidden="true"></i>'
        : '<i class="fas fa-bars" aria-hidden="true"></i>';
    });

    navList.addEventListener("click", function (event) {
      if (event.target.closest("a") && navList.classList.contains("is-open")) {
        navList.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navList.classList.contains("is-open")) {
        navList.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.focus();
      }
    });
  }

  /* 2. Header state and scroll spy --------------------------------------- */
  var header = $(".site-header");
  var toTop = $("#toTop");
  var sections = $$("main section[id]");
  var navLinks = $$(".nav-list a");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;

    if (header) header.classList.toggle("is-stuck", y > 60);
    if (toTop) toTop.classList.toggle("is-visible", y > 500);

    var current = "";
    sections.forEach(function (section) {
      if (section.offsetTop - 140 <= y) current = section.id;
    });
    navLinks.forEach(function (link) {
      link.classList.toggle("active", link.getAttribute("href") === "#" + current);
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* 3. Landing background slider ----------------------------------------- */
  var slides = $$(".slide");
  var bullets = $$("#slideBullets button");
  var slideIndex = 0;
  var slideTimer = null;

  function showSlide(index) {
    if (!slides.length) return;
    slideIndex = (index + slides.length) % slides.length;
    slides.forEach(function (slide, i) { slide.classList.toggle("is-active", i === slideIndex); });
    bullets.forEach(function (bullet, i) {
      bullet.classList.toggle("is-active", i === slideIndex);
      bullet.setAttribute("aria-current", i === slideIndex ? "true" : "false");
    });
  }

  function startAutoPlay() {
    if (reduceMotion || slides.length < 2) return;
    stopAutoPlay();
    slideTimer = window.setInterval(function () { showSlide(slideIndex + 1); }, 7000);
  }
  function stopAutoPlay() {
    if (slideTimer) { window.clearInterval(slideTimer); slideTimer = null; }
  }

  var prev = $("#slidePrev");
  var next = $("#slideNext");
  if (prev) prev.addEventListener("click", function () { showSlide(slideIndex - 1); startAutoPlay(); });
  if (next) next.addEventListener("click", function () { showSlide(slideIndex + 1); startAutoPlay(); });
  bullets.forEach(function (bullet, i) {
    bullet.addEventListener("click", function () { showSlide(i); startAutoPlay(); });
  });
  startAutoPlay();

  /* 4. Portfolio filter --------------------------------------------------- */
  var filterButtons = $$("#shuffle button");
  var photos = $$("#photos .photo");
  var emptyNote = $("#photosEmpty");
  var searchInput = $("#siteSearch");
  var activeFilter = "all";

  function applyFilter() {
    var term = searchInput ? searchInput.value.trim().toLowerCase() : "";
    var visible = 0;

    photos.forEach(function (photo) {
      var matchesFilter = activeFilter === "all" || photo.dataset.cat === activeFilter;
      var matchesTerm = !term || photo.textContent.toLowerCase().indexOf(term) !== -1;
      var show = matchesFilter && matchesTerm;
      photo.classList.toggle("is-hidden", !show);
      if (show) visible += 1;
    });

    if (emptyNote) emptyNote.hidden = visible !== 0;
  }

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      filterButtons.forEach(function (other) {
        other.classList.remove("is-active");
        other.setAttribute("aria-pressed", "false");
      });
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      activeFilter = button.dataset.filter;
      applyFilter();
    });
  });

  /* 5. Header search ------------------------------------------------------ */
  var searchToggle = $("#searchToggle");
  var searchField = $("#searchField");

  if (searchToggle && searchField) {
    searchToggle.addEventListener("click", function () {
      var open = searchField.hidden;
      searchField.hidden = !open;
      searchToggle.setAttribute("aria-expanded", String(open));
      if (open && searchInput) searchInput.focus();
      if (!open && searchInput) { searchInput.value = ""; applyFilter(); }
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        applyFilter();
        var target = document.getElementById("portfolio");
        if (target && searchInput.value.length === 1) {
          target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }
      });
    }
  }

  /* 6. Animated counters and progress bars -------------------------------- */
  function animateCount(element) {
    var target = parseInt(element.dataset.count, 10) || 0;
    var duration = 1400;
    var start = null;

    if (reduceMotion) { element.textContent = target.toLocaleString("en-US"); return; }

    function step(timestamp) {
      if (start === null) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = Math.round(target * eased).toLocaleString("en-US");
      if (progress < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  function fillProgress() {
    $$(".skills .prog span").forEach(function (bar) {
      bar.style.width = bar.dataset.progress || "0%";
    });
  }

  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    $$(".reveal").forEach(function (item) { revealObserver.observe(item); });

    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        counterObserver.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    $$(".stats .number").forEach(function (item) { counterObserver.observe(item); });

    var skillsSection = $(".our-skills");
    if (skillsSection) {
      var skillsObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          fillProgress();
          skillsObserver.unobserve(entry.target);
        });
      }, { threshold: 0.25 });
      skillsObserver.observe(skillsSection);
    }
  } else {
    $$(".reveal").forEach(function (item) { item.classList.add("is-in"); });
    $$(".stats .number").forEach(animateCount);
    fillProgress();
  }

  /* 7. Forms -------------------------------------------------------------- */
  function setStatus(node, message, ok) {
    if (!node) return;
    node.textContent = message;
    node.style.color = ok ? "" : "#ffb4b4";
  }

  var subscribeForm = $("#subscribeForm");
  if (subscribeForm) {
    subscribeForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = $("#subEmail");
      var status = $("#subStatus");
      if (!email.value || !email.checkValidity()) {
        setStatus(status, "Please enter a valid email address.", false);
        email.focus();
        return;
      }
      setStatus(status, "Thanks. " + email.value + " is on the list.", true);
      subscribeForm.reset();
    });
  }

  var contactForm = $("#contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = $("#cName");
      var mail = $("#cMail");
      var message = $("#cMessage");
      var status = $("#contactStatus");

      if (!name.value.trim()) { setStatus(status, "Please add your name.", false); name.focus(); return; }
      if (!mail.value || !mail.checkValidity()) { setStatus(status, "Please add a valid email address.", false); mail.focus(); return; }
      if (message.value.trim().length < 5) { setStatus(status, "Please write a short message.", false); message.focus(); return; }

      setStatus(status, "Thanks, " + name.value.trim() + ". This is a demo form, so nothing is sent.", true);
      contactForm.reset();
    });
  }

  /* 8. Footer year -------------------------------------------------------- */
  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
