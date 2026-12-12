/* Campaign analytics page: copy the public link. */
(function () {
  "use strict";

  const { $, copyText } = window.Shelf;
  const toast = $("#toast");
  let timer = 0;

  const CHECK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';

  function show(html) {
    if (!toast) return;
    toast.innerHTML = html;
    toast.dataset.show = "true";
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.dataset.show = "false";
    }, 2400);
  }

  document.addEventListener("click", async function (event) {
    const btn = event.target.closest("[data-copy]");
    if (!btn) return;
    const ok = await copyText(location.origin + btn.dataset.copy);
    if (ok) show(CHECK + "<span>Link copied</span>");
  });
})();
