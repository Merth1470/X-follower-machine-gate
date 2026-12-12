/* Public campaign page: record the view, and nothing else. */
(function () {
  "use strict";

  function slugFromPath() {
    const m = /^\/c\/([a-z0-9-]+)\/?$/i.exec(location.pathname);
    return m ? m[1].toLowerCase() : "";
  }

  function beacon(slug) {
    const body = JSON.stringify({ slug });
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: "application/json" });
        if (navigator.sendBeacon("/api/view", blob)) return;
      }
    } catch {
      /* fall through to fetch */
    }
    fetch("/api/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "same-origin",
    }).catch(function () {});
  }

  const slug = slugFromPath();
  if (!slug) return;

  // Storage keeps a reload from counting twice; the server dedupes too, this is
  // just the cheap path. A private-mode failure is silently ignored.
  const KEY = "sh_view_" + slug;
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (last && Date.now() - last < 30000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* no storage: let the server decide */
  }

  beacon(slug);
})();
