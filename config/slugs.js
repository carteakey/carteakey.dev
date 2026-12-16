// Shared slug canonicalisation for engagement counters.
// Pure module: no env, Redis, or network access at import time, so both
// the Eleventy data layer and the Netlify functions can import it safely.

export const LEGACY_SLUG_ALIASES = {
  "optimizing-gpt-oss-120b-local-inference": [
    "optimizing gpt-oss-120b-local inference",
  ],
  "why-one-should-self-host-in-2025": [
    "why-one-should-self-host-in-2024-draft",
  ],
  "exposing-local-llms-to-the-internet": [
    "exposing-local-llms-to-the-internet-draft",
  ],
  "mounting-additional-drives-in-wsl2": [
    "mounting-additional-drives-in-wsl2-draft",
  ],
  "guide-to-forcing-or-blocking-windows-updates": [
    "guide-to-forcing-or-blocking-windows-updates-draft",
  ],
  "remoting-into-wsl2-externally-the-easy-way": [
    "remoting-into-wsl2-externally-the-simple-way",
  ],
};

const CANONICAL_BY_ALIAS = Object.entries(LEGACY_SLUG_ALIASES).reduce(
  (acc, [canonicalSlug, aliases]) => {
    aliases.forEach((aliasSlug) => {
      acc[aliasSlug] = canonicalSlug;
    });
    return acc;
  },
  {},
);

function splitSlugNamespace(slug) {
  const parts = slug.split(":");
  if (parts.length < 2) {
    return { namespace: "", baseSlug: slug };
  }

  const namespace = `${parts.shift()}:`;
  return { namespace, baseSlug: parts.join(":") };
}

function withNamespace(namespace, slug) {
  return `${namespace}${slug}`;
}

function toHyphenSlug(slug) {
  return slug.trim().replace(/\s+/g, "-");
}

export function resolveCanonicalSlug(slug) {
  const { namespace, baseSlug } = splitSlugNamespace(slug);
  const canonicalBaseSlug =
    CANONICAL_BY_ALIAS[baseSlug] ||
    (baseSlug.includes(" ") ? toHyphenSlug(baseSlug) : baseSlug);
  return withNamespace(namespace, canonicalBaseSlug);
}

export function getAliasCandidates(canonicalSlug) {
  const { namespace, baseSlug } = splitSlugNamespace(canonicalSlug);
  const explicitAliases = LEGACY_SLUG_ALIASES[baseSlug] || [];
  const aliases = [...explicitAliases];

  if (baseSlug.includes("-")) {
    const spaceVariant = baseSlug.replace(/-/g, " ");
    if (spaceVariant !== baseSlug) {
      aliases.push(spaceVariant);
    }
  }

  return [...new Set(aliases)].map((aliasBaseSlug) =>
    withNamespace(namespace, aliasBaseSlug),
  );
}
