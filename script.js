document.documentElement.classList.add("js-enabled");

document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks = document.querySelector("#nav-links");
  const navItems = Array.from(document.querySelectorAll(".nav-links a"));
  const yearElement = document.querySelector("#current-year");

  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navItems.forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        navLinks.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Reveal collapsed sections for both incoming links and repeated navigation.
  function revealSection(hash) {
    const section = document.getElementById(hash.slice(1));
    if (section?.tagName === "DETAILS") section.open = true;
  }
  revealSection(location.hash);
  window.addEventListener("hashchange", () => revealSection(location.hash));
  navItems.forEach(link => link.addEventListener("click", () => revealSection(link.hash)));

  const sectionIds = navItems
    .map((link) => link.getAttribute("href"))
    .filter((href) => href && href.startsWith("#"))
    .map((href) => href.slice(1));

  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length > 0) {
    const setActiveLink = (id) => {
      navItems.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          setActiveLink(visible[0].target.id);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.12, 0.32, 0.6]
      }
    );

    sections.forEach((section) => observer.observe(section));
  }
});

// Decorative PINN layers with highlighted paths through the network.
const network = document.querySelector(".intro canvas, .pinn-network");
if (network) {
  const ctx = network.getContext("2d");
  function drawNetwork() {
    const w = network.clientWidth, h = network.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    network.width = w * scale;
    network.height = h * scale;
    ctx.scale(scale, scale);
    const layers = [2, 7, 11, 13, 10, 6, 3].map((count, i) =>
      Array.from({length: count}, (_, j) => [
        w * (.07 + .14 * i),
        h * (.5 + (j - (count - 1) / 2) * .064 + .065 * Math.sin(i * 1.25))
      ])
    );
    const palette = ["#68ffda", "#a699ff", "#699aff"];
    function connect(a, b, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.stroke();
    }
    layers.slice(1).forEach((layer, i) => {
      for (const a of layers[i]) for (const b of layer)
        connect(a, b, "#969aff33", .7);
    });
    const paths = [[0,2,3,4,5,4,2],[1,5,8,7,3,1,0],[1,3,5,8,7,3,1]];
    paths.forEach((path, k) => path.slice(1).forEach((j, i) =>
      connect(layers[i][path[i]], layers[i+1][j], palette[k]+"99", 1.25)
    ));
    layers.forEach((layer, i) => layer.forEach(([x,y], j) => {
      const k = paths.findIndex(path => path[i] === j);
      ctx.fillStyle = k < 0 ? "#929ac4" : palette[k];
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = k < 0 ? 0 : 14;
      ctx.beginPath();
      ctx.arc(x, y, Math.min(w,h) * (k < 0 ? .005 : .009), 0, 2*Math.PI);
      ctx.fill();
    }));
  }
  new ResizeObserver(drawNetwork).observe(network);
}
