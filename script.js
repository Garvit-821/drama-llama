const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function initStageCanvas() {
  const canvas = document.querySelector("#stageCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let particles = [];
  let pointer = { x: 0.5, y: 0.32 };
  let rafId = 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = width < 700 ? 38 : 72;
    particles = Array.from({ length: count }, (_, index) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.4 + 0.8,
      speed: Math.random() * 0.35 + 0.12,
      drift: Math.random() * 0.8 - 0.4,
      hue: index % 3,
    }));
  }

  function drawSpotlight(originX, color, alpha) {
    const targetX = width * pointer.x;
    const gradient = ctx.createLinearGradient(originX, 0, targetX, height * 0.88);
    gradient.addColorStop(0, color.replace("ALPHA", alpha));
    gradient.addColorStop(0.68, color.replace("ALPHA", alpha * 0.28));
    gradient.addColorStop(1, color.replace("ALPHA", 0));

    ctx.beginPath();
    ctx.moveTo(originX - width * 0.08, 0);
    ctx.lineTo(originX + width * 0.08, 0);
    ctx.lineTo(targetX + width * 0.22, height);
    ctx.lineTo(targetX - width * 0.22, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    drawSpotlight(width * 0.22, "rgba(255, 200, 87, ALPHA)", 0.24);
    drawSpotlight(width * 0.78, "rgba(46, 196, 182, ALPHA)", 0.17);
    drawSpotlight(width * 0.5, "rgba(255, 255, 255, ALPHA)", 0.11);

    particles.forEach((particle) => {
      particle.y -= particle.speed;
      particle.x += Math.sin((particle.y + performance.now() * 0.001) * 0.01) * particle.drift;

      if (particle.y < -8) {
        particle.y = height + 8;
        particle.x = Math.random() * width;
      }

      const colors = [
        "rgba(255, 200, 87, 0.72)",
        "rgba(255, 255, 255, 0.58)",
        "rgba(46, 196, 182, 0.52)",
      ];
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
      ctx.fillStyle = colors[particle.hue];
      ctx.fill();
    });

    if (!prefersReducedMotion) rafId = requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (event) => {
    pointer.x = clamp(event.clientX / window.innerWidth, 0.2, 0.8);
    pointer.y = clamp(event.clientY / window.innerHeight, 0.16, 0.55);
  });

  resize();
  animate();

  if (prefersReducedMotion) cancelAnimationFrame(rafId);
}

function initMotionReveals() {
  const revealItems = [
    ...document.querySelectorAll("[data-motion]"),
    ...document.querySelectorAll("[data-stagger] > *"),
  ];

  if (prefersReducedMotion) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const element = entry.target;
        const parent = element.parentElement;
        const siblings = parent?.matches("[data-stagger]")
          ? [...parent.children]
          : [];
        const index = siblings.indexOf(element);
        const delay = index >= 0 ? index * 95 : 0;

        window.setTimeout(() => {
          element.classList.add("is-visible");
        }, delay);

        observer.unobserve(element);
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
  );

  revealItems.forEach((item) => observer.observe(item));
}

function initMagneticButtons() {
  if (prefersReducedMotion) return;

  document.querySelectorAll(".magnetic").forEach((element) => {
    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      element.style.transform = `translate(${x * 0.14}px, ${y * 0.22}px)`;
    });

    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });
}

function initTiltCards() {
  if (prefersReducedMotion) return;

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      const keepCentered = card.classList.contains("orbit-center") && window.innerWidth > 880;
      const baseTransform = keepCentered ? "translate(-50%, -50%) " : "";
      card.style.transform = `${baseTransform}perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 8}deg) translateY(-6px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

function initCounters() {
  const counters = document.querySelectorAll("[data-count]");
  let started = false;

  const run = () => {
    if (started) return;
    started = true;

    counters.forEach((counter) => {
      const target = Number(counter.dataset.count);
      const duration = 1200;
      const start = performance.now();

      function frame(now) {
        const progress = clamp((now - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        counter.textContent = Math.round(target * eased).toLocaleString("en-IN");
        if (progress < 1 && !prefersReducedMotion) requestAnimationFrame(frame);
        if (prefersReducedMotion) counter.textContent = target.toLocaleString("en-IN");
      }

      requestAnimationFrame(frame);
    });
  };

  const coachSection = document.querySelector("#coach");
  if (!coachSection) return;

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        run();
        observer.disconnect();
      }
    },
    { threshold: 0.32 }
  );

  observer.observe(coachSection);
}

function initCursorLight() {
  const light = document.querySelector(".cursor-light");
  if (!light || prefersReducedMotion) return;

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;

  window.addEventListener("pointermove", (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    light.style.opacity = "1";
  });

  window.addEventListener("pointerleave", () => {
    light.style.opacity = "0";
  });

  function follow() {
    currentX += (targetX - currentX) * 0.16;
    currentY += (targetY - currentY) * 0.16;
    light.style.left = `${currentX}px`;
    light.style.top = `${currentY}px`;
    requestAnimationFrame(follow);
  }

  follow();
}

function initFloatingEnroll() {
  const floating = document.querySelector(".floating-enroll");
  const contact = document.querySelector("#contact");
  if (!floating || !contact) return;

  floating.addEventListener("click", () => {
    contact.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  window.addEventListener("scroll", () => {
    floating.classList.toggle("is-visible", window.scrollY > window.innerHeight * 0.72);
  });
}

function initConfetti() {
  const trigger = document.querySelector(".final-cta-section");
  if (!trigger || prefersReducedMotion) return;

  function burst(x = window.innerWidth / 2, y = window.innerHeight * 0.35) {
    const colors = ["#ffc857", "#f1516f", "#2ec4b6", "#ffffff", "#5b4bff"];
    const pieces = 42;

    for (let index = 0; index < pieces; index += 1) {
      const piece = document.createElement("span");
      const angle = (Math.PI * 2 * index) / pieces;
      const distance = 80 + Math.random() * 160;
      const rotation = Math.random() * 540;
      piece.className = "confetti-piece";
      piece.style.left = `${x}px`;
      piece.style.top = `${y}px`;
      piece.style.background = colors[index % colors.length];
      piece.style.setProperty("--tx", `${Math.cos(angle) * distance}px`);
      piece.style.setProperty("--ty", `${Math.sin(angle) * distance + 180}px`);
      piece.style.setProperty("--rot", `${rotation}deg`);
      document.body.appendChild(piece);
      window.setTimeout(() => piece.remove(), 1150);
    }
  }

  trigger.addEventListener("click", (event) => {
    if (!(event.target instanceof HTMLElement)) return;
    if (event.target.closest("a")) return;
    burst(event.clientX, event.clientY);
  });

  const style = document.createElement("style");
  style.textContent = `
    .confetti-piece {
      position: fixed;
      z-index: 120;
      width: 9px;
      height: 13px;
      pointer-events: none;
      border-radius: 2px;
      animation: confettiFly 1100ms cubic-bezier(.2,.8,.2,1) forwards;
    }

    @keyframes confettiFly {
      to {
        opacity: 0;
        transform: translate(var(--tx), var(--ty)) rotate(var(--rot));
      }
    }
  `;
  document.head.appendChild(style);
}

document.addEventListener("DOMContentLoaded", () => {
  initStageCanvas();
  initMotionReveals();
  initMagneticButtons();
  initTiltCards();
  initCounters();
  initCursorLight();
  initFloatingEnroll();
  initConfetti();
});
