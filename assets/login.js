/* Sign in / first-run setup. One form, three states: idle, working, error. */
(function () {
  "use strict";

  const { $ } = window.Shelf;
  const form = $("#auth-form");
  if (!form) return;

  const mode = form.dataset.mode;
  const submit = $("#submit");
  const formError = $("#form-error");
  const label = submit.textContent;

  function setBusy(busy) {
    submit.disabled = busy;
    submit.textContent = busy ? (mode === "signup" ? "Creating account…" : "Signing in…") : label;
  }

  function clearErrors() {
    formError.hidden = true;
    formError.textContent = "";
    form.querySelectorAll(".err").forEach(function (el) {
      el.hidden = true;
      el.textContent = "";
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) {
      el.removeAttribute("aria-invalid");
    });
  }

  function fieldError(field, message) {
    const el = field ? $("#err-" + field) : null;
    const input = field ? $("#" + field) : null;
    if (el) {
      el.textContent = message;
      el.hidden = false;
    }
    if (input) input.setAttribute("aria-invalid", "true");
  }

  form.querySelectorAll("[data-reveal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const input = document.getElementById(btn.dataset.reveal);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      input.focus();
    });
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearErrors();

    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");

    if (mode === "signup") {
      const displayName = String(data.get("display_name") || "").trim();
      const handle = String(data.get("handle") || "").trim().replace(/^@/, "");

      if (!displayName) {
        fieldError("display_name", "Tell the page what to call you.");
        $("#display_name").focus();
        return;
      }
      if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
        fieldError("handle", "Letters, numbers and underscores only, without the @.");
        $("#handle").focus();
        return;
      }
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {
      fieldError("email", "Enter a valid email address.");
      $("#email").focus();
      return;
    }
    if (!password) {
      fieldError("password", "Enter your password.");
      $("#password").focus();
      return;
    }
    if (mode === "signup") {
      if (password.length < 10) {
        fieldError("password", "Use at least 10 characters.");
        $("#password").focus();
        return;
      }
      if (password !== String(data.get("confirm") || "")) {
        fieldError("confirm", "The two passwords don't match.");
        $("#confirm").focus();
        return;
      }
    }

    setBusy(true);
    const payload = mode === "signup"
      ? {
          email,
          password,
          confirm: String(data.get("confirm") || ""),
          display_name: String(data.get("display_name") || "").trim(),
          handle: String(data.get("handle") || "").trim().replace(/^@/, ""),
        }
      : { email, password };

    try {
      const res = await window.Shelf.postForm("/api/auth/" + mode, payload, "POST", true);
      if (res.ok) {
        location.assign("/dashboard");
        return;
      }
      const body = res.data || {};
      if (body.field && body.field !== "confirm") {
        fieldError(body.field, body.error);
        const input = $("#" + body.field);
        if (input) input.focus();
      } else if (body.field === "confirm") {
        fieldError("confirm", body.error);
      } else {
        formError.textContent = body.error || "Something went wrong. Try again.";
        formError.hidden = false;
      }
    } catch {
      formError.textContent = "We couldn't reach the server. Check your connection and try again.";
      formError.hidden = false;
    } finally {
      setBusy(false);
    }
  });
})();
