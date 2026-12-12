// ARTEM OS — motion layer. Progressive enhancement only:
// the site works fully without this file.
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Scroll reveal with stagger ---------- */
const revealTargets = document.querySelectorAll(
  ".section-heading, .project-card, .skill-card, .experience-entry," +
  ".education-panel, .contact-panel, .overview-metrics > div, .filter-bar"
);
if (!reduced && "IntersectionObserver" in window) {
  revealTargets.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.setProperty("--reveal-delay", `${(i % 4) * 0.07}s`);
  });
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("inview");
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  revealTargets.forEach((el) => io.observe(el));
}

/* ---------- Metric count-up ---------- */
document.querySelectorAll(".overview-metrics strong").forEach((el) => {
  const match = el.textContent.trim().match(/^([\d.]+)(.*)$/);
  if (!match || reduced) return;
  const target = parseFloat(match[1]);
  const suffix = match[2] || "";
  const decimals = (match[1].split(".")[1] || "").length;
  const io = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / 1300, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.4 });
  io.observe(el);
});

/* ---------- Typing effect on the hero role line ---------- */
const role = document.querySelector(".hero-role");
if (role && !reduced) {
  const full = role.textContent;
  role.textContent = "";
  role.setAttribute("aria-label", full);
  let i = 0;
  const type = () => {
    role.textContent = full.slice(0, ++i);
    if (i < full.length) setTimeout(type, 34);
  };
  setTimeout(type, 450);
}

/* ---------- Pointer glow + gentle tilt ---------- */
const fine = window.matchMedia("(pointer: fine)").matches;
if (fine && !reduced) {
  document.querySelectorAll(".project-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  const identity = document.querySelector(".identity-card");
  if (identity) {
    identity.addEventListener("pointermove", (e) => {
      const r = identity.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      identity.style.setProperty("--mx", `${e.clientX - r.left}px`);
      identity.style.setProperty("--my", `${e.clientY - r.top}px`);
      identity.style.transform =
        `perspective(1100px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
    });
    identity.addEventListener("pointerleave", () => {
      identity.style.transform = "";
    });
  }
}
