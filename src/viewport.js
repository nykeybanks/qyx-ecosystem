// Progressive viewport controls: native document scrolling remains the fallback.
export function initViewport(products) {
  const root = document.documentElement;
  const header = document.querySelector(".site-header");
  const fullscreen = document.querySelector("#fullscreen-toggle");
  const status = document.querySelector("#viewport-status");
  const sections = ["overview", "spotlight", "ecosystem", "journey"].map((id) =>
    document.getElementById(id),
  );
  const links = [...document.querySelectorAll(".section-navigation a")];
  const search = document.querySelector("#search");
  document.querySelector("#family-total").textContent = products.length;
  document.querySelector("#project-total").textContent = products.reduce(
    (total, p) => total + p.projects.length,
    0,
  );

  new ResizeObserver(() => {
    root.style.setProperty(
      "--header-height",
      `${header.getBoundingClientRect().height}px`,
    );
  }).observe(header);
  const navigation = document.querySelector(".section-navigation");
  new ResizeObserver(() => {
    root.style.setProperty(
      "--navigation-space",
      `${navigation.getBoundingClientRect().height + 32}px`,
    );
  }).observe(navigation);

  // Reading position, not URL mutation: product hashes and theme state stay independent.
  let queued = false;
  function markSection() {
    queued = false;
    const marker = Math.max(
      header.getBoundingClientRect().bottom + 24,
      innerHeight * 0.4,
    );
    const active =
      sections
        .filter((section) => section.getBoundingClientRect().top <= marker)
        .at(-1) || sections[0];
    links.forEach((link) => {
      if (link.hash === `#${active.id}`)
        link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function queueSection() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(markSection);
    }
  }
  addEventListener("scroll", queueSection, { passive: true });
  addEventListener("resize", queueSection);
  markSection();
  links.forEach((link) =>
    link.addEventListener("click", () => {
      document.querySelector(link.hash).focus({ preventScroll: true });
    }),
  );

  function focusSearch() {
    // Never steal focus from a native modal or interfere with its focus trap.
    if (document.querySelector("dialog[open]")) return;
    // Center the input itself; scrolling only its section can leave it offscreen
    // in a short landscape viewport while preventScroll focus preserves that state.
    search.scrollIntoView({ block: "center" });
    search.focus({ preventScroll: true });
    document.querySelector("#main-nav").classList.remove("open");
    document
      .querySelector("#menu-toggle")
      .setAttribute("aria-expanded", "false");
    document
      .querySelector("#menu-toggle")
      .setAttribute("aria-label", "Open navigation");
  }
  document.querySelector("#jump-search").addEventListener("click", focusSearch);
  let shortcutEnabled = true;
  try {
    shortcutEnabled =
      localStorage.getItem("qyx-ecosystem:search-shortcut:v1") !== "off";
  } catch {}
  const shortcutLabel = document.createElement("label");
  const shortcut = document.createElement("input");
  shortcut.type = "checkbox";
  shortcut.id = "search-shortcut";
  shortcut.checked = shortcutEnabled;
  shortcutLabel.append(
    shortcut,
    root.lang.startsWith("fr")
      ? " Activer le raccourci de recherche /"
      : " Enable / search shortcut",
  );
  document.querySelector(".appearance-settings").append(shortcutLabel);
  shortcut.addEventListener("change", () => {
    shortcutEnabled = shortcut.checked;
    try {
      localStorage.setItem(
        "qyx-ecosystem:search-shortcut:v1",
        shortcutEnabled ? "on" : "off",
      );
    } catch {}
  });
  document.addEventListener("keydown", (event) => {
    if (
      !shortcutEnabled ||
      event.key !== "/" ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing ||
      event.target.closest(
        'input,textarea,select,[contenteditable]:not([contenteditable="false"])',
      ) ||
      document.querySelector("dialog[open]")
    )
      return;
    event.preventDefault();
    focusSearch();
  });

  // Browser fullscreen is opt-in, not required for the viewport-fit composition.
  if (document.fullscreenEnabled && root.requestFullscreen)
    fullscreen.hidden = false;
  function syncFullscreen() {
    const active = document.fullscreenElement === root;
    fullscreen.setAttribute("aria-pressed", String(active));
    const label = active ? "Exit fullscreen" : "Fullscreen";
    fullscreen.querySelector("span").textContent = label;
    fullscreen.setAttribute("aria-label", label);
    fullscreen.title = label;
  }
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
      status.textContent = "";
    } catch {
      status.textContent =
        "Fullscreen is unavailable here. You can still explore the full page.";
    }
    syncFullscreen();
  });
  document.addEventListener("fullscreenchange", syncFullscreen);
  syncFullscreen();
}
