/* Account page: save the public identity, sign out. */
(function () {
  "use strict";

  const { $ } = window.Shelf;
  const form = $("#account-form");
  if (!form) return;

  const save = $("#save");
  const formError = $("#form-error");
  const toast = $("#toast");
  let timer = 0;

  const CHECK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';
  const ALERT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v5"/><path d="M12 16v.1"/></svg>';

  function show(html, bad) {
    if (!toast) return;
    toast.className = "toast" + (bad ? " toast-bad" : "");
    toast.innerHTML = html;
    toast.dataset.show = "true";
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.dataset.show = "false";
    }, 2600);
  }

  function clearErrors() {
    formError.hidden = true;
    form.querySelectorAll(".err").forEach(function (n) {
      n.hidden = true;
      n.textContent = "";
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (n) {
      n.removeAttribute("aria-invalid");
    });
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearErrors();

    save.disabled = true;
    save.textContent = "Saving…";

    try {
      const res = await window.Shelf.postForm(
        "/api/account",
        {
          display_name: form.display_name.value.trim(),
          handle: form.handle.value.trim(),
          avatar_url: form.avatar_url.value.trim(),
        },
        "PUT",
        true
      );

      if (res.ok) {
        show(CHECK + "<span>Saved — all your pages now show this</span>");
      } else {
        const body = res.data || {};
        if (body.field) {
          const err = $("#err-" + body.field);
          const input = $("#" + body.field);
          if (err) {
            err.textContent = body.error;
            err.hidden = false;
          }
          if (input) input.setAttribute("aria-invalid", "true");
        } else {
          formError.textContent = body.error || "Could not save. Try again.";
          formError.hidden = false;
        }
      }
    } catch {
      show(ALERT + "<span>Network error — nothing was saved</span>", true);
    } finally {
      save.disabled = false;
      save.textContent = "Save changes";
    }
  });

  const signout = $("#signout");
  if (signout) {
    signout.addEventListener("click", async function () {
      signout.disabled = true;
      try {
        await window.Shelf.postForm("/api/auth/logout", {}, "POST", true);
      } catch {
        /* the cookie clearing is the server's job; go to login regardless */
      }
      location.assign("/login");
    });
  }
})();
