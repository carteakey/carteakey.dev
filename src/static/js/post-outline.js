// Outline for long posts (12+ headings). It marks the current section and follows
// the reader down the right side, stepping aside when a visual needs the space.
(() => {
  const list = document.querySelector(".toc-list");
  if (!list) return;

  const links = new Map(
    [...list.querySelectorAll("a[href^='#']")].map((a) => [
      decodeURIComponent(a.getAttribute("href").slice(1)),
      a,
    ]),
  );
  let active;
  const sections = new IntersectionObserver(
    (entries) => {
      const heading = entries.find((e) => e.isIntersecting)?.target;
      if (!heading) return;
      active?.classList.remove("toc-active");
      active = links.get(heading.id);
      active.classList.add("toc-active");
      // Keep it in view inside a long outline without scrolling the page.
      const offset =
        active.getBoundingClientRect().top - list.getBoundingClientRect().top;
      list.scrollTop += offset - list.clientHeight / 2;
    },
    { rootMargin: "-15% 0px -70% 0px" },
  );
  document
    .querySelectorAll(".post-shell .post-body :is(h2, h3)[id]")
    .forEach((h) => links.has(h.id) && sections.observe(h));

  const lane = document.querySelector(".post-outline-lane");
  if (!lane) return;
  const outline = document.querySelector(".post-outline");
  const home = outline.parentElement;
  const opening = document.querySelector(".post-opening");
  const wide = matchMedia("(min-width: 1280px)");
  let blocked;

  // The lane is clear when no visual overlaps the outline's place in the window.
  const watchVisuals = () => {
    blocked?.disconnect();
    const inTheWay = new Set();
    const bottom = 32 + outline.offsetHeight + 24;
    blocked = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) =>
          e.isIntersecting ? inTheWay.add(e.target) : inTheWay.delete(e.target),
        );
        lane.classList.toggle("is-clear", inTheWay.size === 0);
      },
      { rootMargin: `0px 0px ${Math.min(0, bottom - innerHeight)}px 0px` },
    );
    document
      .querySelectorAll(
        ".post-rest :is(.post-track > div, .post-band, .note-comment)",
      )
      .forEach((visual) => blocked.observe(visual));
  };

  const place = (follow) => {
    if (follow === (outline.parentElement === lane)) return;
    if (follow) {
      home.style.minHeight = `${home.offsetHeight}px`; // the page must not jump
      lane.append(outline);
      watchVisuals();
    } else {
      blocked?.disconnect();
      lane.classList.remove("is-clear");
      home.prepend(outline);
      home.style.minHeight = "";
    }
  };

  let pastOpening = false;
  new IntersectionObserver(([entry]) => {
    pastOpening = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    place(pastOpening && wide.matches);
  }).observe(opening);
  wide.addEventListener("change", () => place(pastOpening && wide.matches));
  const remeasure = () => outline.parentElement === lane && watchVisuals();
  addEventListener("resize", remeasure);
  outline.addEventListener("toggle", remeasure);
})();
