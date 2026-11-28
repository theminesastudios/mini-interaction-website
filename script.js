const sections = Array.from(document.querySelectorAll(".doc-section"));
const navLinks = Array.from(document.querySelectorAll(".nav-tree a"));
const tocContainer = document.getElementById("toc-links");
const searchInput = document.getElementById("docs-search");
const menuToggle = document.getElementById("menu-toggle");
const backToTop = document.getElementById("back-to-top");

for (const section of sections) {
  const title = section.dataset.title || section.querySelector("h1,h2")?.textContent?.trim();
  if (!title || !tocContainer) continue;
  const link = document.createElement("a");
  link.href = `#${section.id}`;
  link.textContent = title;
  link.dataset.section = section.id;
  tocContainer.append(link);
}

const tocLinks = Array.from(document.querySelectorAll("#toc-links a"));
const allNavLinks = [...navLinks, ...tocLinks];

function setActive(id) {
  for (const link of allNavLinks) {
    link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
  }
}

const observer = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible) setActive(visible.target.id);
  },
  { rootMargin: "-12% 0px -72% 0px", threshold: [0.02, 0.15, 0.4] },
);
sections.forEach((section) => observer.observe(section));
if (location.hash) setActive(location.hash.slice(1));
else setActive("overview");

document.addEventListener("click", async (event) => {
  const copyButton = event.target.closest("[data-copy]");
  if (!copyButton) return;
  try {
    await navigator.clipboard.writeText(copyButton.dataset.copy);
    const previous = copyButton.textContent;
    copyButton.textContent = "Copied";
    setTimeout(() => { copyButton.textContent = previous; }, 1400);
  } catch {
    copyButton.textContent = "Select manually";
  }
});

for (const tabs of document.querySelectorAll("[data-tabs]")) {
  const buttons = Array.from(tabs.querySelectorAll("[data-tab]"));
  const panels = Array.from(tabs.querySelectorAll(".tab-panel"));

  function selectTab(button, focus = false) {
    for (const item of buttons) {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    }
    for (const panel of panels) {
      const selected = panel.id === `tab-${button.dataset.tab}`;
      panel.classList.toggle("active", selected);
      panel.hidden = !selected;
    }
    if (focus) button.focus();
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => selectTab(button));
    button.addEventListener("keydown", (event) => {
      let nextIndex;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % buttons.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + buttons.length) % buttons.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = buttons.length - 1;
      if (nextIndex === undefined) return;
      event.preventDefault();
      selectTab(buttons[nextIndex], true);
    });
  });
}

function filterDocs(query) {
  const normalized = query.trim().toLowerCase();
  let visibleCount = 0;

  for (const link of navLinks) {
    const section = document.querySelector(link.getAttribute("href"));
    const searchable = `${link.textContent} ${section?.textContent ?? ""}`.toLowerCase();
    const visible = !normalized || searchable.includes(normalized);
    link.classList.toggle("hidden-by-search", !visible);
    if (visible) visibleCount += 1;
  }

  document.querySelectorAll(".nav-group").forEach((group) => {
    const hasVisibleLink = Boolean(group.querySelector("a:not(.hidden-by-search)"));
    group.style.display = hasVisibleLink ? "" : "none";
  });

  let empty = document.querySelector(".search-empty");
  if (!visibleCount && normalized) {
    if (!empty) {
      empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = "No matching documentation sections.";
      document.getElementById("nav-tree")?.append(empty);
    }
  } else {
    empty?.remove();
  }
}

searchInput?.addEventListener("input", () => filterDocs(searchInput.value));

const mobileNavQuery = window.matchMedia("(max-width: 860px)");
function setNavOpen(open) {
  document.body.classList.toggle("nav-open", open);
  menuToggle?.setAttribute("aria-expanded", String(open));
}

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== searchInput && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    if (mobileNavQuery.matches) setNavOpen(true);
    searchInput?.focus();
  }
  if (event.key === "Escape") setNavOpen(false);
});

menuToggle?.addEventListener("click", () => {
  setNavOpen(!document.body.classList.contains("nav-open"));
});

for (const link of navLinks) {
  link.addEventListener("click", () => setNavOpen(false));
}

function updateBackToTop() {
  backToTop?.classList.toggle("visible", window.scrollY > 700);
}
window.addEventListener("scroll", updateBackToTop, { passive: true });
updateBackToTop();
backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
