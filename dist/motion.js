"use strict";

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
if (!motionPreference.matches) {
  const canvas = document.createElement("canvas");
  canvas.className = "cursor-ink";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const context = canvas.getContext("2d");
  const particles = [];
  let frame = 0;

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function render() {
    context.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vx *= .97;
      particle.vy *= .97;
      particle.life -= .05;
      context.beginPath();
      context.fillStyle = "rgba(128, 170, 50, " + Math.max(0, particle.life * .32) + ")";
      context.arc(particle.x, particle.y, Math.max(.1, particle.life * particle.radius), 0, Math.PI * 2);
      context.fill();
      if (particle.life <= 0) particles.splice(i, 1);
    }
    frame = particles.length ? requestAnimationFrame(render) : 0;
  }

  function add(x, y, count) {
    if (document.hidden) return;
    if (particles.length > 40) particles.splice(0, particles.length - 40);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * (count > 3 ? 3 : 1);
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3 + Math.random() * 8,
        life: 1
      });
    }
    if (!frame) frame = requestAnimationFrame(render);
  }

  resize();
  addEventListener("resize", resize);
  addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" && Math.random() < .1) add(event.clientX, event.clientY, 1);
  }, { passive: true });
  addEventListener("pointerdown", event => add(event.clientX, event.clientY, 12), { passive: true });

  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        reveal.unobserve(entry.target);
      }
    }
  }, { threshold: .12 });
  document.querySelectorAll(".intro, .monitor, .guide, .panel, .scope, .history")
    .forEach(element => {
      element.classList.add("reveal");
      reveal.observe(element);
    });
}
