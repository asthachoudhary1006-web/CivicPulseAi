/* ==========================================================================
   CivicPulse AI - Home Page Interactions
   Handles:
   1. Smooth scroll-reveal animations for page sections
   2. Friendly toast messages for upcoming-phase buttons (no broken 404 links)
   3. Dynamic footer year
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Update copyright year automatically
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 2. Smooth scroll-reveal using IntersectionObserver
  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealElements.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    revealElements.forEach((el) => observer.observe(el));
  } else {
    // Fallback for older browsers
    revealElements.forEach((el) => el.classList.add("visible"));
  }

  // 3. Close mobile navbar after clicking a section link
  const navbar = document.getElementById("navbar");
  document.querySelectorAll(".nav-links a").forEach((link) => {
    link.addEventListener("click", () => {
      if (navbar) navbar.classList.remove("open");
    });
  });

  // 4. Inform users when clicking buttons for pages not yet built in Phase 1
  document.querySelectorAll("[data-upcoming]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const label = btn.getAttribute("data-upcoming") || "This module";
      showToast(`${label} will be built in the next phase after your approval.`);
    });
  });
});
