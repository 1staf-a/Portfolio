(() => {
  const svg = document.querySelector("#pendulum");
  const button = document.querySelector(".pendulum-stage button");
  const history = svg.querySelector("#history");
  const links = svg.querySelector("#links");
  const elbow = svg.querySelector("#elbow");
  const tip = svg.querySelector("#tip");

  // Equal 1 m links and equal point masses. Absolute angles from downward vertical.
  // This free system is independent of the PID-controlled research model.
  const dt = 1 / 240;
  let state = [2.52, -0.52, 0, 0];
  function derivative([a, b, u, v]) {
    const c = Math.cos(a - b), s = Math.sin(a - b);
    const A = -19.62 * Math.sin(a) - s * v * v;
    const B = -9.81 * Math.sin(b) + s * u * u;
    return [u, v, (A - c * B) / (2 - c * c), (2 * B - c * A) / (2 - c * c)];
  }
  function step() {
    const shift = (k, t) => state.map((x, i) => x + k[i] * t);
    const k1 = derivative(state);
    const k2 = derivative(shift(k1, dt / 2));
    const k3 = derivative(shift(k2, dt / 2));
    const k4 = derivative(shift(k3, dt));
    state = state.map((x, i) => x + dt * (k1[i] + 2*k2[i] + 2*k3[i] + k4[i]) / 6);
  }

  // Recycle half-second pieces so only the newest path needs redrawing per sample.
  const count = 52;
  const paths = Array.from({length: count}, () =>
    history.appendChild(document.createElementNS(svg.namespaceURI, "path")));
  let samples = 0, previous = "", data = "";
  function sample() {
    for (let i = 0; i < 4; i++) step();
    const [a, b] = state;
    const x = 100 * Math.sin(a), y = 100 * Math.cos(a);
    const joint = x.toFixed(2) + " " + y.toFixed(2);
    const end = (x + 100*Math.sin(b)).toFixed(2) + " " + (y + 100*Math.cos(b)).toFixed(2);
    if (samples++ % 30 === 0) {
      paths.push(history.appendChild(paths.shift()));
      paths.forEach((path, i) => {
        const t = i / (count - 1);
        path.setAttribute("stroke", i === count-1 ? "#53ffdc" : "hsl(" + (271-88*t) + ",94%,73%)");
        path.setAttribute("opacity", .058 + .32*t*t + .53*t**14);
      });
      data = "M" + (previous || end);
    }
    data += " L" + end;
    paths[count-1].setAttribute("d", data);
    previous = end;
    links.setAttribute("d", "M0 0 L" + joint + " L" + end);
    elbow.setAttribute("transform", "translate(" + joint + ")");
    tip.setAttribute("transform", "translate(" + end + ")");
  }
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !preference.matches, visible = false, frame, last, remainder = 0;
  function animate(now) {
    if (last !== undefined) remainder += Math.min(now - last, 64) * .023;
    last = now;
    while (remainder >= 1) {
      sample();
      remainder--;
    }
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    last = undefined;
    button.textContent = playing ? "Pause" : "Play";
    if (!visible || document.hidden) return;
    if (!samples) {
      for (let i = 0; i < count*30; i++) sample();
    }
    if (playing) frame = requestAnimationFrame(animate);
  }
  button.hidden = false;
  button.addEventListener("click", () => { playing = !playing; update(); });
  preference.addEventListener("change", () => { playing = !preference.matches; update(); });
  document.addEventListener("visibilitychange", update);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(svg);
  update();
})();
