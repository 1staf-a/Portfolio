// The browser receives rendered frames only. Native controls work without JavaScript.
(() => {
  if (!("IntersectionObserver" in window)) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  for (const video of document.querySelectorAll(".motion-example video")) {
    let visible = false;
    let resume = !reduced.matches;
    let automaticPause = false;

    function sync() {
      if (!visible || document.hidden) {
        if (!video.paused) {
          automaticPause = true;
          video.pause();
        }
      } else if (resume && video.paused) {
        video.play().catch(() => {
          // Leave manual playback available when autoplay is blocked.
        });
      }
    }

    video.addEventListener("pause", () => {
      if (!automaticPause) resume = false;
      automaticPause = false;
    });
    video.addEventListener("play", () => { resume = true; });
    reduced.addEventListener("change", () => {
      if (reduced.matches) {
        resume = false;
        video.pause();
      }
    });
    document.addEventListener("visibilitychange", sync);
    new IntersectionObserver(entries => {
      const entry = entries.at(-1);
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
      sync();
    }, {threshold: 0.25}).observe(video);
  }
})();
