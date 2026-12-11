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

      const visible = items.some(
        (item) =>
          !item.hasAttribute("data-filtered-out") &&
          item.parentElement
            ?.closest("[data-collection-view]")
            ?.getClientRects().length,
      );
      const empty = root.querySelector("[data-collection-empty]");
      if (empty) empty.hidden = visible || !tests.length;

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

    const loadMoreWrap = root.querySelector("[data-collection-load-more]");
    const loadMoreBtn = loadMoreWrap?.querySelector("[data-load-more-btn]");
    const remainingEl = loadMoreWrap?.querySelector("[data-remaining-count]");
    const archiveUrl = loadMoreWrap?.dataset.archiveUrl;
    let archivePromise = null;
    let archiveIndex = 0;

    const appendEntries = (entries) => {
      const streamContainer = root.querySelector(".collection-stream");
      const listContainer = root.querySelector(".collection-list .feed-list");
      const gridContainer = root.querySelector(".collection-wall");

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

    const fetchArchive = () => {
      if (!archiveUrl) return Promise.resolve([]);
      if (!archivePromise) {
        archivePromise = fetch(archiveUrl)
          .then((res) => (res.ok ? res.json() : []))
          .catch(() => []);
      }
      return archivePromise;
    };

    const loadBatch = async (count = 45) => {
      if (!loadMoreWrap || loadMoreWrap.hidden) return;
      if (loadMoreBtn) loadMoreBtn.disabled = true;
      const archive = await fetchArchive();
      const next = archive.slice(archiveIndex, archiveIndex + count);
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
      if (loadMoreBtn) loadMoreBtn.disabled = false;
      apply();
    };

    const ensureAllLoaded = () => {
      if (!loadMoreWrap || loadMoreWrap.hidden) return Promise.resolve();
      return loadBatch(Infinity);
    };

    loadMoreBtn?.addEventListener("click", () => {
      loadBatch(45);
    });

    const search = root.querySelector("[data-collection-search]");
    search?.addEventListener("input", () => {
      const term = search.value.trim().toLowerCase();
      if (term) ensureAllLoaded();
      root.collectionFilters.set(
        "search",
        term
          ? (item) => (item.dataset.search || "").includes(term)
          : null,
      );
    });

    const facets = Array.from(root.querySelectorAll("[data-collection-facet]"));
    for (const facet of facets) {
      facet.addEventListener("click", () => {
        const type = facet.dataset.collectionFacet;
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
      });
    }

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
