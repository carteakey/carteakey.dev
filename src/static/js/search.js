(() => {
  const TYPE_LABELS = {
    post: "Post",
    note: "Note",
    til: "TIL",
    snippet: "Snippet",
    review: "Review",
    quotation: "Quotation",
    project: "Project",
  };

  let searchIndex = [];
  let isIndexLoaded = false;
  let indexPromise = null;
  let selectedIndex = -1;
  let currentResults = [];
  let pendingState = null;

  const slugifyTag = (value = "") =>
    String(value)
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]);

  const escapeRegExp = (value = "") =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const truncateText = (value = "", limit = 180) => {
    if (value.length <= limit) return value;
    return `${value.slice(0, limit).trimEnd()}…`;
  };

  function extractSnippet(item, query) {
    const description = item.description || "";
    const content = item.content || "";
    const trimmed = query.trim();

    if (!trimmed) {
      return truncateText(description || content, 180);
    }

    const lowerQuery = trimmed.toLowerCase();
    const descMatch = description.toLowerCase().includes(lowerQuery);
    if (descMatch || !content) {
      return truncateText(description || content, 180);
    }

    const matchIndex = content.toLowerCase().indexOf(lowerQuery);
    if (matchIndex === -1) {
      return truncateText(description || content, 180);
    }

    const windowSize = 180;
    const half = Math.floor((windowSize - trimmed.length) / 2);
    let start = Math.max(0, matchIndex - half);
    let end = Math.min(content.length, start + windowSize);
    if (end - start < windowSize) {
      start = Math.max(0, end - windowSize);
    }

    let slice = content.slice(start, end).trim();
    if (start > 0) slice = `…${slice}`;
    if (end < content.length) slice = `${slice}…`;
    return slice;
  }

  function highlightText(text, query) {
    const raw = String(text || "");
    const trimmed = query.trim();
    if (!trimmed) return escapeHtml(raw);

    const pattern = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
    return raw
      .split(pattern)
      .map((part, index) =>
        index % 2 === 1
          ? `<mark class="px-0.5 rounded-sm bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100">${escapeHtml(part)}</mark>`
          : escapeHtml(part),
      )
      .join("");
  }

  function getStateFromURL() {
    const params = new URLSearchParams(window.location.search);
    return {
      query: params.get("q") || "",
      type: params.get("type") || "",
      tag: params.get("tag") || "",
      year: params.get("year") || "",
      sort: params.get("sort") || "relevance",
    };
  }

  function updateURL(query, filters) {
    const url = new URL(window.location);
    const values = {
      q: query.trim(),
      type: filters.type,
      tag: filters.tag,
      year: filters.year,
      sort: filters.sort === "relevance" ? "" : filters.sort,
    };

    Object.entries(values).forEach(([key, value]) => {
      if (value) {
        url.searchParams.set(key, value);
      } else {
        url.searchParams.delete(key);
      }
    });

    window.history.replaceState({}, "", url);
  }

  function getTagHref(itemType, tag) {
    const slug = slugifyTag(tag);
    return itemType === "snippet" ? `/snippets/tags/${slug}/` : `/tags/${slug}/`;
  }

  function populateFilterOptions() {
    const tagFilter = document.getElementById("tagFilter");
    const yearFilter = document.getElementById("yearFilter");
    const currentTag = (pendingState && pendingState.tag) || tagFilter.value;
    const currentYear = (pendingState && pendingState.year) || yearFilter.value;

    const tags = [...new Set(searchIndex.flatMap((item) => item.tags || []))]
      .sort((a, b) => a.localeCompare(b));

    const years = [
      ...new Set(searchIndex.map((item) => item.year).filter(Boolean)),
    ].sort((a, b) => Number(b) - Number(a));

    tagFilter.innerHTML = '<option value="">All tags</option>';
    tags.forEach((tag) => {
      const option = document.createElement("option");
      option.value = tag;
      option.textContent = `#${tag}`;
      tagFilter.appendChild(option);
    });

    yearFilter.innerHTML = '<option value="">All years</option>';
    years.forEach((year) => {
      const option = document.createElement("option");
      option.value = year;
      option.textContent = year;
      yearFilter.appendChild(option);
    });

    if ([...tagFilter.options].some((option) => option.value === currentTag)) {
      tagFilter.value = currentTag;
    }
    if ([...yearFilter.options].some((option) => option.value === currentYear)) {
      yearFilter.value = currentYear;
    }

    pendingState = null;
  }

  async function ensureSearchIndex() {
    if (isIndexLoaded) return true;
    if (indexPromise) return indexPromise;

    const app = document.getElementById("searchApp");
    const indexUrl =
      (app && app.dataset.indexUrl) || "/search-index.json";
    const loadingState = document.getElementById("loadingState");
    const resultsContainer = document.getElementById("searchResults");
    const searchInput = document.getElementById("searchInput");
    const searchError = document.getElementById("searchError");

    if (searchError) {
      searchError.textContent = "";
      searchError.hidden = true;
      searchError.classList.add("hidden");
    }
    if (searchInput) {
      searchInput.setAttribute("aria-invalid", "false");
      searchInput.removeAttribute("aria-describedby");
    }
    loadingState.classList.remove("hidden");

    indexPromise = fetch(indexUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        const rawItems = Array.isArray(data) ? data : [];
        searchIndex = rawItems.map((item) => {
          const parsedTime = item.date ? new Date(item.date).getTime() : 0;
          return {
            ...item,
            tags: Array.isArray(item.tags) ? item.tags : [],
            dateValue: Number.isFinite(parsedTime) ? parsedTime : 0,
            searchText: [
              item.title || "",
              item.description || "",
              item.content || "",
              (Array.isArray(item.tags) ? item.tags : []).join(" "),
            ]
              .join(" ")
              .toLowerCase(),
          };
        });
        isIndexLoaded = true;
        populateFilterOptions();
        return true;
      })
      .catch((error) => {
        console.error("Error loading search index:", error);
        indexPromise = null;
        if (searchError) {
          searchError.textContent =
            "Could not load the search index. Please try again.";
          searchError.hidden = false;
          searchError.classList.remove("hidden");
        }
        if (searchInput) {
          searchInput.setAttribute("aria-invalid", "true");
          searchInput.setAttribute("aria-describedby", "searchError");
        }
        if (resultsContainer) {
          resultsContainer.innerHTML =
            '<p class="text-gray-500 dark:text-gray-400">Could not load the search index. Please try again.</p>';
        }
        return false;
      })
      .finally(() => {
        loadingState.classList.add("hidden");
      });

    return indexPromise;
  }

  function getScore(item, query) {
    if (!query) return 0;
    const lower = query.toLowerCase();
    const titleMatch = (item.title || "").toLowerCase().includes(lower) ? 4 : 0;
    const descMatch = (item.description || "").toLowerCase().includes(lower)
      ? 2
      : 0;
    const tagMatch = (item.tags || []).some((tag) =>
      tag.toLowerCase().includes(lower),
    )
      ? 2
      : 0;
    const contentMatch = (item.content || "").toLowerCase().includes(lower)
      ? 1
      : 0;
    return titleMatch + descMatch + tagMatch + contentMatch;
  }

  function search(query, filters) {
    const trimmedQuery = query.trim();
    const type = filters.type || "";
    const tag = filters.tag || "";
    const year = filters.year || "";
    const sort = filters.sort || "relevance";
    const hasQuery = trimmedQuery.length > 0;
    const hasFilters = Boolean(type || tag || year);

    if (!hasQuery && !hasFilters) {
      return [];
    }

    const lowerQuery = trimmedQuery.toLowerCase();
    const filtered = searchIndex
      .filter((item) => {
        const matchesQuery = !hasQuery || item.searchText.includes(lowerQuery);
        const matchesType = !type || item.type === type;
        const matchesTag = !tag || item.tags.includes(tag);
        const matchesYear = !year || item.year === year;
        const matchesAiFilter =
          typeof window.aiFilterAllows === "function"
            ? window.aiFilterAllows(item.authored_by)
            : true;
        return (
          matchesQuery &&
          matchesType &&
          matchesTag &&
          matchesYear &&
          matchesAiFilter
        );
      })
      .map((item) => ({
        ...item,
        score: hasQuery ? getScore(item, lowerQuery) : 0,
      }));

    return filtered.sort((a, b) => {
      if (sort === "newest") {
        return b.dateValue - a.dateValue;
      }
      if (sort === "oldest") {
        return a.dateValue - b.dateValue;
      }
      return b.score - a.score || b.dateValue - a.dateValue;
    });
  }

  function updateSelection() {
    const articles = document.querySelectorAll("#searchResults article");
    articles.forEach((article, index) => {
      if (index === selectedIndex) {
        article.style.outline = "2px solid var(--accent-color)";
        article.style.outlineOffset = "-2px";
        article.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else {
        article.style.outline = "";
        article.style.outlineOffset = "";
      }
    });
  }

  function displayResults(results, query, filters) {
    const resultsContainer = document.getElementById("searchResults");
    const statsContainer = document.getElementById("searchStats");
    const resultCount = document.getElementById("resultCount");
    const activeFilters = document.getElementById("activeFilters");
    const liveStatus = document.getElementById("searchLiveStatus");
    selectedIndex = -1;

    const hasFilters = Boolean(filters.type || filters.tag || filters.year);
    if (!query.trim() && !hasFilters) {
      resultsContainer.innerHTML =
        '<p class="text-gray-500 dark:text-gray-400">Start typing or pick a filter...</p>';
      statsContainer.classList.add("hidden");
      activeFilters.textContent = "";
      if (liveStatus) liveStatus.textContent = "";
      return;
    }

    if (results.length === 0) {
      resultsContainer.innerHTML =
        '<p class="text-gray-500 dark:text-gray-400">No results found.</p>';
      statsContainer.classList.add("hidden");
      activeFilters.textContent = "";
      if (liveStatus) liveStatus.textContent = "No results found.";
      return;
    }

    resultCount.textContent = results.length;
    statsContainer.classList.remove("hidden");
    if (liveStatus) {
      liveStatus.textContent = `${results.length} ${results.length === 1 ? "result" : "results"} found.`;
    }
    const filterSummary = [];
    if (filters.type) filterSummary.push(TYPE_LABELS[filters.type] || filters.type);
    if (filters.tag) filterSummary.push(`#${filters.tag}`);
    if (filters.year) filterSummary.push(filters.year);
    if (filters.sort && filters.sort !== "relevance") {
      filterSummary.push(filters.sort);
    }
    activeFilters.textContent = filterSummary.length
      ? `· ${filterSummary.join(" · ")}`
      : "";

    const html = results
      .map((item) => {
        const typeBadge = TYPE_LABELS[item.type] || item.type || "Item";
        const aiBadge =
          item.authored_by === "ai-generated"
            ? '<span class="ml-2 px-2 py-1 text-xs rounded-sm badge-status" style="--badge-accent: #7c3aed;">AI Generated</span>'
            : item.authored_by === "ai-assisted"
              ? '<span class="ml-2 px-2 py-1 text-xs rounded-sm badge-status" style="--badge-accent: #2563eb;">AI Assisted</span>'
              : "";
        const safeTitle = highlightText(item.title || "Untitled", query);
        const snippetHtml = highlightText(
          extractSnippet(item, query),
          query,
        );
        const safeUrl = escapeHtml(item.url || "#");
        const isExternal = /^https?:\/\//i.test(item.url || "");
        const targetAttr = isExternal
          ? ' target="_blank" rel="noopener"'
          : "";

        const tagsHtml =
          item.tags && item.tags.length > 0
            ? `<div class="flex flex-wrap gap-2 mt-2">${item.tags
                .map((tag) =>
                  item.type === "project"
                    ? `<span class="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded">${escapeHtml(tag)}</span>`
                    : `<a href="${getTagHref(item.type, tag)}" class="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded hover:bg-gray-200 dark:hover:bg-gray-700">${escapeHtml(tag)}</a>`,
                )
                .join("")}</div>`
            : "";

        return `
          <article class="surface surface-hover surface-compact">
            <div class="flex items-start justify-between mb-2">
              <a href="${safeUrl}"${targetAttr} class="text-base font-semibold title-hover no-underline">
                ${safeTitle}
              </a>
              <span class="ml-2 shrink-0 px-2 py-1 text-xs rounded-sm bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                ${escapeHtml(typeBadge)}
              </span>
              ${aiBadge}
            </div>
            <p class="text-gray-600 dark:text-gray-300 mb-1.5">${snippetHtml}</p>
            ${item.year ? `<p class="meta-text text-[0.78rem] text-gray-400 dark:text-gray-500 mb-2">${escapeHtml(item.year)}</p>` : ""}
            ${tagsHtml}
          </article>
        `;
      })
      .join("");

    resultsContainer.innerHTML = html;
  }

  async function runSearch() {
    const searchInput = document.getElementById("searchInput");
    const typeFilter = document.getElementById("typeFilter");
    const tagFilter = document.getElementById("tagFilter");
    const yearFilter = document.getElementById("yearFilter");
    const sortFilter = document.getElementById("sortFilter");

    const query = searchInput.value;
    const filters = {
      type: typeFilter.value,
      tag: tagFilter.value,
      year: yearFilter.value,
      sort: sortFilter.value,
    };

    const hasQuery = query.trim().length > 0;
    const hasFilters = Boolean(filters.type || filters.tag || filters.year);

    if (hasQuery || hasFilters) {
      const loaded = await ensureSearchIndex();
      if (!loaded) return;
      // Re-read tag/year after populateFilterOptions() may have hydrated URL state
      filters.tag = tagFilter.value;
      filters.year = yearFilter.value;
    }

    updateURL(query, filters);
    currentResults = search(query, filters);
    displayResults(currentResults, query, filters);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const searchInput = document.getElementById("searchInput");
    const searchForm = document.querySelector("[data-search-form]");
    const typeFilter = document.getElementById("typeFilter");
    const tagFilter = document.getElementById("tagFilter");
    const yearFilter = document.getElementById("yearFilter");
    const sortFilter = document.getElementById("sortFilter");
    const state = getStateFromURL();
    let debounceTimer;

    searchInput.setAttribute("aria-invalid", "false");
    searchForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < currentResults.length) {
        window.location.href = currentResults[selectedIndex].url;
      } else if (currentResults.length > 0) {
        window.location.href = currentResults[0].url;
      } else {
        runSearch();
      }
    });

    pendingState = state;
    searchInput.value = state.query;
    if (state.type) typeFilter.value = state.type;
    if (state.sort) sortFilter.value = state.sort;

    const hasInitialQueryOrFilter = Boolean(
      state.query.trim() ||
        state.type ||
        state.tag ||
        state.year ||
        (state.sort && state.sort !== "relevance"),
    );

    if (hasInitialQueryOrFilter) {
      await runSearch();
    }

    const warmIndex = () => {
      ensureSearchIndex();
    };

    searchInput.addEventListener("focus", warmIndex, { once: true });
    [typeFilter, tagFilter, yearFilter, sortFilter].forEach((el) => {
      el.addEventListener("focus", warmIndex, { once: true });
      el.addEventListener("change", () => {
        runSearch();
      });
    });

    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        runSearch();
      }, 200);
    });

    document.addEventListener("aifilterchange", () => {
      if (
        isIndexLoaded ||
        searchInput.value.trim() ||
        typeFilter.value ||
        tagFilter.value ||
        yearFilter.value
      ) {
        runSearch();
      }
    });

    searchInput.addEventListener("keydown", (e) => {
      const resultsCount = currentResults.length;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (resultsCount > 0) {
          selectedIndex = Math.min(selectedIndex + 1, resultsCount - 1);
          updateSelection();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (resultsCount > 0) {
          selectedIndex = Math.max(selectedIndex - 1, 0);
          updateSelection();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < resultsCount) {
          window.location.href = currentResults[selectedIndex].url;
        } else if (resultsCount > 0) {
          window.location.href = currentResults[0].url;
        }
      } else if (e.key === "Escape") {
        selectedIndex = -1;
        updateSelection();
        searchInput.blur();
      }
    });
  });
})();
