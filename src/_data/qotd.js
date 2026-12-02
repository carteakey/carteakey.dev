import OpenAI from "openai";
import { AssetCache } from "@11ty/eleventy-fetch";
import quotes from "./quotes.js";

const QOTD_TOPICS = [
  "simplicity in engineering",
  "curiosity and science",
  "craftsmanship and making things",
  "patience and time",
  "reading and books",
  "learning from failure",
  "attention and focus",
  "solitude and thinking",
  "writing and clarity",
  "systems and complexity",
  "doubt and skepticism",
  "persistence and habits",
  "music and art",
  "tools and technology",
  "observation and wonder",
  "memory and history",
  "restraint and editing",
  "play and experimentation",
  "courage and independence",
  "perspective and humility",
  "architecture and design",
  "change and adaptation",
  "nature and stillness",
  "discovery and invention",
  "conversation and listening",
  "work and boredom",
  "freedom and responsibility",
  "humor and absurdity",
  "teaching and learning",
  "long-term thinking",
];

function dailyTopic() {
  const now = new Date();
  const start = Date.UTC(now.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start) / 86400000);
  return QOTD_TOPICS[dayOfYear % QOTD_TOPICS.length];
}

function buildQuotePrompt() {
  const topic = dailyTopic();
  return (
    `Give one concise, well-known quote (1 to 2 sentences) about ${topic}. ` +
    "Reply with a single line of plain text only in the format: Quote - Author. " +
    "No commentary, no markdown, no disclaimer."
  );
}

function cleanQuoteText(raw) {
  if (!raw || typeof raw !== "string") return "";
  const stripped = raw
    .trim()
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/\n?```$/i, "")
    .trim();
  // Take only the first non-empty line so trailing disclaimers are dropped.
  const firstLine =
    stripped
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean) || "";
  if (!firstLine || firstLine.length > 320) return "";
  if (
    /\b(unknown author|anonymous|as an ai|i can't|i cannot)\b/i.test(firstLine)
  ) {
    return "";
  }
  return firstLine;
}

function getRandomLocalQuote() {
  const available = Array.isArray(quotes)
    ? quotes.filter(
        (item) => !(item && typeof item === "object" && item.enabled === false),
      )
    : [];

  if (!available.length) {
    return {
      quote:
        "The illiterate of the 21st century will not be those who cannot read and write, but those who cannot learn, unlearn, and relearn. - Alvin Toffler",
      provider: "Fallback",
    };
  }

  // Prefer concise lines so multi-paragraph passages don't stretch the homepage card.
  const concise = available.filter(
    (item) => (item.quote || "").trim().length <= 240,
  );
  const pool = concise.length ? concise : available;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  const rawText = (picked.quote || "").trim();
  const text = rawText.replace(/\s*\n+\s*/g, " ");
  const author = (picked.author || "").trim();
  const formatted = author ? `${text} - ${author}` : text;

  return {
    quote: formatted,
    rawQuote: text,
    author,
    provider: "Saved Lines",
  };
}

async function getLocalLlmQuote() {
  const baseURL = process.env["LOCAL_LLM_URL"];
  const apiKey = process.env["LOCAL_LLM_TOKEN"];
  if (!baseURL || !apiKey) {
    throw new Error("LOCAL_LLM_URL or LOCAL_LLM_TOKEN is not set");
  }

  const model = process.env["LOCAL_LLM_MODEL"] || "inkling-2-mini";
  const client = new OpenAI({
    baseURL: baseURL.replace(/\/$/, ""),
    apiKey,
    timeout: 25000,
  });

  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: "user", content: buildQuotePrompt() }],
    max_tokens: 140,
    temperature: 0.7,
    chat_template_kwargs: { enable_thinking: false },
  });

  const cleaned = cleanQuoteText(completion.choices?.[0]?.message?.content);
  if (!cleaned) {
    throw new Error(`Local model ${model} returned an unusable quote`);
  }

  return {
    quote: cleaned,
    provider: `Local (${model})`,
  };
}

async function getOpenRouterQuote() {
  const apiKey = process.env["OPENROUTER_API_KEY"];
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }

  const client = new OpenAI({
    baseURL:
      process.env["OPENROUTER_API_URL"] || "https://openrouter.ai/api/v1",
    apiKey,
    timeout: 12000,
    defaultHeaders: {
      "HTTP-Referer": process.env["SITE_URL"] || "https://carteakey.dev",
      "X-Title": process.env["SITE_NAME"] || "carteakey.dev",
    },
  });

  const configuredModel = process.env["OPENROUTER_MODEL"];
  const candidateModels = [
    configuredModel,
    "openrouter/free",
    "google/gemma-4-31b-it:free",
    "google/gemma-4-26b-a4b-it:free",
    "baidu/ernie-5.5-flash-preview:free",
    "nvidia/nemotron-3.5-super-vl:free",
    "nvidia/nemotron-3.5-lightning:free",
  ].filter(Boolean);

  const uniqueModels = [...new Set(candidateModels)];
  const prompt = buildQuotePrompt();

  let lastError = null;
  for (const model of uniqueModels) {
    try {
      const completion = await client.chat.completions.create({
        model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 500,
      });

      const content = completion.choices?.[0]?.message?.content;
      const cleaned = cleanQuoteText(content);
      if (cleaned) {
        return {
          quote: cleaned,
          provider: `OpenRouter (${completion.model || model})`,
        };
      }
    } catch (err) {
      lastError = err;
      console.warn(`OpenRouter model ${model} failed:`, err.message || err);
    }
  }

  throw lastError || new Error("All OpenRouter candidate models failed");
}

async function getOpenAIQuote() {
  const apiKey = process.env["OPENAI_API_KEY"];
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const client = new OpenAI({
    apiKey,
    timeout: 10000,
  });

  const completion = await client.chat.completions.create({
    model: process.env["OPENAI_MODEL"] || "gpt-4o-mini",
    messages: [{ role: "user", content: buildQuotePrompt() }],
    max_tokens: 140,
  });

  const cleaned = cleanQuoteText(completion.choices?.[0]?.message?.content);
  if (!cleaned) {
    throw new Error("OpenAI returned an unusable quote");
  }
  return {
    quote: cleaned,
    provider: "OpenAI",
  };
}

async function generateQuote() {
  if (process.env["LOCAL_LLM_URL"] && process.env["LOCAL_LLM_TOKEN"]) {
    try {
      return await getLocalLlmQuote();
    } catch (error) {
      console.warn(
        "Local LLM QOTD failed, trying other providers:",
        error.message || error,
      );
    }
  }

  if (process.env["OPENROUTER_API_KEY"]) {
    try {
      return await getOpenRouterQuote();
    } catch (error) {
      console.warn(
        "OpenRouter QOTD failed, trying other providers:",
        error.message || error,
      );
    }
  }

  if (process.env["OPENAI_API_KEY"]) {
    try {
      return await getOpenAIQuote();
    } catch (error) {
      console.warn("OpenAI QOTD failed:", error.message || error);
    }
  }

  console.log(
    "No external AI providers succeeded for QOTD, pulling random quote from saved lines.",
  );
  return getRandomLocalQuote();
}

export default async function () {
  const qotd = new AssetCache("qotd");

  if (qotd.isCacheValid("1d")) {
    const cached = await qotd.getCachedValue();
    // Bypass cache if it holds a static/local fallback so a transient outage
    // recovers on the next build instead of pinning Saved Lines for 24h.
    if (
      cached &&
      cached.quote &&
      cached.provider !== "Fallback" &&
      cached.provider !== "Saved Lines" &&
      !cached.quote.includes("Alvin Toffler")
    ) {
      return cached;
    }
  }

  try {
    const result = await generateQuote();
    if (result.provider !== "Fallback" && result.provider !== "Saved Lines") {
      await qotd.save(result, "json");
    }
    return result;
  } catch (e) {
    console.warn(
      "QOTD generation failed, falling back to saved quotes:",
      e.message || e,
    );
    return getRandomLocalQuote();
  }
}
