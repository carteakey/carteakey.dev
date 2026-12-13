(() => {
  const CONTROL_SELECTOR = "input, select, textarea";
  const dirty = new WeakSet();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  let announcer = null;
  let announceTimer = null;
  let announcedField = null;

  function ensureAnnouncer() {
    if (announcer) return announcer;
    const existing = document.querySelector("[data-form-announcer]");
    if (existing) {
      announcer = existing;
      return announcer;
    }
    announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.append(announcer);
    return announcer;
  }

  function isSkippedControl(el) {
    if (!el || !el.matches?.(CONTROL_SELECTOR)) return true;
    const type = (el.getAttribute("type") || "").toLowerCase();
    return type === "hidden" || el.name === "bot-field" || el.disabled;
  }

  function getControls(form) {
    return Array.from(form.querySelectorAll(CONTROL_SELECTOR)).filter(
      (el) => !isSkippedControl(el),
    );
  }

  function getErrorTarget(form, el) {
    const fieldErrorId = el.dataset.error;
    if (fieldErrorId) {
      const node = document.getElementById(fieldErrorId);
      if (node) return { id: fieldErrorId, node, shared: false };
    }
    const formTargetSelector = form.dataset.errorTarget;
    if (formTargetSelector) {
      const node = document.querySelector(formTargetSelector);
      if (node && node.id) return { id: node.id, node, shared: true };
    }
    return null;
  }

  function linkError(el, errorId, shown) {
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  }

  function getValidationMessage(el) {
    const v = el.validity;
    if (!v || v.valid) return "";
    if (v.valueMissing) {
      if (el.dataset.errorRequired) return el.dataset.errorRequired;
      if (el.type === "checkbox") return "Please check this box to continue.";
      if (el.type === "email") return "Please enter your email address.";
      return "Please fill out this field.";
    }
    if (v.typeMismatch) {
      if (el.dataset.errorType) return el.dataset.errorType;
      if (el.type === "email") {
        return "Enter an email address in the format you@example.com.";
      }
      if (el.type === "url") {
        return "Enter a valid URL starting with https:// or http://.";
      }
    }
    return el.validationMessage || "Please check this field.";
  }

  function spokenLabel(el) {
    const label = el.labels?.[0];
    if (!label) return el.getAttribute("aria-label") || "";
    const copy = label.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return copy.textContent.replace(/\s+/g, " ").trim();
  }

  function announceError(el, message) {
    if (!message) return;
    const live = ensureAnnouncer();
    const label = spokenLabel(el);
    const prefix = label ? `${label}: ` : "";
    clearTimeout(announceTimer);
    live.textContent = "";
    announcedField = el;
    announceTimer = setTimeout(() => {
      live.textContent = `${prefix}${message}`;
    }, 500);
  }

  function showErrorNode(node, message, { shared = false } = {}) {
    if (!node) return;
    if (shared) {
      if (node.dataset.defaultMessage === undefined) {
        node.dataset.defaultMessage = node.textContent;
      }
      if (node.children.length === 0 && message) {
        node.textContent = message;
      }
    } else if (message) {
      node.textContent = message;
    }
    node.hidden = false;
    node.classList.remove("hidden");
  }

  function hideErrorNode(node, { shared = false } = {}) {
    if (!node) return;
    if (shared && node.dataset.defaultMessage !== undefined) {
      node.textContent = node.dataset.defaultMessage;
    }
    node.hidden = true;
    node.classList.add("hidden");
  }

  function syncControl(form, el, { announce = false, forceValidate = false } = {}) {
    if (isSkippedControl(el)) return true;

    const shouldCheck =
      forceValidate ||
      dirty.has(el) ||
      flagged.has(el) ||
      el.matches(":user-invalid");
    const isInvalid = shouldCheck ? !el.validity.valid : false;
    const target = getErrorTarget(form, el);

    if (isInvalid) {
      const message = getValidationMessage(el);
      el.setAttribute("aria-invalid", "true");
      flagged.add(el);
      if (target) {
        showErrorNode(target.node, message, { shared: target.shared });
        linkError(el, target.id, true);
      }
      if (announce && !announced.has(el)) {
        announceError(el, message);
        announced.add(el);
      }
      return false;
    }

    el.setAttribute("aria-invalid", "false");
    flagged.delete(el);
    announced.delete(el);

    if (target) {
      linkError(el, target.id, false);
      const stillReferenced =
        target.shared &&
        getControls(form).some(
          (other) =>
            other !== el &&
            other.getAttribute("aria-invalid") === "true" &&
            (other.getAttribute("aria-describedby") || "")
              .split(/\s+/)
              .includes(target.id),
        );
      if (!stillReferenced) {
        hideErrorNode(target.node, { shared: target.shared });
      }
    }

    if (form.dataset.errorTarget) {
      const formErrNode = document.querySelector(form.dataset.errorTarget);
      if (formErrNode?.id && (!target || target.id !== formErrNode.id)) {
        linkError(el, formErrNode.id, false);
      }
    }

    if (announcedField === el && announcer) {
      clearTimeout(announceTimer);
      announcer.textContent = "";
    }

    return true;
  }

  function validateForm(form) {
    const controls = getControls(form);
    let firstInvalid = null;

    for (const el of controls) {
      announced.add(el);
      const valid = syncControl(form, el, {
        announce: false,
        forceValidate: true,
      });
      if (!valid && !firstInvalid) firstInvalid = el;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  function setSubmissionError(form, errorNode) {
    if (!form || !errorNode) return;
    if (errorNode.dataset.defaultMessage !== undefined && errorNode.children.length === 0) {
      errorNode.textContent = errorNode.dataset.defaultMessage;
    }
    errorNode.hidden = false;
    errorNode.classList.remove("hidden");

    const primaryField =
      form.querySelector('input[type="email"], input:not([type="hidden"]), textarea') ||
      getControls(form)[0];
    if (primaryField && errorNode.id) {
      primaryField.setAttribute("aria-invalid", "true");
      linkError(primaryField, errorNode.id, true);
      flagged.add(primaryField);
    }
  }

  function clearSubmissionError(form, errorNode) {
    if (!form) return;
    if (errorNode) {
      hideErrorNode(errorNode, { shared: true });
      for (const el of getControls(form)) {
        if (
          (el.getAttribute("aria-describedby") || "")
            .split(/\s+/)
            .includes(errorNode.id)
        ) {
          linkError(el, errorNode.id, false);
          if (el.validity.valid) {
            el.setAttribute("aria-invalid", "false");
            flagged.delete(el);
          }
        }
      }
    }
  }

  function initForm(form) {
    if (form.dataset.formA11yReady === "true") return;
    form.dataset.formA11yReady = "true";
    form.noValidate = true;

    for (const el of getControls(form)) {
      if (!el.hasAttribute("aria-invalid")) {
        el.setAttribute("aria-invalid", "false");
      }
    }

    form.addEventListener(
      "blur",
      (event) => {
        const el = event.target;
        if (!isSkippedControl(el)) {
          syncControl(form, el, { announce: true });
        }
      },
      true,
    );

    form.addEventListener("input", (event) => {
      const el = event.target;
      if (isSkippedControl(el)) return;
      dirty.add(el);
      if (el.getAttribute("aria-invalid") === "true" || flagged.has(el)) {
        syncControl(form, el, { announce: false });
      }
    });

    form.addEventListener("change", (event) => {
      const el = event.target;
      if (isSkippedControl(el)) return;
      dirty.add(el);
      syncControl(form, el, { announce: true });
    });

    form.addEventListener("submit", (event) => {
      if (!validateForm(form)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    });

    form.addEventListener("reset", () => {
      setTimeout(() => {
        for (const el of getControls(form)) {
          dirty.delete(el);
          flagged.delete(el);
          announced.delete(el);
          el.setAttribute("aria-invalid", "false");
          const target = getErrorTarget(form, el);
          if (target) {
            linkError(el, target.id, false);
            hideErrorNode(target.node, { shared: target.shared });
          }
        }
      });
    });
  }

  function initAll() {
    document
      .querySelectorAll("form[data-validated-form], form[data-newsletter-form]")
      .forEach(initForm);
  }

  window.FormA11y = {
    initForm,
    validateForm,
    setSubmissionError,
    clearSubmissionError,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
