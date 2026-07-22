(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header shadow on scroll + scroll progress bar */
  var header = document.querySelector("header.site");
  var progressEl = document.getElementById("scrollProgress");
  function onScroll() {
    header.style.boxShadow = window.scrollY > 8 ? "0 4px 20px rgba(0,0,0,0.25)" : "none";
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progressEl.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var toggle = document.getElementById("navToggle");
  var drawer = document.getElementById("mobileDrawer");
  var scrim = document.getElementById("scrim");
  var closeBtn = document.getElementById("drawerClose");
  function openDrawer() { drawer.classList.add("open"); scrim.classList.add("open"); toggle.setAttribute("aria-expanded", "true"); }
  function closeDrawer() { drawer.classList.remove("open"); scrim.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
  toggle.addEventListener("click", function () { drawer.classList.contains("open") ? closeDrawer() : openDrawer(); });
  closeBtn.addEventListener("click", closeDrawer);
  scrim.addEventListener("click", closeDrawer);
  drawer.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeDrawer); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDrawer(); });

  /* Animated counters */
  var counters = document.querySelectorAll("[data-count]");
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reduceMotion) { el.textContent = target.toLocaleString("fr-FR"); return; }
    var startTime = null, duration = 1200;
    function step(ts) {
      if (!startTime) startTime = ts;
      var progress = Math.min((ts - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString("fr-FR");
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var countersDone = false;
  if ("IntersectionObserver" in window) {
    var statsObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !countersDone) {
          counters.forEach(animateCount); countersDone = true; obs.disconnect();
        }
      });
    }, { threshold: 0.5 });
    var statsSection = document.querySelector(".stats");
    if (statsSection) statsObserver.observe(statsSection);

    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el) { revealObserver.observe(el); });
  } else {
    counters.forEach(animateCount);
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* Testimonials carousel */
  var slides = Array.prototype.slice.call(document.querySelectorAll(".testi-slide"));
  var controls = document.getElementById("testiControls");
  var current = 0;
  slides.forEach(function (_, i) {
    var dot = document.createElement("button");
    dot.className = "testi-dot";
    dot.setAttribute("aria-label", "Témoignage " + (i + 1));
    dot.setAttribute("aria-current", i === 0 ? "true" : "false");
    dot.addEventListener("click", function () { goTo(i); });
    controls.appendChild(dot);
  });
  var dots = Array.prototype.slice.call(controls.children);
  function goTo(i) {
    slides[current].classList.remove("active"); dots[current].setAttribute("aria-current", "false");
    current = i;
    slides[current].classList.add("active"); dots[current].setAttribute("aria-current", "true");
  }
  var autoplay;
  function startAutoplay() { if (reduceMotion) return; autoplay = setInterval(function () { goTo((current + 1) % slides.length); }, 6000); }
  function stopAutoplay() { clearInterval(autoplay); }
  startAutoplay();
  var testiTrack = document.getElementById("testiTrack");
  testiTrack.addEventListener("mouseenter", stopAutoplay);
  testiTrack.addEventListener("mouseleave", startAutoplay);

  /* ---- Router (hash-based, simulates real pages) ---- */
  var routeToPageId = {
    "/": "page-home",
    "/services/transport-routier": "page-service-transport",
    "/services/entreposage-logistique": "page-service-entreposage",
    "/services/manutention": "page-service-manutention",
    "/devis": "page-devis"
  };
  var routeTitles = {
    "/": "LOGIRAZ — Transport, Entreposage & Manutention",
    "/services/transport-routier": "Transport Routier de Marchandises | LOGIRAZ",
    "/services/entreposage-logistique": "Entreposage & Logistique | LOGIRAZ",
    "/services/manutention": "Manutention | LOGIRAZ",
    "/devis": "Demande de Devis Gratuit | LOGIRAZ"
  };
  var currentActivePage = null;
  function activatePage(id) {
    if (currentActivePage === id) return;
    document.querySelectorAll(".page").forEach(function (p) { p.classList.remove("active", "page-enter"); });
    var el = document.getElementById(id);
    el.classList.add("active");
    void el.offsetWidth;
    if (!reduceMotion) el.classList.add("page-enter");
    currentActivePage = id;
  }
  function currentHash() { return location.hash.slice(1) || "/"; }
  function route() {
    var hash = currentHash();
    closeDrawer();
    if (hash.charAt(0) === "/") {
      var pageId = routeToPageId[hash] || "page-home";
      activatePage(pageId);
      document.title = routeTitles[hash] || "LOGIRAZ";
      window.scrollTo({ top: 0, behavior: "auto" });
      if (pageId === "page-devis") resetDevisForm();
    } else {
      activatePage("page-home");
      requestAnimationFrame(function () {
        var el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
    }
    requestAnimationFrame(onScroll);
  }
  window.addEventListener("hashchange", route);
  route();

  /* ---- Devis multi-step form ---- */
  var devisForm = document.getElementById("devisForm");
  var devisSteps = Array.prototype.slice.call(devisForm.querySelectorAll(".devis-step"));
  var devisPrev = document.getElementById("devisPrev");
  var devisNext = document.getElementById("devisNext");
  var devisSubmit = document.getElementById("devisSubmit");
  var devisProgressBar = document.getElementById("devisProgressBar");
  var devisStepLabel = document.getElementById("devisStepLabel");
  var devisSuccess = document.getElementById("devisSuccess");
  var devisCurrent = 0;

  function prestationValue() {
    var checked = devisForm.querySelector('input[name="prestation"]:checked');
    return checked ? checked.value : null;
  }
  function updateConditionalStep2() {
    var val = prestationValue();
    var tm = devisForm.querySelector(".devis-step-transport-manut");
    var wh = devisForm.querySelector(".devis-step-entreposage");
    if (val === "entreposage") { tm.style.display = "none"; wh.style.display = "block"; }
    else { tm.style.display = "block"; wh.style.display = "none"; }
  }
  function showDevisStep(i) {
    devisSteps.forEach(function (s, idx) { s.classList.toggle("active", idx === i); });
    devisProgressBar.style.width = ((i + 1) / devisSteps.length * 100) + "%";
    devisStepLabel.textContent = "Étape " + (i + 1) + "/" + devisSteps.length;
    devisPrev.disabled = i === 0;
    devisNext.style.display = i === devisSteps.length - 1 ? "none" : "inline-flex";
    devisSubmit.style.display = i === devisSteps.length - 1 ? "inline-flex" : "none";
    if (i === 1) updateConditionalStep2();
    devisCurrent = i;
  }
  function validateDevisStep(i) {
    var step = devisSteps[i];
    var inputs = step.querySelectorAll("input, select");
    for (var j = 0; j < inputs.length; j++) {
      var el = inputs[j];
      if (el.offsetParent === null) continue;
      if (el.hasAttribute("required") && !el.checkValidity()) { el.reportValidity(); return false; }
    }
    return true;
  }
  devisNext.addEventListener("click", function () {
    if (!validateDevisStep(devisCurrent)) return;
    if (devisCurrent < devisSteps.length - 1) showDevisStep(devisCurrent + 1);
  });
  devisPrev.addEventListener("click", function () { if (devisCurrent > 0) showDevisStep(devisCurrent - 1); });
  devisForm.addEventListener("change", function (e) {
    if (e.target.name === "prestation") updateConditionalStep2();
    if (e.target.type === "radio") {
      devisForm.querySelectorAll(".choice-card").forEach(function (c) { c.classList.remove("is-checked"); });
      e.target.closest(".choice-card").classList.add("is-checked");
    }
  });
  devisForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validateDevisStep(devisCurrent)) return;
    devisForm.style.display = "none";
    devisForm.previousElementSibling.style.display = "none";
    document.querySelector(".devis-progress").style.display = "none";
    devisSuccess.classList.add("active");
  });
  function resetDevisForm() {
    devisForm.reset();
    devisForm.style.display = "";
    document.querySelector(".devis-progress").style.display = "";
    devisStepLabel.style.display = "";
    devisSuccess.classList.remove("active");
    devisForm.querySelectorAll(".choice-card").forEach(function (c) { c.classList.remove("is-checked"); });
    showDevisStep(0);
  }
  showDevisStep(0);
})();
