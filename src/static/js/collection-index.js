// Collection engine filters (components/collection-index.njk).
// Search, type facets, authorship and page filters (e.g. Saved snippets)
// register a predicate on the collection root; one pass applies them all,
// hides empty group headings, and shows the empty state. ai-filter.js still
// hides authorship-filtered rows in CSS; the predicate here only keeps
// headings and the empty state in step with it.

(() => {
  const initCollection = (root) => {
    const getItems = () =>
      Array.from(root.querySelectorAll("[data-collection-item]"));
    const predicates = new Map();

    const controlsToggle = root.querySelector(
      "[data-collection-controls-toggle]",
    );
    const controlsPanel = root.querySelector(
      "[data-collection-controls-panel]",
    );
    const activeCountBadge = root.querySelector(
      "[data-collection-active-count]",
    );
    const search = root.querySelector("[data-collection-search]");
    const searchClear = root.querySelector("[data-collection-search-clear]");
    const facetsWrap = root.querySelector("[data-collection-facets]");
    const facets = Array.from(root.querySelectorAll("[data-collection-facet]"));
    const statusEl = root.querySelector("[data-collection-status]");
    const emptyEl = root.querySelector("[data-collection-empty]");
    const clearBtn = root.querySelector("[data-collection-clear]");
    const loadMoreWrap = root.querySelector("[data-collection-load-more]");
    const loadMoreBtn = loadMoreWrap?.querySelector("[data-load-more-btn]");
    const remainingEl = loadMoreWrap?.querySelector("[data-remaining-count]");
    const archiveUrl = loadMoreWrap?.dataset.archiveUrl;
    const gridContainer = root.querySelector(".collection-wall");

    let archivePromise = null;
    let archiveData = null;
    let archiveIndex = 0;
    let loadingPromise = null;
    let pendingLoadAll = false;
    let isArchiveLoading = false;
    let archiveError = false;

    const getActiveView = () => {
      const views = Array.from(root.querySelectorAll("[data-collection-view]"));
      return (
        views.find((view) => view.getClientRects().length > 0) ||
        views.find(
          (view) =>
            !view.hasAttribute("x-cloak") && view.style.display !== "none",
        ) ||
        views[0]
      );
    };

    const setPanelOpen = (open) => {
      if (!controlsPanel || !controlsToggle) return;
      controlsPanel.classList.toggle("is-open", open);
      controlsToggle.setAttribute("aria-expanded", String(open));
    };

    controlsToggle?.addEventListener("click", () => {
      const nextOpen = !controlsPanel?.classList.contains("is-open");
      setPanelOpen(Boolean(nextOpen));
    });

    controlsPanel?.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        controlsPanel.classList.contains("is-open") &&
        (!search || !search.value)
      ) {
        setPanelOpen(false);
        controlsToggle?.focus();
      }
    });

    const apply = () => {
      const items = getItems();
      const tests = [...predicates.values()];
      for (const item of items) {
        item.toggleAttribute(
          "data-filtered-out",
          !tests.every((test) => test(item)),
        );
      }

      for (const group of root.querySelectorAll("[data-collection-group]")) {
        const heading = group.previousElementSibling;
        if (!heading?.matches("[data-collection-group-heading]")) continue;
        const empty = !group.querySelector(
          "[data-collection-item]:not([data-filtered-out])",
        );
        heading.hidden = empty;
        group.hidden = empty;
      }

      const activeView = getActiveView();
      const activeItems = activeView
        ? Array.from(activeView.querySelectorAll("[data-collection-item]"))
        : [];
      const visibleCount = activeItems.filter(
        (item) => !item.hasAttribute("data-filtered-out"),
      ).length;
      const activeCount = predicates.size;

      if (activeCountBadge) {
        activeCountBadge.textContent = String(activeCount);
        activeCountBadge.hidden = activeCount === 0;
      }

      if (emptyEl) {
        emptyEl.hidden =
          visibleCount > 0 || activeCount === 0 || isArchiveLoading;
      }

      if (statusEl) {
        const totalKnown = loadMoreWrap
          ? Number(loadMoreWrap.dataset.total || activeItems.length)
          : activeItems.length;
        if (isArchiveLoading) {
          statusEl.hidden = false;
          statusEl.textContent = activeCount
            ? "Searching full archive…"
            : "Loading older items…";
        } else if (activeCount > 0) {
          statusEl.hidden = false;
          const scope = archiveError
            ? `${activeItems.length} loaded items (archive unavailable)`
            : `${totalKnown} ${totalKnown === 1 ? "item" : "items"}`;
          statusEl.textContent = `Showing ${visibleCount} of ${scope}`;
        } else if (archiveError) {
          statusEl.hidden = false;
          statusEl.textContent = "Could not load older items.";
        } else {
          statusEl.hidden = true;
          statusEl.textContent = "";
        }
      }

      root
        .querySelectorAll("[data-feed-masonry]")
        .forEach((grid) => grid.dispatchEvent(new CustomEvent("feed:layout")));
    };

    root.collectionFilters = {
      set(name, test) {
        if (test) predicates.set(name, test);
        else predicates.delete(name);
        apply();
      },
      apply,
    };

    const appendEntries = (entries) => {
      const streamContainer = root.querySelector(".collection-stream");
      const listContainer = root.querySelector(".collection-list .feed-list");

      const appendHtml = (container, html) => {
        if (!container || !html) return;
        const tpl = document.createElement("template");
        tpl.innerHTML = html;
        container.appendChild(tpl.content);
      };

      for (const entry of entries) {
        appendHtml(streamContainer, entry.stream);
        appendHtml(listContainer, entry.list);
        appendHtml(gridContainer, entry.grid);
      }
    };

    gridContainer?.addEventListener(
      "load",
      (event) => {
        if (event.target?.tagName === "IMG") {
          gridContainer.dispatchEvent(new CustomEvent("feed:layout"));
        }
      },
      true,
    );

    const fetchArchive = () => {
      if (!archiveUrl) return Promise.resolve([]);
      if (archiveData) return Promise.resolve(archiveData);
      if (!archivePromise) {
        archivePromise = fetch(archiveUrl)
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((data) => {
            archiveData = Array.isArray(data) ? data : [];
            return archiveData;
          })
          .catch((error) => {
            archivePromise = null;
            throw error;
          });
      }
      return archivePromise;
    };

    const loadBatch = (count = 45) => {
      if (!loadMoreWrap || loadMoreWrap.hidden) return Promise.resolve();
      if (loadingPromise) {
        if (count === Infinity) pendingLoadAll = true;
        return loadingPromise.then(() =>
          pendingLoadAll ? loadBatch(Infinity) : undefined,
        );
      }

      isArchiveLoading = true;
      archiveError = false;
      if (loadMoreBtn) loadMoreBtn.disabled = true;
      apply();

      loadingPromise = fetchArchive()
        .then((archive) => {
          const targetCount = pendingLoadAll ? Infinity : count;
          pendingLoadAll = false;
          const next = archive.slice(archiveIndex, archiveIndex + targetCount);
          if (next.length) {
            appendEntries(next);
            archiveIndex += next.length;
          }
          const remaining = Math.max(0, archive.length - archiveIndex);
          if (remaining === 0) {
            loadMoreWrap.hidden = true;
          } else if (remainingEl) {
            remainingEl.textContent = String(remaining);
          }
        })
        .catch(() => {
          archiveError = true;
          pendingLoadAll = false;
        })
        .finally(() => {
          isArchiveLoading = false;
          if (loadMoreBtn) loadMoreBtn.disabled = false;
          loadingPromise = null;
          apply();
        });

      return loadingPromise;
    };

    const ensureAllLoaded = () => {
      if (!loadMoreWrap || loadMoreWrap.hidden) return Promise.resolve();
      return loadBatch(Infinity);
    };

    loadMoreBtn?.addEventListener("click", () => {
      loadBatch(45);
    });

    const syncSearchClear = () => {
      if (searchClear) searchClear.hidden = !(search?.value.trim());
    };

    const applySearch = () => {
      const raw = search?.value.trim().toLowerCase() || "";
      const tokens = raw ? raw.split(/\s+/).filter(Boolean) : [];
      syncSearchClear();
      if (tokens.length) ensureAllLoaded();
      root.collectionFilters.set(
        "search",
        tokens.length
          ? (item) => {
              const haystack = item.dataset.search || "";
              return tokens.every((token) => haystack.includes(token));
            }
          : null,
      );
    };

    search?.addEventListener("input", applySearch);
    searchClear?.addEventListener("click", () => {
      if (!search) return;
      search.value = "";
      applySearch();
      search.focus();
    });

    const selectFacet = (facet) => {
      const type = facet.dataset.collectionFacet || "";
      if (type) ensureAllLoaded();
      for (const other of facets) {
        const active = other === facet;
        other.classList.toggle("active", active);
        other.setAttribute("aria-pressed", String(active));
      }
      root.collectionFilters.set(
        "type",
        type ? (item) => item.dataset.type === type : null,
      );
    };

    for (const facet of facets) {
      facet.addEventListener("click", () => selectFacet(facet));
    }

    facetsWrap?.addEventListener("keydown", (event) => {
      if (!facets.length) return;
      const idx = facets.indexOf(document.activeElement);
      if (idx === -1) return;
      let nextIdx = -1;
      if (event.key === "ArrowRight") nextIdx = (idx + 1) % facets.length;
      else if (event.key === "ArrowLeft")
        nextIdx = (idx - 1 + facets.length) % facets.length;
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = facets.length - 1;
      if (nextIdx !== -1) {
        event.preventDefault();
        facets[nextIdx].focus();
      }
    });

    clearBtn?.addEventListener("click", () => {
      if (search) {
        search.value = "";
        syncSearchClear();
      }
      predicates.delete("search");
      predicates.delete("type");
      if (facets.length) {
        for (const other of facets) {
          const isAll = !other.dataset.collectionFacet;
          other.classList.toggle("active", isAll);
          other.setAttribute("aria-pressed", String(isAll));
        }
      }
      root.dispatchEvent(new CustomEvent("collection:clear"));
      if (
        root.hasAttribute("data-ai-filter-scope") &&
        window.getAiFilter &&
        window.getAiFilter() !== "all"
      ) {
        window.setAiFilter?.("all");
      }
      apply();
      if (search) search.focus();
      else facets[0]?.focus();
    });

    if (root.hasAttribute("data-ai-filter-scope") && window.aiFilterAllows) {
      const syncAuthorship = () =>
        root.collectionFilters.set(
          "authorship",
          window.getAiFilter() === "all"
            ? null
            : (item) =>
                !item.dataset.authoredBy ||
                window.aiFilterAllows(item.dataset.authoredBy),
        );
      document.addEventListener("aifilterchange", syncAuthorship);
      syncAuthorship();
    }

    // Switching views changes which copy is on screen; recount the empty state.
    root.addEventListener("click", (event) => {
      if (event.target.closest(".view-toggle button"))
        requestAnimationFrame(apply);
    });

    root.dispatchEvent(new CustomEvent("collection:ready", { bubbles: true }));
  };

  document.querySelectorAll("[data-collection-index]").forEach(initCollection);
})();
