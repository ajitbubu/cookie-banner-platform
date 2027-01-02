// The "Detailed" banner layout: category switches in the banner and a cookie table for each
// category. It rearranges what the SDK draws, so the SDK still records every choice.
// Like siteRuntime.js, this is copied as text into consent-banner.js: no imports, ASCII only.

const CSS = `
.cc-banner { display: grid; grid-template-columns: 136px 88px minmax(0, 1fr) 250px; align-items: center; gap: 0 24px; padding: 0; max-height: 90vh; overflow: auto; }
.cc-banner > * { min-width: 0; }
.cc-banner::before { content: ""; grid-area: 2 / 1 / 3 / -1; align-self: stretch; background: var(--cc-surface); border-top: 1px solid var(--cc-border); }
.dl-logo { display: block; object-fit: contain; }
.cc-banner > .dl-logo { grid-area: 1 / 1; justify-self: center; max-width: 104px; max-height: 88px; margin-left: 24px; }
.dl-main { grid-area: 1 / 2 / 2 / 4; padding: 22px 0 18px; }
.dl-main:first-child { grid-column-start: 1; padding-left: 32px; }
.dl-main h2 { margin: 0 0 8px; font-size: 16px; line-height: 1.3; font-weight: 600; color: var(--cc-heading-color); }
.dl-main a, .cc-title a { color: var(--cc-accent); font-weight: 500; }
.dl-gpc { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 13px; font-weight: 500; }
.dl-gpc svg { color: var(--cc-success); flex: none; }
.cc-banner .cc-actions { grid-area: 1 / 4; flex-direction: column; gap: 10px; padding: 22px 32px 18px 0; }
.cc-banner .cc-actions button { width: 100%; }
.dl-picks { grid-area: 2 / 2 / 3 / 5; display: flex; flex-wrap: wrap; gap: 0 12px; margin: 0 150px 0 22px; padding: 10px 0; }
.dl-pick { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 13px; font-weight: 500; }
label.dl-pick { cursor: pointer; }
.dl-powered { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
.dl-powered img { height: 26px; padding: 2px 4px; border-radius: 4px; background: #fff; }
.cc-banner .dl-powered { grid-area: 2 / 1; width: 172px; padding-left: 32px; flex-wrap: wrap; gap: 2px 8px; }
button.dl-details { grid-area: 2 / 4; justify-self: end; margin-right: 32px; display: flex; align-items: center; gap: 6px; border: 0; background: none; color: var(--cc-accent); font-size: 13px; font-weight: 600; padding: 0 4px; }
button.dl-details:hover { text-decoration: underline; }
.cc-badge { display: inline-flex; align-items: center; gap: 5px; text-transform: uppercase; font-size: 11px; color: var(--cc-fg); background: var(--cc-bg); border-color: var(--cc-border); border-radius: 4px; padding: 3px 8px; }

.cc-modal { max-width: 760px; padding: 0; overflow: hidden; display: flex; flex-direction: column; }
.cc-modal-header { align-items: flex-start; gap: 16px; margin: 0; padding: 20px 20px 16px 24px; border-bottom: 1px solid var(--cc-border); }
.cc-title { align-items: flex-start; gap: 16px; }
.cc-title .dl-logo { max-width: 72px; max-height: 44px; }
.cc-title p { margin: 4px 0 0; max-width: 480px; font-size: 13px; line-height: 1.5; }
.cc-panel-categories { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 24px; }
.cc-panel-categories > .cc-gpc-notice { margin-top: 16px; color: var(--cc-fg); }
.cc-card { border: 0; border-bottom: 1px solid var(--cc-border); border-radius: 0; background: none; margin: 0; padding: 14px 0; }
.cc-card:last-child { border-bottom: 0; }
.cc-card-head { margin: 0; }
.cc-card-head h3 { flex: 1; min-width: 0; }
button.dl-open { display: flex; align-items: center; gap: 10px; width: 100%; padding: 0; border: 0; background: none; color: inherit; font-size: 14px; font-weight: 600; text-align: left; }
.dl-open svg { flex: none; transition: transform .15s; }
.dl-open[aria-expanded="true"] svg { transform: rotate(90deg); }
.dl-open small { font-size: 12px; font-weight: 400; }
.cc-card-desc { margin: 0 60px 0 28px; font-size: 13px; color: var(--cc-fg); }
.dl-cookies { margin-top: 12px; padding: 4px 12px; border-radius: 12px; background: var(--cc-surface); font-size: 12px; line-height: 1.45; }
.dl-cookies table { width: 100%; border-collapse: collapse; }
.dl-cookies th { padding: 10px 8px; text-align: left; font-size: 11px; letter-spacing: .05em; text-transform: uppercase; }
.dl-cookies td { padding: 9px 8px; border-top: 1px solid var(--cc-border); overflow-wrap: anywhere; }
.dl-cookies td:first-child { font-family: ui-monospace, Menlo, monospace; font-weight: 500; }
.dl-cookies p { margin: 8px; }
.cc-modal-actions { align-items: center; margin: 0; padding: 14px 24px; border-top: 1px solid var(--cc-border); background: var(--cc-surface); }
.cc-modal-actions p { flex: 1 1 180px; margin: 0; font-size: 12px; line-height: 1.4; }
.cc-modal-actions button { flex: 0 1 auto; }
.cc-modal > .dl-powered { justify-content: flex-end; padding: 8px 24px; border-top: 1px solid var(--cc-border); }

@media (max-width: 860px) {
  .cc-banner { display: flex; flex-direction: row; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding: 18px; border-radius: 20px 20px 0 0; }
  .cc-banner.cc-pos-top { border-radius: 0 0 20px 20px; }
  .cc-banner::before { content: none; }
  .cc-banner > .dl-logo { margin: 0; max-height: 40px; }
  .dl-main, .dl-main:first-child { flex: 1 1 100%; padding: 0; }
  .dl-picks { flex: 1 1 100%; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0 20px; padding: 6px 0; border: solid var(--cc-border); border-width: 1px 0; }
  .dl-pick { justify-content: space-between; }
  .cc-banner .cc-actions { flex: 1 1 100%; display: grid; grid-template-columns: 1fr 1fr; padding: 0; }
  .cc-banner .cc-actions button:first-child { grid-column: 1 / -1; }
  .cc-banner .dl-powered { width: auto; padding: 0; }
  button.dl-details { margin: 0; }
}
@media (max-width: 600px) {
  .dl-pick .cc-badge { font-size: 0; gap: 0; padding: 4px; }
  .cc-overlay { padding: 12px; }
  .cc-modal { height: 100%; max-height: none; }
  .cc-modal-header { padding: 14px 10px 12px 18px; }
  .cc-panel-categories { padding: 0 18px; }
  .cc-card-desc { margin-right: 0; }
  .cc-modal-actions { display: grid; grid-template-columns: 1fr 1fr; padding: 12px 18px; }
  .cc-modal-actions p { display: none; }
  .cc-modal-actions [data-save] { grid-column: 1 / -1; order: -1; }
  .cc-modal > .dl-powered { justify-content: center; }
  .dl-cookies thead { display: none; }
  .dl-cookies table, .dl-cookies tbody, .dl-cookies tr, .dl-cookies td { display: block; }
  .dl-cookies tr { padding: 8px 0; }
  .dl-cookies tr + tr { border-top: 1px solid var(--cc-border); }
  .dl-cookies td { border: 0; padding: 2px 0; }
  .dl-cookies td:not(:first-child)::before { content: attr(data-label) ": "; }
}
@media (prefers-reduced-motion: reduce) { .dl-open svg { transition: none; } }
`;

const ICONS = {
  check: ["M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z", "m9 12 2 2 4-4"],
  lock: ["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"],
  right: ["m9 18 6-6-6-6"],
};

/** Returns a function that undoes the layout; the preview uses it when settings change. */
export function detailedLayout(instance, config, look) {
  const root = document.querySelector("[data-cookie-consent-root]").shadowRoot;
  const L = config.labels;
  let returnTo = null;

  // Text is always set as text, never as HTML.
  function el(tag, className, ...children) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    e.append(...children);
    return e;
  }
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) svg.setAttribute(k, v);
    for (const d of ICONS[name]) svg.appendChild(document.createElementNS(ns, "path")).setAttribute("d", d);
    return svg;
  }
  function image(src, alt, className) {
    const img = el("img", className);
    img.src = src;
    img.alt = alt;
    return img;
  }
  const logo = () => (look.logo ? [image(look.logo, "", "dl-logo")] : []);
  const powered = () => el("div", "dl-powered", "Powered by", image(look.badge, "Data Safeguard", ""));
  function withPolicy(p) {
    if (!config.policyUrl) return p;
    const a = el("a", "", L.policyLinkText);
    a.href = config.policyUrl;
    a.target = "_blank";
    a.rel = "noopener";
    p.append(" ", a);
    return p;
  }

  function dressBanner(banner) {
    const text = banner.querySelector("p");
    const actions = banner.querySelector(".cc-actions");
    const [details, reject, accept] = actions.children;

    const main = el("div", "dl-main", el("h2", "", look.title), withPolicy(text));
    if (config.honorGpc !== false) main.append(el("div", "dl-gpc", icon("check"), "The GPC signal is honored"));

    const picks = el("div", "dl-picks");
    picks.setAttribute("role", "group");
    picks.setAttribute("aria-label", L.modalTitle);
    for (const key of ["necessary", "functional", "analytics", "marketing"]) {
      const name = L.categoryNames[key];
      if (key === "necessary") {
        picks.append(el("div", "dl-pick", name, el("span", "cc-badge", icon("lock"), L.alwaysActive)));
        continue;
      }
      const input = el("input");
      input.type = "checkbox";
      input.checked = config.categories[key].enabled;
      input.setAttribute("data-pick", key);
      picks.append(el("label", "dl-pick", name, el("span", "cc-switch", input, el("span", "cc-slider"))));
    }

    const selection = el("button", "cc-primary", L.savePreferences);
    selection.type = "button";
    // The SDK only saves a partial choice from its window, so open it, copy the switches and save.
    // This all happens before the browser paints: the visitor never sees the window.
    selection.addEventListener("click", () => {
      instance.openPreferences();
      dress();
      root.querySelector("[data-save]").click();
    });
    actions.replaceChildren(accept, selection, reject);
    details.className = "dl-details";
    details.append(icon("right"));
    details.addEventListener("click", () => (returnTo = details));
    banner.replaceChildren(...logo(), main, picks, actions, powered(), details);
  }

  function dressWindow(dialog) {
    const title = dialog.querySelector(".cc-title");
    const intro = el("p", "", "Choose which categories of cookies you allow. Expand a category to see every cookie it sets.");
    title.replaceChildren(...logo(), el("div", "", title.querySelector("h2"), withPolicy(intro)));

    const panel = dialog.querySelector(".cc-panel-categories");
    // Without a privacy signal this note only repeats the banner. With one, it explains what happened.
    if (!panel.querySelector(".cc-gpc-honored")) panel.querySelector(".cc-gpc-notice")?.remove();

    const cards = [...panel.querySelectorAll(".cc-card")]; // in the SDK's order
    const byKey = { necessary: cards[0], analytics: cards[1], functional: cards[2], marketing: cards[3] };
    for (const key of ["necessary", "functional", "analytics", "marketing"]) {
      const card = byKey[key];
      panel.append(card);
      card.querySelector(".cc-view-link").remove();
      card.querySelector(".cc-badge")?.prepend(icon("lock"));

      // The banner's switch and this one show the same choice.
      const input = card.querySelector("input");
      const twin = root.querySelector(`[data-pick="${key}"]`);
      if (input && twin) {
        input.checked = twin.checked;
        input.addEventListener("change", () => (twin.checked = input.checked));
      }

      const { cookies } = config.categories[key];
      const list = el("div", "dl-cookies", cookies.length ? cookieTable(cookies) : el("p", "", L.noCookies));
      list.hidden = true;
      const heading = card.querySelector("h3");
      const open = el("button", "dl-open", icon("right"), heading.textContent, el("small", "", cookies.length === 1 ? "1 cookie" : `${cookies.length} cookies`));
      open.type = "button";
      open.setAttribute("aria-expanded", "false");
      open.addEventListener("click", () => {
        list.hidden = !list.hidden;
        open.setAttribute("aria-expanded", String(!list.hidden));
      });
      heading.replaceChildren(open);
      card.append(list);
    }

    const footer = dialog.querySelector(".cc-modal-actions");
    const [reject, accept, save] = footer.children;
    reject.textContent = L.rejectAll;
    reject.className = "cc-primary"; // refusing must be as easy as accepting
    save.setAttribute("data-save", "");
    const days = config.expiryDays || 182; // the SDK's default
    const time = days < 60 ? `${days} days` : `${Math.round(days / 30.4)} months`;
    footer.replaceChildren(el("p", "", `Your choice is stored for ${time}. You can change it any time with the cookie button.`), reject, save, accept);
    dialog.append(powered());
  }

  function cookieTable(cookies) {
    const columns = [[L.columns.name, "name"], [L.columns.provider, "provider"], ["Purpose", "purpose"], [L.columns.expiry, "duration"]];
    const head = el("tr", "", ...columns.map(([label]) => {
      const th = el("th", "", label);
      th.scope = "col";
      return th;
    }));
    const rows = cookies.map((c) => el("tr", "", ...columns.map(([label, field]) => {
      const td = el("td", "", c[field] || "Not stated");
      td.setAttribute("data-label", label);
      return td;
    })));
    return el("table", "", el("thead", "", head), el("tbody", "", ...rows));
  }

  function dress() {
    for (const [selector, fn] of [[".cc-banner", dressBanner], [".cc-modal", dressWindow]]) {
      const node = root.querySelector(selector + ":not([data-detailed])");
      if (!node) continue;
      node.setAttribute("data-detailed", "");
      fn(node);
    }
    // The SDK returns focus while the banner is still inert, so it is lost. Do it again here.
    if (returnTo && !root.querySelector(".cc-overlay")) {
      returnTo.focus();
      returnTo = null;
    }
  }

  const style = el("style", "", CSS);
  root.append(style);
  dress();
  const watch = new MutationObserver(dress);
  watch.observe(root, { childList: true });
  return () => {
    watch.disconnect();
    style.remove();
  };
}
