import "./tutorial.css";

const KEY = "qyx-ecosystem:tutorial:v1";
export function initTutorial() {
  const root = document.documentElement;
  const prompt = document.querySelector("#tutorial-prompt");
  const dialog = document.querySelector("#tutorial-dialog");
  const replay = document.querySelector("#tutorial-replay");
  const start = document.querySelector("#tutorial-start");
  const next = document.querySelector("#tutorial-next");
  const previous = document.querySelector("#tutorial-previous");
  const fullscreen = document.querySelector("#tutorial-fullscreen");
  const status = document.querySelector("#tutorial-fullscreen-status");
  const steps = [
    {
      title: "Your ecosystem, without distractions.",
      text: "Use Fullscreen to give the explorer your whole display. It is always optional: this guide and every feature work in a normal window too.",
      icon: "01",
      hint: "Fullscreen is your choice. Exit using the header control or your browser’s Escape key.",
    },
    {
      title: "Find your next starting point.",
      text: "Use the bottom navigation to move between Overview, Highlights, Directory and Start here. Search and category filters work together to narrow the directory.",
      icon: "02",
      hint: "Tip: press / outside a text field to focus search. You can turn this shortcut off in Visual editions.",
    },
    {
      title: "Make the experience yours.",
      text: "Open Visual editions to choose from fifteen appearances. Your search and open product stay in place. Pause motion or reduce transparency whenever you prefer.",
      icon: "03",
      hint: "Select any product to inspect its destinations. Escape closes its details and returns focus.",
    },
  ];
  let dismissed = false;
  let snoozed = false;
  let step = 0;
  let source = replay;
  let ownedFullscreen = false;
  let starting = false;
  let invitationReady = false;
  let restacking = false;
  try {
    dismissed = localStorage.getItem(KEY) === "dismissed";
  } catch {}
  function remember() {
    dismissed = true;
    try {
      localStorage.setItem(KEY, "dismissed");
    } catch {}
  }
  function updatePrompt() {
    // Never compete with a modal, typing, mobile navigation or keyboard focus.
    const active = document.activeElement;
    const busy =
      document.querySelector("dialog[open]") ||
      document.hidden ||
      document.querySelector("#main-nav.open") ||
      (active && active !== document.body && !prompt.contains(active));
    prompt.hidden =
      !invitationReady || dismissed || snoozed || !!busy || starting;
  }
  function render() {
    const current = steps[step];
    document.querySelector("#tutorial-title").textContent = current.title;
    document.querySelector("#tutorial-description").textContent = current.text;
    document.querySelector("#tutorial-hint").textContent = current.hint;
    document.querySelector("#tutorial-number").textContent = current.icon;
    document.querySelector("#tutorial-progress").textContent =
      `Step ${step + 1} of ${steps.length}`;
    previous.disabled = step === 0;
    next.textContent = step === steps.length - 1 ? "Start exploring" : "Next";
    document.querySelectorAll("[data-tutorial-step]").forEach((item, index) => {
      item.toggleAttribute("data-current", index === step);
      item.setAttribute("aria-current", index === step ? "step" : "false");
    });
  }
  function syncFullscreen() {
    const active = document.fullscreenElement === root;
    fullscreen.hidden = !document.fullscreenEnabled || !root.requestFullscreen;
    start.textContent = fullscreen.hidden
      ? "Start quick tour"
      : "Start fullscreen tour";
    fullscreen.textContent = active ? "Exit fullscreen" : "Enter fullscreen";
    fullscreen.setAttribute("aria-pressed", String(active));
    if (!active) ownedFullscreen = false;
  }
  async function requestFullscreen() {
    if (
      !document.fullscreenEnabled ||
      !root.requestFullscreen ||
      document.fullscreenElement
    )
      return;
    try {
      await root.requestFullscreen();
      if (!dialog.open) {
        await document.exitFullscreen();
        return;
      }
      // Fullscreen promotes the root above an already-open modal in the top
      // layer. Reopen the modal above that root so the guide stays visible.
      restacking = true;
      dialog.close();
      dialog.showModal();
      document.querySelector("#tutorial-close").focus({ preventScroll: true });
      ownedFullscreen = true;
      status.textContent = "Fullscreen is on. You can leave it at any time.";
    } catch {
      status.textContent =
        "Fullscreen is unavailable here. Continue the guide in this window.";
    }
    syncFullscreen();
  }
  async function open(event, useFullscreen = false) {
    if (starting || dialog.open || document.querySelector("dialog[open]"))
      return;
    source = event.currentTarget;
    starting = true;
    // The popup is nonmodal until the user explicitly starts the guide.
    prompt.hidden = true;
    step = 0;
    render();
    status.textContent = "";
    remember();
    dialog.showModal();
    document.querySelector("#tutorial-close").focus({ preventScroll: true });
    if (useFullscreen) await requestFullscreen();
    starting = false;
    syncFullscreen();
  }
  document.querySelector("#tutorial-dismiss").addEventListener("click", () => {
    remember();
    document.querySelector("#jump-search").focus({ preventScroll: true });
    updatePrompt();
  });
  start.addEventListener("click", (event) => open(event, true));
  document
    .querySelector("#tutorial-windowed")
    .addEventListener("click", (event) => open(event));
  replay.addEventListener("click", (event) => open(event));
  previous.addEventListener("click", () => {
    if (step > 0) {
      step--;
      render();
    }
  });
  next.addEventListener("click", () => {
    if (step === steps.length - 1) dialog.close();
    else {
      step++;
      render();
    }
  });
  document
    .querySelector("#tutorial-close")
    .addEventListener("click", () => dialog.close());
  fullscreen.addEventListener("click", async () => {
    if (document.fullscreenElement === root) {
      try {
        await document.exitFullscreen();
      } catch {
        status.textContent = "Use your browser’s fullscreen control to exit.";
      }
    } else await requestFullscreen();
  });
  dialog.addEventListener("close", async () => {
    if (restacking && dialog.open) {
      restacking = false;
      return;
    }
    // Only release fullscreen entered by this guide, not an existing user session.
    if (ownedFullscreen && document.fullscreenElement === root) {
      try {
        await document.exitFullscreen();
      } catch {}
    }
    ownedFullscreen = false;
    (source?.isConnected && !prompt.contains(source)
      ? source
      : document.querySelector("#jump-search")
    ).focus({
      preventScroll: true,
    });
    updatePrompt();
  });
  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("focusin", updatePrompt);
  document.addEventListener("visibilitychange", updatePrompt);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !prompt.hidden && !dialog.open) {
      snoozed = true;
      updatePrompt();
    }
  });
  new MutationObserver(updatePrompt).observe(document.body, {
    attributes: true,
    subtree: true,
    attributeFilter: ["open", "class"],
  });
  // Delay only the invitation, never the content. No focus or automatic fullscreen.
  prompt.hidden = true;
  setTimeout(() => {
    invitationReady = true;
    updatePrompt();
  }, 1500);
  syncFullscreen();
}
