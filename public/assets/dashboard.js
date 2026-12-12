/* Dashboard: copy links, delete a campaign behind a confirmation. */
(function () {
  "use strict";

  const { $, $$, copyText } = window.Shelf;

  const toast = $("#toast");
  let toastTimer = 0;

  function showToast(message, bad) {
    if (!toast) return;
    toast.className = "toast" + (bad ? " toast-bad" : "");
    toast.innerHTML = message;
    toast.dataset.show = "true";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.dataset.show = "false";
    }, 2600);
  }

  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';
  const ALERT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v5"/><path d="M12 16v.1"/></svg>';

  // copy a campaign link
  document.addEventListener("click", async function (event) {
    const btn = event.target.closest('[data-act="copy"]');
    if (!btn) return;
    const url = location.origin + btn.dataset.path;
    const ok = await copyText(url);
    showToast(ok ? CHECK + "<span>Link copied</span>" : ALERT + "<span>Copy failed — select the link instead</span>", !ok);
  });

  // delete flow
  const dialog = $("#confirm-delete");
  const confirmBtn = $("#confirm-delete-btn");
  let pendingId = "";

  document.addEventListener("click", function (event) {
    const btn = event.target.closest('[data-act="delete"]');
    if (btn) {
      const row = btn.closest(".camp");
      pendingId = row ? row.dataset.id : "";
      if (dialog && pendingId) dialog.showModal();
      return;
    }
    if (event.target.closest("[data-close]") && dialog) {
      dialog.close();
      pendingId = "";
    }
  });

  if (dialog) {
    dialog.addEventListener("click", function (event) {
      // click on the backdrop closes
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", function () {
      pendingId = "";
    });
  }

  if (confirmBtn) {
    confirmBtn.addEventListener("click", async function () {
      if (!pendingId) return;
      confirmBtn.disabled = true;
      confirmBtn.textContent = "Deleting…";
      try {
        const res = await window.Shelf.postForm("/api/campaign", { id: pendingId }, "DELETE", true);
        if (res.ok) {
          const row = document.querySelector('.camp[data-id="' + pendingId + '"]');
          if (row) row.remove();
          if (dialog) dialog.close();
          showToast(CHECK + "<span>Campaign deleted</span>", false);
          // an empty list deserves the empty state, so reload once
          if (!$(".camp")) setTimeout(function () { location.reload(); }, 700);
        } else {
          showToast(ALERT + "<span>" + ((res.data && res.data.error) || "Could not delete it") + "</span>", true);
        }
      } catch {
        showToast(ALERT + "<span>Network error — nothing was deleted</span>", true);
      } finally {
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Delete permanently";
      }
    });
  }

  // Escape closes the dialog (native), but make sure focus returns sensibly
  void $$;
})();
