// Site-wide deferred behaviors extracted from base.njk:
// dark mode toggle, medium-zoom init, code-copy buttons, service worker,
// keyboard navigation shortcuts, and view counters.
(() => {
  const onReady = (fn) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  };

  // Dark mode toggle button
  onReady(() => {
    const toggle = document.getElementById("toggleDarkMode");
    if (!toggle) return;
    toggle.addEventListener("click", () => {
      if (window.isDarkMode()) {
        localStorage.theme = "light";
        document.documentElement.classList.remove("dark");
      } else {
        localStorage.theme = "dark";
        document.documentElement.classList.add("dark");
      }
      window.switchPrismTheme();
      if (typeof window.syncThemeColorMeta === "function") {
        window.syncThemeColorMeta();
      }
    });
  });

  // Medium Zoom (only loaded on pages with [data-zoomable] images)
  onReady(() => {
    if (
      typeof window.mediumZoom === "function" &&
      document.querySelector("[data-zoomable]")
    ) {
      window.mediumZoom("[data-zoomable]", { background: "rgba(0,0,0,0.85)" });
    }
  });

  // Code block copy buttons
  onReady(() => {
    const copyIcon =
      '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
    const checkIcon =
      '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    document.querySelectorAll('pre[class*="language-"]').forEach((pre) => {
      const code = pre.querySelector("code");
      if (!code) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-code-btn";
      btn.title = "Copy code";
      btn.setAttribute("aria-label", "Copy code");
      btn.innerHTML = copyIcon;
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
          btn.innerHTML = checkIcon;
          setTimeout(() => {
            btn.innerHTML = copyIcon;
          }, 2000);
        } catch {
          btn.textContent = "!";
        }
      });
      pre.style.position = "relative";
      pre.appendChild(btn);
    });
  });

  // Service Worker registration for offline support
  if ("serviceWorker" in navigator) {
    const registerServiceWorker = () => {
      navigator.serviceWorker
        .register("/static/js/sw.js")
        .then(() => {
          // Service worker registered successfully
        })
        .catch((error) => {
          console.warn("Service worker registration failed:", error);
        });
    };
    if (document.readyState === "complete") {
      registerServiceWorker();
    } else {
      window.addEventListener("load", registerServiceWorker);
    }
  }

  // Scrollbar width for full-bleed breakouts (.wide-wrap): 100vw counts a classic scrollbar.
  const setScrollbarWidth = () => {
    const w = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty("--scrollbar-w", `${Math.max(0, w)}px`);
  };
  setScrollbarWidth();
  window.addEventListener("resize", setScrollbarWidth, { passive: true });
  window.addEventListener("load", setScrollbarWidth, { once: true });

  // Keyboard navigation shortcuts
  const nav = {
    h: "/",
    b: "/blog/",
    f: "/feed/",
    s: "/snippets/",
    n: "/now/",
    t: "/tags/til/",
    r: "/reading/",
  };
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return;
    if (
      e.target.tagName === "INPUT" ||
      e.target.tagName === "TEXTAREA" ||
      e.target.isContentEditable
    ) {
      return;
    }
    // No modifier keys - bare letter shortcuts only (allow Shift for ? key)
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.shiftKey && e.key !== "?") return;
    const k = e.key.toLowerCase();
    if (nav[k]) {
      window.location.href = nav[k];
      return;
    }
    if (k === "d") {
      document.getElementById("toggleDarkMode")?.click();
      return;
    }
    if (k === "/") {
      e.preventDefault();
      window.location.href = "/search/";
      return;
    }
    if (e.key === "?") {
      window.location.href = "/colophon/#keyboard-shortcuts";
    }
  });
  if (
    window.location.hash === "#shortcuts" ||
    new URLSearchParams(window.location.search).has("shortcuts")
  ) {
    window.location.replace("/colophon/#keyboard-shortcuts");
  }

  // Standardized view counter client
  onReady(() => {
    const counters = document.querySelectorAll("[data-view-counter]");
    counters.forEach(async (el) => {
      if (el.dataset.viewHandled === "true") return;
      const slug = el.dataset.viewSlug;
      if (!slug) return;
      el.dataset.viewHandled = "true";

      const countEl = el.querySelector("[data-view-count]");
      if (!countEl) return;

      const viewStorageKey = "viewed_" + slug;
      const hasViewed = sessionStorage.getItem(viewStorageKey) === "true";

      try {
        const res = await fetch(
          "/.netlify/functions/upvote?slug=" +
            encodeURIComponent(slug) +
            (hasViewed ? "" : "&trackView=true"),
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.views !== undefined) {
          countEl.textContent = Number(data.views).toLocaleString();
          if (!hasViewed) {
            sessionStorage.setItem(viewStorageKey, "true");
          }
        }
      } catch (err) {
        // graceful fallback
      }
    });
  });

  // Cmd/Ctrl+K quick-search & jump palette
  onReady(() => {
    const backdrop = document.getElementById("cmdPalette");
    const input = document.getElementById("cmdPaletteInput");
    const list = document.getElementById("cmdPaletteList");
    const status = document.getElementById("cmdPaletteStatus");
    if (!backdrop || !input || !list) return;

    const SLASHPAGES = [
      { title: "Home", url: "/", type: "page" },
      { title: "Writing / Blog", url: "/blog/", type: "page" },
      { title: "Feed", url: "/feed/", type: "page" },
      { title: "Notes", url: "/notes/", type: "page" },
      { title: "Snippets", url: "/snippets/", type: "page" },
      { title: "Projects", url: "/projects/", type: "page" },
      { title: "Ask agentcart", url: "/ask/", type: "page" },
      { title: "Now", url: "/now/", type: "page" },
      { title: "Data", url: "/data/", type: "page" },
      { title: "Uses", url: "/uses/", type: "page" },
      { title: "Reading", url: "/reading/", type: "page" },
      { title: "Watching", url: "/watching/", type: "page" },
      { title: "Search", url: "/search/", type: "page" },
      { title: "More", url: "/more/", type: "page" },
    ];

    let indexItems = null;
    let indexLoaded = false;
    let activeIdx = 0;
    let lastFocused = null;
    let currentResults = [];

    const assetVersion =
      document.querySelector("script[data-asset-version]")?.dataset
        .assetVersion || "";

    const loadIndex = async () => {
      if (indexLoaded) return;
      indexLoaded = true;
      if (status) status.textContent = "Loading index...";
      try {
        const qs = assetVersion
          ? `?v=${encodeURIComponent(assetVersion)}`
          : "";
        const res = await fetch(`/search-index.json${qs}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            indexItems = data;
          } else if (data && Array.isArray(data.items)) {
            indexItems = data.items;
          }
          if (status) {
            status.textContent = indexItems
              ? `${indexItems.length} indexed`
              : "";
          }
          render();
          return;
        }
      } catch (_) {
        // graceful fallback when /search-index.json is unavailable
      }
      if (status) status.textContent = "Quick jump";
    };

    const render = () => {
      const q = input.value.trim();
      const needle = q.toLowerCase();
      const items = [];

      if (!needle) {
        items.push(...SLASHPAGES.slice(0, 8));
      } else {
        for (const page of SLASHPAGES) {
          if (
            page.title.toLowerCase().includes(needle) ||
            page.url.toLowerCase().includes(needle)
          ) {
            items.push(page);
          }
        }
        if (Array.isArray(indexItems)) {
          for (const entry of indexItems) {
            if (items.length >= 10) break;
            const hay = [
              entry.title,
              entry.description,
              entry.summary,
              entry.url,
              ...(Array.isArray(entry.tags) ? entry.tags : []),
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();
            if (hay.includes(needle)) {
              items.push({
                title: entry.title || entry.url,
                url: entry.url,
                type: entry.type || "post",
              });
            }
          }
        }
        items.push({
          title: `Search site for "${q}"`,
          url: `/search/?q=${encodeURIComponent(q)}`,
          type: "search",
        });
        items.push({
          title: `Ask agentcart: "${q}"`,
          url: `/ask/?q=${encodeURIComponent(q)}`,
          type: "ask",
        });
      }

      currentResults = items.slice(0, 12);
      if (activeIdx >= currentResults.length) activeIdx = 0;

      list.innerHTML = "";
      currentResults.forEach((item, idx) => {
        const li = document.createElement("li");
        li.id = `cmd-palette-item-${idx}`;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(idx === activeIdx));
        li.className = "cmd-palette-item";

        const titleSpan = document.createElement("span");
        titleSpan.className = "cmd-palette-item-title";
        titleSpan.textContent = item.title;

        const metaSpan = document.createElement("span");
        metaSpan.className = "cmd-palette-item-meta";
        metaSpan.textContent = item.type || "link";

        li.appendChild(titleSpan);
        li.appendChild(metaSpan);
        li.addEventListener("click", () => {
          window.location.href = item.url;
        });
        list.appendChild(li);
      });
      if (currentResults.length > 0) {
        input.setAttribute(
          "aria-activedescendant",
          `cmd-palette-item-${activeIdx}`,
        );
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    };

    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", "cmdPaletteList");
    input.setAttribute("aria-expanded", "false");

    const openPalette = () => {
      lastFocused = document.activeElement;
      backdrop.hidden = false;
      input.setAttribute("aria-expanded", "true");
      activeIdx = 0;
      render();
      loadIndex();
      input.focus();
      input.select();
    };

    const closePalette = () => {
      backdrop.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (backdrop.hidden) openPalette();
        else closePalette();
        return;
      }
      if (backdrop.hidden) return;
      if (e.key === "Tab") {
        e.preventDefault();
        input.focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (currentResults.length) {
          activeIdx = (activeIdx + 1) % currentResults.length;
          render();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (currentResults.length) {
          activeIdx =
            (activeIdx - 1 + currentResults.length) % currentResults.length;
          render();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        const selected = currentResults[activeIdx];
        if (selected) window.location.href = selected.url;
      }
    });

    input.addEventListener("input", () => {
      activeIdx = 0;
      render();
    });

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closePalette();
    });
  });
})();
