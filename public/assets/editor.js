/* Campaign editor: live preview, inline validation, one save call. */
(function () {
  "use strict";

  const { $, debounce } = window.Shelf;
  const form = $("#campaign-form");
  if (!form) return;

  const mode = form.dataset.mode;
  const save = $("#save");
  const formError = $("#form-error");
  const saveLabel = save.textContent;

  /* ---------- live preview ---------- */

  const ACCENT_CLASS = {
    ember: "accent-ember",
    moss: "accent-moss",
    slate: "accent-slate",
    plum: "accent-plum",
  };

  const KIND_LABEL = {
    file: "File",
    repo: "Repository",
    prompts: "Prompts",
    template: "Template",
    guide: "Guide",
    link: "Resource",
  };

  const el = {
    card: $(".mini-card"),
    initials: $("#mini-initials"),
    name: $("#mini-name"),
    handle: $("#mini-handle"),
    kind: $("#mini-kind"),
    title: $("#mini-title"),
    desc: $("#mini-desc"),
    btn: $("#mini-btn"),
    gate: $("#mini-gate"),
    count: $("#desc-count"),
  };

  function initialsOf(handle) {
    const clean = String(handle || "").replace(/[^A-Za-z0-9_]/g, "");
    return (clean.slice(0, 2) || "—").toUpperCase();
  }

  function readHandle() {
    const raw = String(form.profile_url.value || "").trim().replace(/^@/, "");
    const m = /(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})/i.exec(raw);
    if (m) return m[1];
    if (/^[A-Za-z0-9_]{1,15}$/.test(raw)) return raw;
    return "";
  }

  /* The card shows the signed-in creator, not whatever is typed in the link
     field: identity is set once at sign-up and shared by every campaign. */
  const creatorName = (el.card && el.card.dataset.name) || "";
  const creatorHandle = (el.card && el.card.dataset.handle) || "";

  function paint() {
    const title = form.title.value.trim();
    const desc = form.description.value.trim();
    const kind = form.resource_kind.value;
    const label = form.resource_label.value.trim();
    const accentInput = form.querySelector('input[name="accent"]:checked');
    const accent = accentInput ? accentInput.value : "ember";
    const gateInput = form.querySelector('input[name="gate"]:checked');
    const gate = gateInput ? gateInput.value : "follow";
    const handle = creatorHandle || readHandle();
    const name = creatorName || (handle ? "@" + handle : "");

    const accentClass = ACCENT_CLASS[accent] || ACCENT_CLASS.ember;

    if (el.card) {
      el.card.classList.remove("accent-ember", "accent-moss", "accent-slate", "accent-plum");
      el.card.classList.add(accentClass);
    }
    if (el.initials) el.initials.textContent = initialsOf(handle);
    if (el.name) el.name.textContent = name || "Your name";
    if (el.handle) el.handle.textContent = handle ? "@" + handle : "@handle";
    if (el.kind) el.kind.textContent = KIND_LABEL[kind] || "Resource";
    if (el.title) el.title.textContent = title || "Your title appears here";
    if (el.desc) {
      el.desc.textContent = desc;
      el.desc.hidden = !desc;
    }
    if (el.btn) {
      el.btn.textContent = label
        ? "Open " + label
        : "Open the " + (KIND_LABEL[kind] || "resource").toLowerCase();
    }
    if (el.gate) {
      if (gate !== "follow") {
        el.gate.textContent = "Direct link — the button opens the file";
      } else if (!handle) {
        el.gate.textContent = "Follower gate needs an X handle on your account";
      } else {
        el.gate.textContent = "Follower gate — paste the post link, then follow @" + handle;
      }
    }
    if (el.count) el.count.textContent = String(form.description.value.length);
  }

  const repaint = debounce(paint, 60);
  form.addEventListener("input", repaint);
  form.addEventListener("change", repaint);
  paint();

  /* ---------- error helpers ---------- */

  function clearErrors() {
    formError.hidden = true;
    formError.textContent = "";
    form.querySelectorAll(".err").forEach(function (node) {
      node.hidden = true;
      node.textContent = "";
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (node) {
      node.removeAttribute("aria-invalid");
    });
  }

  function fieldError(field, message) {
    const err = $("#err-" + field);
    const input = $("#" + field);
    if (err) {
      err.textContent = message;
      err.hidden = false;
    }
    if (input) {
      input.setAttribute("aria-invalid", "true");
      if (typeof input.focus === "function") input.focus();
    }
  }

  /* ---------- submit ---------- */

  function payload() {
    return {
      id: form.id ? form.id.value : undefined,
      title: form.title.value.trim(),
      description: form.description.value.trim(),
      resource_url: form.resource_url.value.trim(),
      resource_label: form.resource_label.value.trim(),
      resource_kind: form.resource_kind.value,
      profile_url: form.profile_url.value.trim(),
      post_url: form.post_url.value.trim(),
      slug: form.slug ? form.slug.value.trim() : "",
      gate: (form.querySelector('input[name="gate"]:checked') || {}).value || "follow",
      accent: (form.querySelector('input[name="accent"]:checked') || {}).value || "ember",
      status: (form.querySelector('input[name="status"]:checked') || {}).value || "live",
    };
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearErrors();

    const data = payload();

    if (data.title.length < 2) return fieldError("title", "Give it a title of at least 2 characters.");
    if (!data.resource_url) return fieldError("resource_url", "Add the link to your resource.");
    if (!/^https?:\/\//i.test(data.resource_url)) {
      return fieldError("resource_url", "That needs to be a full link starting with https://");
    }
    if (!data.profile_url) return fieldError("profile_url", "Add your X profile so people can find you.");

    save.disabled = true;
    save.textContent = mode === "create" ? "Creating…" : "Saving…";

    try {
      const res = await window.Shelf.postForm(
        "/api/campaign",
        mode === "create" ? { ...data, id: undefined } : data,
        mode === "create" ? "POST" : "PUT",
        true
      );

      if (res.ok && res.data && res.data.campaign) {
        location.assign("/dashboard?saved=" + encodeURIComponent(res.data.campaign.slug));
        return;
      }

      const body = res.data || {};
      if (body.field) {
        fieldError(body.field, body.error);
      } else {
        formError.textContent = body.error || "Could not save. Try again.";
        formError.hidden = false;
      }
    } catch {
      formError.textContent = "We couldn't reach the server. Your changes were not saved.";
      formError.hidden = false;
    } finally {
      save.disabled = false;
      save.textContent = saveLabel;
    }
  });
})();
