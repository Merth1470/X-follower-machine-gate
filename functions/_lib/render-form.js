// The campaign form and its live preview, shared by create and edit.

import { attr, escape } from "./http.js";
import { icon } from "./ui.js";

const KINDS = [
  ["file", "File"],
  ["repo", "Repository"],
  ["prompts", "Prompts"],
  ["template", "Template"],
  ["guide", "Guide"],
  ["link", "Link"],
];

const ACCENTS = [
  ["ember", "Ember", "var(--accent-ember)"],
  ["moss", "Moss", "var(--accent-moss)"],
  ["slate", "Slate", "var(--accent-slate)"],
  ["plum", "Plum", "var(--accent-plum)"],
];

function fieldError(id) {
  return `<p class="err" id="err-${id}" hidden></p>`;
}

export function renderForm(campaign, { user = null } = {}) {
  const isEdit = Boolean(campaign);
  const v = campaign || {
    title: "",
    description: "",
    resource_url: "",
    resource_label: "",
    resource_kind: "file",
    profile_url: user && user.handle ? `https://x.com/${user.handle}` : "",
    post_url: "",
    gate: "follow",
    accent: "ember",
    status: "live",
    slug: "",
  };

  const kindOptions = KINDS.map(
    ([value, label]) =>
      `<option value="${value}"${v.resource_kind === value ? " selected" : ""}>${label}</option>`
  ).join("");

  const accents = ACCENTS.map(
    ([value, label]) => `<label>
      <input type="radio" name="accent" value="${value}"${v.accent === value ? " checked" : ""}>
      <span class="swatch"><span class="dot dot-${value}" aria-hidden="true"></span>${label}</span>
    </label>`
  ).join("");

  return `<form id="campaign-form" data-mode="${isEdit ? "edit" : "create"}" novalidate>
    ${isEdit ? `<input type="hidden" name="id" value="${attr(campaign.id)}">` : ""}

    <div class="panel">
      <div class="panel-title">The resource</div>

      <div class="field">
        <label class="label" for="title">Title</label>
        <input class="input" id="title" name="title" maxlength="90" required
               value="${attr(v.title)}" placeholder="Claude Code skill pack"
               aria-describedby="hint-title">
        <p class="hint" id="hint-title">The headline on the page. Say what the thing is.</p>
        ${fieldError("title")}
      </div>

      <div class="field">
        <label class="label" for="description">Description <span class="muted">(optional)</span></label>
        <textarea class="textarea" id="description" name="description" maxlength="400" rows="3"
                  placeholder="Three skills I use every day. Save the zip, unzip it into ~/.claude/skills."
                  aria-describedby="hint-description">${escape(v.description)}</textarea>
        <p class="hint" id="hint-description"><span id="desc-count">0</span>/400 — one or two lines about what they get.</p>
        ${fieldError("description")}
      </div>

      <div class="grid-2">
        <div class="field">
          <label class="label" for="resource_kind">Kind</label>
          <select class="select" id="resource_kind" name="resource_kind">${kindOptions}</select>
        </div>
        <div class="field">
          <label class="label" for="resource_label">Button label <span class="muted">(optional)</span></label>
          <input class="input" id="resource_label" name="resource_label" maxlength="60"
                 value="${attr(v.resource_label)}" placeholder="the skill pack">
        </div>
      </div>

      <div class="field mb-0">
        <label class="label" for="resource_url">Resource link</label>
        <input class="input" id="resource_url" name="resource_url" type="url" required
               value="${attr(v.resource_url)}" placeholder="https://github.com/you/repo/releases/download/v1/pack.zip"
               aria-describedby="hint-resource">
        <p class="hint" id="hint-resource">Where the file actually lives. Shelf links to it and never copies or stores it.</p>
        ${fieldError("resource_url")}
      </div>
    </div>

    <div class="panel">
      <div class="panel-title">Where it came from</div>

      <div class="field">
        <label class="label" for="profile_url">Your X profile</label>
        <input class="input" id="profile_url" name="profile_url" required
               value="${attr(v.profile_url)}" placeholder="x.com/yourname"
               aria-describedby="hint-profile">
        <p class="hint" id="hint-profile">Shown on the page so visitors can find you.</p>
        ${fieldError("profile_url")}
      </div>

      <div class="field mb-0">
        <label class="label" for="post_url">The X post <span class="muted">(optional)</span></label>
        <input class="input" id="post_url" name="post_url"
               value="${attr(v.post_url)}" placeholder="https://x.com/yourname/status/1234567890"
               aria-describedby="hint-post">
        <p class="hint" id="hint-post">Adds an "Original post" button. Use the post's share link.</p>
        ${fieldError("post_url")}
      </div>
    </div>

    <div class="panel">
      <div class="panel-title">Page settings</div>

      <div class="grid-2">
        <div class="field">
          <label class="label" for="slug">Link ending <span class="muted">(optional)</span></label>
          <input class="input" id="slug" name="slug" maxlength="59"
                 value="${attr(v.slug)}" placeholder="skill-pack">
          <p class="hint">Becomes /c/… Leave blank to build one from the title.</p>
          ${fieldError("slug")}
        </div>
        <div class="field">
          <span class="label">Status</span>
          <div class="seg">
            <label><input type="radio" name="status" value="live"${v.status === "live" ? " checked" : ""}><span>Live</span></label>
            <label><input type="radio" name="status" value="paused"${v.status === "paused" ? " checked" : ""}><span>Paused</span></label>
          </div>
          <p class="hint">Paused pages show an ended state and stop counting.</p>
        </div>
      </div>

      <div class="field">
        <span class="label">Before the file opens</span>
        <div class="seg">
          <label><input type="radio" name="gate" value="follow"${v.gate === "follow" ? " checked" : ""}><span>Follower gate</span></label>
          <label><input type="radio" name="gate" value="off"${v.gate === "off" ? " checked" : ""}><span>Direct link</span></label>
        </div>
        <p class="hint">The gate asks for the link of the post they came from, then opens X's follow window, then the file. It uses the X handle on your account. Direct link opens the file straight away.</p>
      </div>

      <div class="field mb-0">
        <span class="label">Accent</span>
        <div class="accents">${accents}</div>
        <p class="hint">One thin bar and the button. Nothing else changes colour.</p>
      </div>
    </div>

    <div class="notice notice-bad" id="form-error" hidden role="alert"></div>

    <div class="form-foot">
      <a class="btn btn-quiet" href="/dashboard">${icon("arrowLeft", 15)}Back</a>
      <div class="row">
        ${isEdit ? `<a class="btn btn-quiet" href="/c/${attr(campaign.slug)}" target="_blank" rel="noopener">${icon("external", 15)}View page</a>` : ""}
        <button class="btn" type="submit" id="save">${isEdit ? "Save changes" : "Create campaign"}</button>
      </div>
    </div>
  </form>`;
}

export function renderPreview({ user = null } = {}) {
  const name = user && (user.display_name || user.handle) ? (user.display_name || user.handle) : "";
  return `<div class="preview-col">
    <div class="preview-label"><span>Preview</span><span>Updates as you type</span></div>
    <div class="mini-card" data-name="${attr(name)}" data-handle="${attr((user && user.handle) || "")}">
      <div class="mini-accent" id="mini-accent"></div>
      <div class="mini-in">
        <div class="mini-creator">
          <span class="avatar-fallback" id="mini-initials">—</span>
          <span>
            <span class="mini-name" id="mini-name">Your name</span>
            <span class="mini-handle" id="mini-handle">@handle</span>
          </span>
        </div>
        <div class="mini-kind" id="mini-kind">File</div>
        <div class="mini-title" id="mini-title">Your title appears here</div>
        <p class="mini-desc" id="mini-desc" hidden></p>
        <p class="mini-gate" id="mini-gate">Follower gate — paste the post link, then follow</p>
        <div class="mini-btn" id="mini-btn">Open the file</div>
      </div>
    </div>
    <p class="steps-hint">
      Saving publishes the page immediately. You can change everything except the link ending later
      without breaking a post you have already published.
    </p>
  </div>`;
}
