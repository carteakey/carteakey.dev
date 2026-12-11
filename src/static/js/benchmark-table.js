(() => {
  if (window.__benchmarkTableInit) return;
  window.__benchmarkTableInit = true;

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  function initTable(container) {
    const engineSelect = container.querySelector('[data-benchmark-filter="engine"]');
    const quantSelect = container.querySelector('[data-benchmark-filter="quant"]');
    const vramSelect = container.querySelector('[data-benchmark-filter="vram"]');
    const countEl = container.querySelector("[data-benchmark-count]");
    const emptyEl = container.querySelector("[data-benchmark-empty]");
    const tbody = container.querySelector("tbody");
    const sortButtons = [...container.querySelectorAll("[data-benchmark-sort]")];

    if (!tbody) return;

    const getRows = () => [...tbody.querySelectorAll("[data-benchmark-row]")];

    function applyFilters() {
      const engine = engineSelect ? engineSelect.value : "";
      const quant = quantSelect ? quantSelect.value : "";
      const maxVram = vramSelect && vramSelect.value ? Number(vramSelect.value) : null;

      let visible = 0;
      getRows().forEach((row) => {
        const rowEngine = row.dataset.engine || "";
        const rowQuant = row.dataset.quant || "";
        const rowVramRaw = row.dataset.vram;
        const rowVram = rowVramRaw !== "" && rowVramRaw !== undefined ? Number(rowVramRaw) : null;

        const matchesEngine = !engine || rowEngine === engine;
        const matchesQuant = !quant || rowQuant === quant;
        const matchesVram =
          maxVram === null || (rowVram !== null && Number.isFinite(rowVram) && rowVram <= maxVram);

        const show = matchesEngine && matchesQuant && matchesVram;
        row.hidden = !show;
        if (show) visible += 1;
      });

      if (countEl) {
        countEl.textContent = `${visible} ${visible === 1 ? "run" : "runs"}`;
      }
      if (emptyEl) {
        emptyEl.classList.toggle("hidden", visible > 0);
      }
    }

    function sortBy(key, direction) {
      const rows = getRows();
      rows.sort((a, b) => {
        const aRaw = a.dataset[key];
        const bRaw = b.dataset[key];
        const aNum = aRaw !== "" && aRaw !== undefined ? Number(aRaw) : NaN;
        const bNum = bRaw !== "" && bRaw !== undefined ? Number(bRaw) : NaN;
        const aValid = Number.isFinite(aNum);
        const bValid = Number.isFinite(bNum);

        if (!aValid && !bValid) return 0;
        if (!aValid) return 1;
        if (!bValid) return -1;
        return direction === "ascending" ? aNum - bNum : bNum - aNum;
      });

      rows.forEach((row) => tbody.appendChild(row));
    }

    [engineSelect, quantSelect, vramSelect].forEach((el) => {
      if (el) el.addEventListener("change", applyFilters);
    });

    sortButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.benchmarkSort;
        const current = btn.getAttribute("aria-sort") || "none";
        const next = current === "descending" ? "ascending" : "descending";

        sortButtons.forEach((other) => {
          other.setAttribute("aria-sort", other === btn ? next : "none");
        });
        sortBy(key, next);
      });
    });

    container.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-copy-cmd]");
      if (!btn) return;
      const cmd = btn.getAttribute("data-copy-cmd") || "";
      if (!cmd) return;

      copyText(cmd)
        .then(() => {
          const original = btn.dataset.originalLabel || btn.textContent;
          btn.dataset.originalLabel = original;
          btn.textContent = "Copied";
          btn.setAttribute("data-copied", "true");
          clearTimeout(btn._copyTimer);
          btn._copyTimer = setTimeout(() => {
            btn.textContent = original;
            btn.removeAttribute("data-copied");
          }, 1800);
        })
        .catch(() => {
          btn.textContent = "Failed";
        });
    });
  }

  function boot() {
    document.querySelectorAll("[data-benchmark-table]").forEach(initTable);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
