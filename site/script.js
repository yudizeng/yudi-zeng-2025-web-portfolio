const navLinks = Array.from(document.querySelectorAll(".topbar nav a[href^='#']"));
const projectNav = document.querySelector(".project-page .topbar nav");
if (projectNav && !projectNav.querySelector('a[href="../archive.html"]')) {
  const archiveLink = document.createElement("a");
  archiveLink.href = "../archive.html";
  archiveLink.textContent = "ARCHIVE";
  projectNav.insertBefore(archiveLink, projectNav.querySelector('a[href="../index.html#about"]'));
}
const sections = navLinks.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
if ("IntersectionObserver" in window && sections.length) {
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`));
  }, { rootMargin: "-20% 0px -65%", threshold: [0.05, 0.2, 0.5] });
  sections.forEach((section) => observer.observe(section));
}

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const hero = document.querySelector(".hero");
const profile = document.querySelector(".profile");

// Anchor the geometry to the E at the title's completed scroll scale.
const alignCubeAxis = () => {
  const title = document.querySelector("#hero-title");
  const stage = hero?.querySelector(".hero-stage");
  if (!title || !stage || !hero.querySelector(".hero-geometry")) return;
  const text = title.firstChild;
  const index = text?.textContent.indexOf("E");
  if (text?.nodeType !== Node.TEXT_NODE || index < 0) return;
  const range = document.createRange();
  range.setStart(text, index); range.setEnd(text, index + 1);
  const titleBox = title.getBoundingClientRect();
  const scale = new DOMMatrixReadOnly(getComputedStyle(title).transform).a || 1;
  const finalScale = motionPreference.matches ? 1 : .88;
  const axis = titleBox.left - stage.getBoundingClientRect().left +
    (range.getBoundingClientRect().left - titleBox.left) / scale * finalScale;
  hero.style.setProperty("--cube-axis", `${axis}px`);
};
alignCubeAxis();
window.addEventListener("resize", alignCubeAxis);
motionPreference.addEventListener("change", alignCubeAxis);
document.fonts.ready.then(alignCubeAxis);

if (hero && !motionPreference.matches) {
  let frame = 0;
  const updateHero = () => {
    frame = 0;
    const stage = hero.querySelector(".hero-stage");
    const distance = stage
      ? Math.max(1, hero.offsetHeight - stage.offsetHeight)
      : Math.max(1, Math.min(hero.offsetHeight * .8, window.innerHeight));
    const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / distance));
    hero.style.setProperty("--hero-progress", progress.toFixed(3));
    const cube = hero.querySelector(".metatron-cube");
    if (cube) {
      const lerp = (value, start, end) => Math.max(0, Math.min(1, (value - start) / (end - start)));
      cube.querySelector(".cube-outer")?.style.setProperty("--draw", lerp(progress, .02, .63).toFixed(3));
      cube.querySelector(".cube-spokes")?.style.setProperty("--draw", lerp(progress, .16, .78).toFixed(3));
      cube.querySelector(".cube-web")?.style.setProperty("--draw", lerp(progress, .34, .98).toFixed(3));
      cube.querySelector(".cube-focus")?.style.setProperty("--focus", lerp(progress, .68, .86).toFixed(3));
      const outer = cube.querySelector(".cube-outer");
      const core = cube.querySelector(".cube-core");
      if (outer) outer.setAttribute("transform", `translate(0 ${(1-progress)*12}) scale(${.92+progress*.08})`);
      if (core) core.setAttribute("transform", `translate(0 ${(1-progress)*-8}) scale(${.86+progress*.14})`);
    }
  };
  const requestHeroUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(updateHero);
  };
  updateHero();
  window.addEventListener("scroll", requestHeroUpdate, { passive: true });
  window.addEventListener("resize", requestHeroUpdate);
}


const cube = document.querySelector(".metatron-cube");
if (cube) {
  const ns = "http://www.w3.org/2000/svg";
  const make = (tag, attrs = {}) => {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };
  const points = [{ x: 0, y: 0 }];
  for (const radius of [34, 68]) {
    for (let i = 0; i < 6; i++) {
      const angle = (-90 + i * 60) * Math.PI / 180;
      points.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
    }
  }
  const outer = make("g", { class: "cube-outer" });
  const core = make("g", { class: "cube-core" });
  const spokes = make("g", { class: "cube-spokes" });
  const web = make("g", { class: "cube-web" });
  for (let i = 0; i < points.length; i++) {
    const group = i === 0 || i < 7 ? core : outer;
    group.append(make("circle", { class: "cube-circle", cx: points[i].x.toFixed(2), cy: points[i].y.toFixed(2), r: 17, pathLength: 1 }));
  }
  const lines = [];
  for (let a = 0; a < points.length; a++) for (let b = a + 1; b < points.length; b++) {
    const dx = points[a].x - points[b].x, dy = points[a].y - points[b].y;
    lines.push({ a, b, length: Math.hypot(dx, dy) });
  }
  lines.sort((a, b) => a.length - b.length);
  lines.forEach(({ a, b }) => {
    const group = a === 0 && b <= 6 || a > 0 && a <= 6 && b <= 6 ? spokes : web;
    group.append(make("path", { class: "cube-line", d: `M ${points[a].x.toFixed(2)} ${points[a].y.toFixed(2)} L ${points[b].x.toFixed(2)} ${points[b].y.toFixed(2)}`, pathLength: 1 }));
  });
  cube.append(outer, core, spokes, web, make("circle", { class: "cube-focus", cx: 0, cy: -68, r: 2.2 }));
  if (motionPreference.matches) {
    cube.querySelectorAll(".cube-line,.cube-circle").forEach((line) => { line.style.setProperty("--draw", 1); line.style.strokeDashoffset = 0; line.style.opacity = .34; });
    const focus = cube.querySelector(".cube-focus"); focus.style.setProperty("--focus", 1);
  }
}

if (profile && "IntersectionObserver" in window && !motionPreference.matches) {
  document.documentElement.classList.add("motion-ready");
  const reveal = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    profile.classList.add("is-visible");
    reveal.disconnect();
  }, { rootMargin: "0px 0px -10% 0px", threshold: .08 });
  reveal.observe(profile);
}
