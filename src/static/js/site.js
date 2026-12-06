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
      btn.className = "copy-code-btn";
      btn.title = "Copy code";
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
})();
