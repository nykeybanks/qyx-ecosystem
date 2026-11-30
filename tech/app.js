import { products, categories, filterProducts } from "./catalog.js";

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
function icon(name = "arrow") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#icon-${name}`);
  svg.append(use);
  return svg;
}
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
let paused = false;
try {
  paused = localStorage.getItem("qyx-tech-paused") === "true";
} catch {
  /* Private storage may be unavailable. */
}
function syncMotion() {
  const reduced = paused || motionPreference.matches || document.hidden;
  document.documentElement.classList.toggle("motion-off", reduced);
  $("#motion").setAttribute(
    "aria-pressed",
    String(paused || motionPreference.matches),
  );
  $("#motion").textContent = motionPreference.matches
    ? "Reduced motion"
    : paused
      ? "Resume motion"
      : "Pause motion";
}
$("#motion").addEventListener("click", () => {
  paused = !paused;
  try {
    localStorage.setItem("qyx-tech-paused", String(paused));
  } catch {
    /* Optional preference. */
  }
  syncMotion();
});
motionPreference.addEventListener("change", syncMotion);
document.addEventListener("visibilitychange", syncMotion);
syncMotion();
let scrollFrame;
function updateScroll() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(() => {
    $(".header").classList.toggle("is-scrolled", scrollY > 40);
    const offset =
      paused || motionPreference.matches
        ? 0
        : Math.min(scrollY, innerHeight) * 0.16;
    document.documentElement.style.setProperty("--hero-shift", `${offset}px`);
  });
}
addEventListener("scroll", updateScroll, { passive: true });
motionPreference.addEventListener("change", updateScroll);
$("#motion").addEventListener("click", updateScroll);
updateScroll();
const sectionLinks = all(".desktop-nav a");
const sectionObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      sectionLinks.forEach((link) => {
        if (link.hash === `#${entry.target.id}`)
          link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
  },
  { rootMargin: "-15% 0px -65% 0px", threshold: 0 },
);
all("#home, #vision, #technology, #north-america, #ecosystem").forEach(
  (section) => sectionObserver.observe(section),
);
let pointerFrame;
$(".hero").addEventListener("pointermove", (event) => {
  if (paused || motionPreference.matches || event.pointerType !== "mouse")
    return;
  cancelAnimationFrame(pointerFrame);
  pointerFrame = requestAnimationFrame(() => {
    document.documentElement.style.setProperty(
      "--px",
      String((event.clientX / innerWidth - 0.5) * 2),
    );
    document.documentElement.style.setProperty(
      "--py",
      String((event.clientY / innerHeight - 0.5) * 2),
    );
  });
});
$(".hero").addEventListener("pointerleave", () => {
  cancelAnimationFrame(pointerFrame);
  document.documentElement.style.setProperty("--px", "0");
  document.documentElement.style.setProperty("--py", "0");
});
const dialogOpeners = new WeakMap();
function openDialog(dialog, opener = document.activeElement) {
  dialogOpeners.set(dialog, opener);
  if (!dialog.open) dialog.showModal();
}
all("dialog").forEach((dialog) => {
  dialog.addEventListener("close", () =>
    dialogOpeners.get(dialog)?.focus({ preventScroll: true }),
  );
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
});
all("[data-close]").forEach((button) =>
  button.addEventListener("click", () =>
    document.getElementById(button.dataset.close).close(),
  ),
);
$("#menu").addEventListener("click", () => openDialog($("#navigation")));
all("#navigation a").forEach((link) =>
  link.addEventListener("click", () => {
    const target = document.querySelector(link.hash);
    dialogOpeners.delete($("#navigation"));
    $("#navigation").close();
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }),
);
$('a[href="#disclosures"]').addEventListener("click", (event) => {
  event.preventDefault();
  openDialog($("#disclosure-dialog"));
});
$("#year").textContent = new Date().getFullYear();

const disciplines = [
  {
    word: "AI",
    kicker: "QYX AI / INTELLIGENCE",
    title: "Room for your next big idea.",
    description:
      "Discover QYX AI projects and conversational interface experiments. Explore how intelligence takes shape across the ecosystem.",
    product: "ai",
  },
  {
    word: "OS",
    kicker: "QYXOS / WORKSPACE",
    title: "Your world. In a new workspace.",
    description:
      "Explore operating-system-inspired interfaces, workspace experiments and the QYXOS family. A fresh perspective on your digital day.",
    product: "qyxos",
  },
  {
    word: "PAY",
    kicker: "QYXPAY / FINANCE",
    title: "A different view of digital finance.",
    description:
      "Discover payment-interface and onboarding projects in the QYXpay family. These are independent project explorations, not an offer of financial services.",
    product: "pay",
  },
  {
    word: "PLAY",
    kicker: "QYX ARCADE / EXPERIENCES",
    title: "Make space for discovery.",
    description:
      "Step into the QYX Arcade collection of interactive web experiences and game-interface experiments. Curiosity is a good place to start.",
    product: "arcade",
  },
  {
    word: "Q",
    kicker: "Q SOCIAL / COMMUNITY",
    title: "Better ideas start with connection.",
    description:
      "Explore Q Social and community-focused interfaces. Discover the social side of the QuantumYield project collection.",
    product: "social",
  },
];
let selectedDiscipline = 0;
const tabs = all("[data-tech]");
function setDiscipline(index, focus = false) {
  selectedDiscipline = index;
  const item = disciplines[index];
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  });
  $("#tech-panel").setAttribute("aria-labelledby", tabs[index].id);
  $("#visual-word").textContent = item.word;
  $("#visual-number").textContent = `0${index + 1} — 05`;
  $("#tech-kicker").textContent = item.kicker;
  $("#tech-title").textContent = item.title;
  $("#tech-description").textContent = item.description;
  $("#tech-explore").replaceChildren(
    `Explore ${products.find((p) => p.id === item.product).title} `,
    icon(),
  );
  $(".tech-visual").style.background = [
    "radial-gradient(ellipse at 50% 30%,#e3eeee,#89b0aa 55%,#487574)",
    "radial-gradient(ellipse at 50% 30%,#ece9df,#a6b4bd 55%,#596976)",
    "radial-gradient(ellipse at 50% 30%,#e9e9cd,#acb888 55%,#698370)",
    "radial-gradient(ellipse at 50% 30%,#e0e3ef,#a2a9c0 55%,#626e8c)",
    "radial-gradient(ellipse at 50% 30%,#eee5df,#c1a9a1 55%,#876d6a)",
  ][index];
  if (focus) tabs[index].focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => setDiscipline(i));
  tab.addEventListener("keydown", (event) => {
    const index =
      event.key === "ArrowRight"
        ? (i + 1) % tabs.length
        : event.key === "ArrowLeft"
          ? (i + tabs.length - 1) % tabs.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? tabs.length - 1
              : null;
    if (index !== null) {
      event.preventDefault();
      setDiscipline(index, true);
    }
  });
});
const regionalCopy = [
  [
    "Ideas travel further.",
    "From digital workspaces to intelligent interfaces, explore a shared technology vision through a Canadian lens.",
  ],
  [
    "Possibility at a different scale.",
    "Explore an American lens on the QYX ecosystem: digital tools, creative experimentation and new ways to bring ambitious ideas into view.",
  ],
  [
    "A more connected perspective.",
    "Explore a Mexican lens on the same shared ambition: accessible discovery, creative interfaces and technology that invites participation.",
  ],
];
all("[data-region]").forEach((button, index) =>
  button.addEventListener("click", () => {
    all("[data-region]").forEach((item, i) =>
      item.setAttribute("aria-pressed", String(i === index)),
    );
    $("#region-index").textContent = `REGIONAL LENS / 0${index + 1}`;
    $("#region-title").textContent = regionalCopy[index][0];
    $("#region-copy").textContent = regionalCopy[index][1];
  }),
);
// Build options from the source inventory, not a separate category taxonomy.
$("#category").replaceChildren(
  ...categories.map((category) => new Option(category, category)),
);
function openProduct(id, opener = document.activeElement) {
  const product = products.find((item) => item.id === id);
  if (!product) return;
  $("#product-category").textContent = product.category;
  $("#product-title").textContent = product.title;
  $("#product-description").textContent = product.description;
  $("#project-links").replaceChildren(
    ...product.projects.map((project) => {
      const row = document.createElement("div");
      const name = document.createElement("span");
      name.textContent = project.name;
      row.append(name);
      if (project.url) {
        const link = document.createElement("a");
        link.href = project.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.append("Visit project ", icon());
        link.setAttribute(
          "aria-label",
          `Visit ${project.name} (opens in a new tab)`,
        );
        row.append(link);
      } else {
        const status = document.createElement("small");
        status.textContent = "No published destination";
        row.append(status);
      }
      return row;
    }),
  );
  openDialog($("#product-dialog"), opener);
}
$("#tech-explore").addEventListener("click", () =>
  openProduct(disciplines[selectedDiscipline].product),
);
function renderProducts() {
  const items = filterProducts(
    products,
    $("#category").value,
    $("#search").value,
  );
  $("#results-count").textContent =
    `${items.length} of ${products.length} project families`;
  $("#product-grid").replaceChildren(
    ...items.map((product, index) => {
      const button = document.createElement("button");
      button.className = "product-card";
      button.dataset.product = product.id;
      const category = document.createElement("span");
      category.className = "eyebrow";
      category.textContent = `${String(index + 1).padStart(2, "0")} / ${product.category}`;
      const title = document.createElement("strong");
      title.textContent = product.title;
      const tagline = document.createElement("span");
      tagline.className = "tagline";
      tagline.textContent = product.tagline;
      const arrow = document.createElement("span");
      arrow.className = "arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.append(icon());
      button.append(category, title, tagline, arrow);
      button.addEventListener("click", () => openProduct(product.id, button));
      return button;
    }),
  );
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No projects found. Try a different search.";
    const reset = document.createElement("button");
    reset.textContent = "Clear filters";
    reset.addEventListener("click", () => {
      $("#search").value = "";
      $("#category").value = "All";
      renderProducts();
      $("#search").focus();
    });
    empty.append(reset);
    $("#product-grid").append(empty);
  }
}
$("#search").addEventListener("input", renderProducts);
$("#category").addEventListener("change", renderProducts);
renderProducts();

// Featured entry points use the same catalog and modal as the full directory.
all("[data-featured]").forEach((button) =>
  button.addEventListener("click", () =>
    openProduct(button.dataset.featured, button),
  ),
);
$("#family-count").textContent = products.length;
$("#entry-count").textContent = products.reduce(
  (count, product) => count + product.projects.length,
  0,
);
