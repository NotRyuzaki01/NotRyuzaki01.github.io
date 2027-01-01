// Homepage motion and interaction layer. Progressive enhancement only:
// every section, link and detail works without this file.
(() => {
  "use strict";

  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /**
   * @param {string} selector
   * @returns {HTMLElement[]}
   */
  const all = (selector) => Array.from(document.querySelectorAll(selector));

  /* ---------- Boot sequence (once per browser session) ---------- */
  /** @returns {Promise<void>} */
  function boot() {
    let seen;
    try {
      seen = sessionStorage.getItem("ak-booted") === "1";
      sessionStorage.setItem("ak-booted", "1");
    } catch {
      seen = true;
    }
    if (seen || reduced) return Promise.resolve();

    const overlay = document.createElement("div");
    overlay.className = "boot";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<pre class="boot-log"></pre><div class="boot-bar"><i></i></div><p class="boot-skip">click or press any key to skip</p>';
    document.body.appendChild(overlay);
    root.classList.add("booting");
    const log = /** @type {HTMLElement} */ (overlay.querySelector(".boot-log"));
    const lines = [
      "$ ssh guest@artem-kotliar.me",
      "› provisioning edge nodes .......... ok",
      "› warming up lambdas ............... ok",
      "› loading projects ................. ok",
      "› ready. welcome in.",
    ];

    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.removeEventListener("keydown", finish);
        overlay.classList.add("boot-out");
        root.classList.remove("booting");
        window.setTimeout(() => overlay.remove(), 700);
        resolve();
      };
      overlay.addEventListener("click", finish);
      window.addEventListener("keydown", finish);
      let i = 0;
      const next = () => {
        if (done) return;
        if (i < lines.length) {
          log.textContent += (i ? "\n" : "") + lines[i];
          i += 1;
          window.setTimeout(next, i === 1 ? 300 : 200);
        } else {
          window.setTimeout(finish, 340);
        }
      };
      next();
    });
  }

  /* ---------- Decrypt / scramble headline ---------- */
  const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEFX";

  /** @param {HTMLElement} el */
  function scramble(el) {
    el.setAttribute("aria-label", (el.textContent || "").replace(/\s+/g, " ").trim());
    /** @type {{node: Text, text: string, at: number[]}[]} */
    const jobs = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let total = 0;
    while (walker.nextNode()) {
      const node = /** @type {Text} */ (walker.currentNode);
      const text = node.textContent || "";
      jobs.push({ node, text, at: [] });
      total += text.length;
    }
    let index = 0;
    for (const job of jobs) {
      for (let k = 0; k < job.text.length; k += 1) {
        job.at.push((index / total) * 0.7 + Math.random() * 0.3);
        index += 1;
      }
    }
    const start = performance.now();
    const duration = 1200;
    /** @param {number} now */
    const frame = (now) => {
      const p = (now - start) / duration;
      for (const job of jobs) {
        let out = "";
        for (let k = 0; k < job.text.length; k += 1) {
          const ch = job.text[k];
          out += p >= job.at[k] || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        job.node.textContent = out;
      }
      if (p < 1) requestAnimationFrame(frame);
      else for (const job of jobs) job.node.textContent = job.text;
    };
    requestAnimationFrame(frame);
  }

  /* ---------- Hero network: drifting cloud topology with data packets ---------- */
  /**
   * @typedef {{x: number, y: number, vx: number, vy: number, r: number, c: number, hub: boolean}} NetNode
   * @typedef {{a: NetNode, b: NetNode, t: number, speed: number, c: number}} Packet
   */
  /** @param {HTMLCanvasElement} canvas */
  function network(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return { burst: () => {} };
    const COLORS = ["112,245,229", "180,162,255"];
    const LINK = 140;
    let W = 0;
    let H = 0;
    /** @type {NetNode[]} */
    let nodes = [];
    /** @type {Packet[]} */
    const packets = [];
    /** @type {{x: number, y: number, r: number, max: number}[]} */
    const pulses = [];
    const mouse = { x: -9999, y: -9999, active: false };
    let visible = true;
    let frameCount = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(95, Math.max(26, (W * H) / 15000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.8,
        c: Math.random() < 0.72 ? 0 : 1,
        hub: Math.random() < 0.08,
      }));
      packets.length = 0;
    };

    const step = () => {
      frameCount += 1;
      ctx.clearRect(0, 0, W, H);

      for (const n of nodes) {
        if (mouse.active) {
          const dx = mouse.x - n.x;
          const dy = mouse.y - n.y;
          const d = Math.hypot(dx, dy);
          if (d < 200 && d > 1) {
            const f = (1 - d / 200) * 0.05;
            n.vx += (dx / d) * f;
            n.vy += (dy / d) * f;
          }
        }
        for (const p of pulses) {
          const dx = n.x - p.x;
          const dy = n.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (Math.abs(d - p.r) < 36) {
            const f = (1 - p.r / p.max) * 1.4;
            n.vx += (dx / d) * f;
            n.vy += (dy / d) * f;
          }
        }
        n.vx *= 0.965;
        n.vy *= 0.965;
        if (Math.hypot(n.vx, n.vy) < 0.12) {
          n.vx += (Math.random() - 0.5) * 0.05;
          n.vy += (Math.random() - 0.5) * 0.05;
        }
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = W + 20;
        else if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20;
        else if (n.y > H + 20) n.y = -20;
      }

      /** @type {[NetNode, NetNode][]} */
      const links = [];
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= LINK * LINK) continue;
          const d = Math.sqrt(d2);
          let alpha = (1 - d / LINK) * 0.32;
          if (mouse.active) {
            const md = Math.hypot((a.x + b.x) / 2 - mouse.x, (a.y + b.y) / 2 - mouse.y);
            if (md < 180) alpha += (1 - md / 180) * 0.5;
          }
          ctx.strokeStyle = `rgba(${COLORS[a.c]},${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          links.push([a, b]);
        }
      }

      if (mouse.active) {
        for (const n of nodes) {
          const d = Math.hypot(n.x - mouse.x, n.y - mouse.y);
          if (d > 160) continue;
          ctx.strokeStyle = `rgba(112,245,229,${((1 - d / 160) * 0.6).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(n.x, n.y);
          ctx.stroke();
        }
      }

      // Packets hop along live links like requests through a system.
      if (links.length && packets.length < 26 && frameCount % 9 === 0) {
        const [a, b] = links[Math.floor(Math.random() * links.length)];
        packets.push({ a, b, t: 0, speed: 0.012 + Math.random() * 0.014, c: Math.random() < 0.6 ? 0 : 1 });
      }
      for (let i = packets.length - 1; i >= 0; i -= 1) {
        const p = packets[i];
        p.t += p.speed;
        if (p.t >= 1) {
          const from = p.b;
          const onward = Math.random() < 0.55 ? links.filter(([a, b]) => (a === from || b === from) && a !== p.a && b !== p.a) : [];
          if (onward.length) {
            const [a, b] = onward[Math.floor(Math.random() * onward.length)];
            p.a = from;
            p.b = a === from ? b : a;
            p.t = 0;
          } else {
            packets.splice(i, 1);
            continue;
          }
        }
        const x = p.a.x + (p.b.x - p.a.x) * p.t;
        const y = p.a.y + (p.b.y - p.a.y) * p.t;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 9);
        glow.addColorStop(0, `rgba(${COLORS[p.c]},.9)`);
        glow.addColorStop(1, `rgba(${COLORS[p.c]},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#eafffb";
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const time = frameCount / 60;
      for (const n of nodes) {
        ctx.fillStyle = `rgba(${COLORS[n.c]},${n.hub ? 0.95 : 0.7})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.hub ? n.r + 1.6 : n.r, 0, Math.PI * 2);
        ctx.fill();
        if (n.hub) {
          const ring = 6 + ((time * 8 + n.x) % 14);
          ctx.strokeStyle = `rgba(${COLORS[n.c]},${(0.45 * (1 - (ring - 6) / 14)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, ring, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        const p = pulses[i];
        p.r += 7;
        if (p.r > p.max) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(112,245,229,${(0.7 * (1 - p.r / p.max)).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    };

    resize();
    new ResizeObserver(resize).observe(canvas);

    if (reduced) {
      step();
      return { burst: () => {} };
    }

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    }).observe(canvas);

    window.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = e.pointerType === "mouse" && mouse.y >= 0 && mouse.y <= rect.height;
    }, { passive: true });
    document.addEventListener("mouseleave", () => { mouse.active = false; });

    const loop = () => {
      if (visible && !document.hidden) step();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    return {
      /** @param {number} clientX @param {number} clientY */
      burst(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        pulses.push({ x: clientX - rect.left, y: clientY - rect.top, r: 4, max: 280 });
      },
    };
  }

  /* ---------- Split headings into words for a staggered reveal ---------- */
  /** @param {HTMLElement} heading */
  function splitWords(heading) {
    let i = 0;
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    /** @type {Text[]} */
    const texts = [];
    while (walker.nextNode()) texts.push(/** @type {Text} */ (walker.currentNode));
    for (const node of texts) {
      const parts = (node.textContent || "").split(/(\s+)/);
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else {
          const span = document.createElement("span");
          span.className = "w";
          span.style.setProperty("--i", String(i));
          span.textContent = part;
          frag.appendChild(span);
          i += 1;
        }
      }
      node.replaceWith(frag);
    }
    heading.classList.add("split");
  }

  /* ---------- Cursor ring ---------- */
  function cursor() {
    const ring = document.createElement("div");
    ring.className = "cursor-ring";
    ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(ring);
    let x = -100;
    let y = -100;
    let rx = x;
    let ry = y;
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      root.classList.add("has-cursor");
      const target = /** @type {Element} */ (e.target);
      ring.classList.toggle("is-hover", !!target.closest?.("a, button, .legend button"));
      ring.classList.toggle("is-grab", !!target.closest?.("#globe"));
    }, { passive: true });
    document.addEventListener("mouseleave", () => root.classList.remove("has-cursor"));
    window.addEventListener("pointerdown", () => ring.classList.add("is-down"));
    window.addEventListener("pointerup", () => ring.classList.remove("is-down"));
    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ---------- Magnetic buttons, tilt and spotlight cards ---------- */
  function pointerPolish() {
    for (const button of all(".btn")) {
      button.addEventListener("pointermove", (e) => {
        const r = button.getBoundingClientRect();
        const mx = e.clientX - r.left - r.width / 2;
        const my = e.clientY - r.top - r.height / 2;
        button.style.transform = `translate(${(mx * 0.22).toFixed(1)}px,${(my * 0.32).toFixed(1)}px)`;
      });
      button.addEventListener("pointerleave", () => { button.style.transform = ""; });
    }

    for (const card of all(".about-card, .stat, .more a, .proj, .globe-box")) {
      card.classList.add("fx-glow");
      const tilt = card.classList.contains("globe-box") ? 0 : card.classList.contains("proj") ? 2.4 : 7;
      card.addEventListener("pointerenter", () => card.classList.add("is-tilting"));
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        if (tilt) {
          card.style.transform = `perspective(900px) rotateX(${((0.5 - py) * tilt).toFixed(2)}deg) rotateY(${((px - 0.5) * tilt).toFixed(2)}deg) translateY(-4px)`;
        }
      });
      card.addEventListener("pointerleave", () => {
        card.classList.remove("is-tilting");
        card.style.transform = "";
      });
    }
  }

  /* ---------- Scroll: progress bar, auto-hiding header, hero parallax ---------- */
  function scrollFx() {
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    const header = document.querySelector("header");
    const hero = /** @type {HTMLElement | null} */ (document.querySelector(".hero"));
    let lastY = window.scrollY;
    let queued = false;

    const update = () => {
      queued = false;
      const y = window.scrollY;
      const max = root.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      if (header) {
        const menuOpen = header.classList.contains("menu-open");
        header.classList.toggle("is-hidden", !menuOpen && y > lastY && y > 260);
        header.classList.toggle("is-scrolled", y > 24);
      }
      if (hero && !reduced) {
        const h = window.innerHeight;
        if (y < h * 1.2) {
          hero.style.transform = `translate3d(0,${(y * 0.18).toFixed(1)}px,0)`;
          hero.style.opacity = String(Math.max(0, 1 - y / (h * 0.95)));
        }
      }
      lastY = y;
    };
    window.addEventListener("scroll", () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  /* ---------- Active section indicator in the nav ---------- */
  function activeNav() {
    const nav = document.querySelector(".nav nav");
    if (!nav) return;
    const links = /** @type {HTMLAnchorElement[]} */ (Array.from(nav.querySelectorAll("a[href^='#']")));
    const indicator = document.createElement("span");
    indicator.className = "nav-indicator";
    indicator.setAttribute("aria-hidden", "true");
    nav.appendChild(indicator);

    /** @param {HTMLAnchorElement | undefined} link */
    const setActive = (link) => {
      for (const a of links) {
        if (a === link) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      }
      if (link && link.offsetParent) {
        indicator.style.width = `${link.offsetWidth}px`;
        indicator.style.transform = `translateX(${link.offsetLeft}px)`;
        indicator.style.opacity = "1";
      } else {
        indicator.style.opacity = "0";
      }
    };

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        setActive(links.find((a) => a.getAttribute("href") === `#${entry.target.id}`));
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    for (const a of links) {
      const section = document.querySelector(a.getAttribute("href") || "");
      if (section) io.observe(section);
    }
    const top = document.querySelector(".hero");
    if (top) {
      new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) setActive(undefined);
      }, { rootMargin: "-45% 0px -50% 0px" }).observe(top);
    }
  }

  /* ---------- Mobile menu ---------- */
  function mobileMenu() {
    const header = document.querySelector("header");
    const toggle = document.querySelector(".menu-toggle");
    if (!header || !toggle) return;
    /** @param {boolean} open */
    const set = (open) => {
      header.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    toggle.addEventListener("click", () => set(!header.classList.contains("menu-open")));
    for (const link of header.querySelectorAll("nav a")) link.addEventListener("click", () => set(false));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  }

  /* ---------- Skill marquee between projects and skills ---------- */
  function marquee() {
    const skills = document.querySelector("#skills");
    if (!skills) return;
    const rows = [
      ["AWS", "Lambda", "DynamoDB", "CloudFormation", "Docker", "Kubernetes", "Linux", "API Gateway", "Git"],
      ["Python", "TypeScript", "React", "FastAPI", "PyTorch", "Java", "C#", "Luau", "Firebase", "SQL"],
    ];
    const band = document.createElement("div");
    band.className = "marquee";
    band.setAttribute("aria-hidden", "true");
    rows.forEach((words, r) => {
      const track = document.createElement("div");
      track.className = `marquee-track${r ? " reverse" : ""}`;
      const chunk = words.map((w) => `<span>${w}</span><i>✦</i>`).join("");
      track.innerHTML = chunk + chunk + chunk + chunk;
      band.appendChild(track);
    });
    skills.before(band);
  }

  /* ---------- Local time in the contact section ---------- */
  function localTime() {
    const el = document.querySelector("[data-local-time]");
    if (!el) return;
    const tick = () => {
      try {
        el.textContent = new Date().toLocaleTimeString("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" }) + " local time";
      } catch {
        el.textContent = "Eastern Time";
      }
    };
    tick();
    window.setInterval(tick, 30000);
  }

  /* ---------- Easter egg: type "deploy" anywhere ---------- */
  function deployEgg() {
    const footer = document.querySelector(".foot");
    if (footer) {
      const hint = document.createElement("span");
      hint.className = "egg-hint";
      hint.innerHTML = "psst — type <kbd>deploy</kbd>";
      footer.appendChild(hint);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
    let buffer = "";
    /** @type {number | undefined} */
    let hideTimer;

    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-6);
      if (buffer !== "deploy") return;
      buffer = "";
      toast.innerHTML = "<b>✓ deployed</b> artem → internship-ready · May 2027 · 0 errors";
      toast.classList.add("show");
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => toast.classList.remove("show"), 3800);
      if (reduced) return;
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      for (let i = 0; i < 46; i += 1) {
        const bit = document.createElement("span");
        bit.className = "bit";
        bit.textContent = Math.random() < 0.5 ? "1" : "0";
        bit.style.left = `${cx}px`;
        bit.style.top = `${cy}px`;
        bit.style.color = Math.random() < 0.6 ? "var(--cyan)" : "var(--violet)";
        document.body.appendChild(bit);
        const angle = Math.random() * Math.PI * 2;
        const dist = 140 + Math.random() * 320;
        bit.animate([
          { transform: "translate(-50%,-50%) scale(.4)", opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist + 120}px)) rotate(${Math.random() * 540 - 270}deg) scale(1)`, opacity: 0 },
        ], { duration: 1100 + Math.random() * 700, easing: "cubic-bezier(.15,.7,.3,1)" }).onfinish = () => bit.remove();
      }
    });
  }

  /* ---------- Wire it up ---------- */
  const headings = all("main h2");
  if (!reduced) headings.forEach(splitWords);
  mobileMenu();
  activeNav();
  marquee();
  localTime();
  deployEgg();
  scrollFx();

  const canvas = /** @type {HTMLCanvasElement | null} */ (document.querySelector(".hero-net"));
  const net = canvas ? network(canvas) : null;
  const heroWrap = document.querySelector(".hero");
  if (net && heroWrap) {
    heroWrap.addEventListener("pointerdown", (e) => {
      const target = /** @type {Element} */ (e.target);
      if (!target.closest("a, button")) net.burst(/** @type {PointerEvent} */ (e).clientX, /** @type {PointerEvent} */ (e).clientY);
    });
  }

  if (finePointer && !reduced) {
    cursor();
    pointerPolish();
  }

  boot().then(() => {
    const h1 = /** @type {HTMLElement | null} */ (document.querySelector(".hero h1"));
    if (h1 && !reduced) scramble(h1);
  });

  console.log(
    "%c artem-kotliar.me %c built by hand — curious? github.com/artem-kotliar · try typing \"deploy\"",
    "background:#70f5e5;color:#04231f;font-weight:700;padding:2px 6px;border-radius:4px",
    "color:#b4a2ff",
  );
})();
