// Rasterize only on demand. The linked SVG also works with scripts disabled.
document.querySelectorAll("[data-model-download]").forEach((link) => {
  link.textContent = "PNG ↓";
  link.addEventListener("click", async (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    try {
      const image = link.closest("figure").querySelector("img");
      image.loading = "eager";
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      canvas.getContext("2d").drawImage(image, 0, 0, 1080, 1350);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve));
      const save = document.createElement("a");
      save.download = link.dataset.modelDownload + ".png";
      save.href = URL.createObjectURL(blob);
      save.click();
      setTimeout(() => URL.revokeObjectURL(save.href), 30000);
    } catch {
      link.textContent = "SVG ↓";
      link.replaceWith(link.cloneNode(true));
    }
  });
});
