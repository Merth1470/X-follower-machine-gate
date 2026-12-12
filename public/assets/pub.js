/* Public campaign page: record the view, then run the follower gate.
   Everything here is an enhancement: with JavaScript off the resource link is
   still on the page and the gate is an ask beside it. */
(function () {
  "use strict";

  function slugFromPath() {
    const m = /^\/c\/([a-z0-9-]+)\/?$/i.exec(location.pathname);
    return m ? m[1].toLowerCase() : "";
  }

  function beacon(url, payload) {
    const body = JSON.stringify(payload);
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: "application/json" });
        if (navigator.sendBeacon(url, blob)) return;
      }
    } catch {
      /* fall through to fetch */
    }
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "same-origin",
    }).catch(function () {});
  }

  const slug = slugFromPath();
  if (!slug) return;

  /* ---------- the view ---------- */

  // Storage keeps a reload from counting twice; the server dedupes too, this is
  // just the cheap path. A private-mode failure is silently ignored.
  const KEY = "sh_view_" + slug;
  let recentlyViewed = false;
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    recentlyViewed = Boolean(last && Date.now() - last < 30000);
    if (!recentlyViewed) sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* no storage: let the server decide */
  }

  if (!recentlyViewed) beacon("/api/view", { slug });

  /* ---------- the follower gate ---------- */

  const gate = document.querySelector('[data-gate="follow"]');
  if (!gate) return;

  const direct = document.querySelector("[data-direct]");
  const panelOne = gate.querySelector('[data-panel="1"]');
  const panelTwo = gate.querySelector('[data-panel="2"]');
  const input = gate.querySelector("#gate-post");
  const error = gate.querySelector("[data-gate-error]");
  const follow = gate.querySelector("[data-gate-follow]");
  const unlockButton = gate.querySelector("[data-gate-unlock]");
  const nextButton = gate.querySelector("[data-gate-next]");
  if (!direct || !panelOne || !panelTwo || !input || !nextButton) return;

  const UNLOCKED = "sh_gate_" + slug;

  function unlockedBefore() {
    try {
      return sessionStorage.getItem(UNLOCKED) === "1";
    } catch {
      return false;
    }
  }

  function remember() {
    try {
      sessionStorage.setItem(UNLOCKED, "1");
    } catch {
      /* no storage: it just locks again on the next load */
    }
  }

  function count(step) {
    beacon("/api/gate", { slug, step });
  }

  function unlock(record) {
    if (record) count("follow");
    remember();
    direct.hidden = false;
    gate.hidden = true;
  }

  function showFollowStep() {
    count("link");
    panelOne.hidden = true;
    panelTwo.hidden = false;
    if (follow && typeof follow.focus === "function") follow.focus();
  }

  // Mirrors the server's idea of a post link: x.com or twitter.com, with a
  // numeric status id. Anything else is not worth sending anyone to X to fix.
  function looksLikePost(raw) {
    let s = String(raw || "").trim().replace(/\s+/g, "");
    if (!s) return false;
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;

    let url;
    try {
      url = new URL(s);
    } catch {
      return false;
    }

    const host = url.hostname.toLowerCase().replace(/^(www\.|mobile\.|m\.)/, "");
    if (!/(^|\.)(x|twitter)\.com$/.test(host)) return false;

    const parts = url.pathname.split("/").filter(Boolean);
    const i = parts.indexOf("status");
    return i !== -1 && /^\d{3,25}$/.test(parts[i + 1] || "");
  }

  function submitPostLink() {
    if (!looksLikePost(input.value)) {
      error.textContent = "That doesn't look like a post link. Open the post on X, tap \u2022\u2022\u2022, then Copy link.";
      error.hidden = false;
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    error.hidden = true;
    input.removeAttribute("aria-invalid");
    showFollowStep();
  }

  if (unlockedBefore()) {
    unlock(false);
    return;
  }

  direct.hidden = true;
  gate.hidden = false;
  panelOne.hidden = false;
  panelTwo.hidden = true;

  nextButton.addEventListener("click", submitPostLink);
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      submitPostLink();
    }
  });
  input.addEventListener("input", function () {
    if (!error.hidden) {
      error.hidden = true;
      input.removeAttribute("aria-invalid");
    }
  });

  // Opening the follow window is the second step; the file is ready when the
  // visitor comes back. Nothing is verified, and the page never claims to.
  if (follow) follow.addEventListener("click", function () { unlock(true); });
  if (unlockButton) unlockButton.addEventListener("click", function () { unlock(true); });
})();