/* Small shared helpers for the browser pages. No framework, no build step. */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /** Copy text, returning true on success. Falls back for non-secure contexts. */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* fall through */
    }
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.top = "-1000px";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }

  /** Brief inline confirmation on a button, then restore its label. */
  function flash(button, label, ms) {
    const original = button.dataset.originalLabel || button.innerHTML;
    button.dataset.originalLabel = original;
    button.textContent = label;
    button.disabled = true;
    setTimeout(() => {
      button.innerHTML = original;
      button.disabled = false;
    }, ms || 1600);
  }

  function debounce(fn, wait) {
    let t = 0;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /** Submit JSON or FormData and get parsed JSON back, never throwing on 4xx. */
  async function postForm(url, payload, method, json) {
    const opts = {
      method: method || "POST",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
    };
    if (json) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(payload);
    } else if (payload instanceof FormData) {
      opts.body = payload;
    } else if (payload) {
      opts.body = new URLSearchParams(payload).toString();
      opts.headers["Content-Type"] = "application/x-www-form-urlencoded";
    }
    const res = await fetch(url, opts);
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* empty body is fine */
    }
    return { ok: res.ok, status: res.status, data };
  }

  const fmt = {
    int(n) {
      return new Intl.NumberFormat("en-US").format(Number(n) || 0);
    },
    pct(n, digits) {
      const v = Number(n) || 0;
      return `${v.toFixed(digits == null ? 1 : digits)}%`;
    },
    day(iso) {
      const d = new Date(iso + "T00:00:00Z");
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    },
  };

  window.Shelf = { $, $$, copyText, flash, debounce, postForm, fmt };
})();
