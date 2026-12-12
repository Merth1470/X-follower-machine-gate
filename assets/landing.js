/* Marketing page: sticky-bar state and the one scroll reveal. */
(function () {
  "use strict";

  const bar = document.getElementById("topbar");
  if (bar) {
    const onScroll = function () {
      bar.dataset.stuck = window.scrollY > 8 ? "true" : "false";
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if (!reveals.length || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) {
      el.dataset.seen = "true";
    });
    return;
  }

  const io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.dataset.seen = "true";
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
  );

  reveals.forEach(function (el) {
    io.observe(el);
  });
})();
