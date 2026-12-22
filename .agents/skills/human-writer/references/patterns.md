# Pattern catalogue

Part of `human-writer`. Read it when editing or flagging a draft. "Part 1", "Part 3" and the modes are in `SKILL.md`. The local overrides there come first: no invented facts and zero em dashes.

## A. Staging Instead of Stating

These are the strongest and most frequent tells in current model prose. Act on one sighting.

### 1. Not X but Y

**Watch for:** not X but Y; not just, not only, or not merely X, but Y; it's not X, it's Y; the reversed form X rather than Y; the same contrast split across sentences ("This does not mean X. It means Y."); a clipped negative tail ("..., no guessing").
**Problem:** The negative half names something no one claimed, so the positive half sounds larger. It adds weight without adding a claim. State the point directly. Keep a contrast only when the negative half corrects a belief the reader actually holds, or when both halves carry information.
**Before:**
> It's not just about the beat riding under the vocals; it's part of the aggression and atmosphere. It's not merely a song, it's a statement.
**After:**
> The heavy beat makes the song sound more aggressive.
**Before (split across sentences):**
> This does not mean every choice is equal. It means there is no external system that confirms which choice is right.
**After:**
> The choices differ, but no outside system will tell you which one is right.
**Before (clipped tail):**
> The options come from the selected item, no guessing.
**After:**
> The options come from the selected item, so the user does not have to guess.

### 2. One-Line Closers and Dramatic Fragments

**Watch for:** a one-sentence paragraph that restates the paragraph before it; "That is the real win."; "That distinction matters."; "Read that again."; "Let that sink in."; a closing "Overall" or "Ultimately" verdict that restates the paragraph; the same closer after several sections; a sentence after an example, scene, or number that names what it showed ("This shows the importance of...", "The message was clear:", "It was a lesson in patience."); a row of fragments ("No aesthetic prior. No nostalgia."); counting-repetition fragments ("jammed. Then it jammed again. And again."); one word in ALL CAPS or with periods between words (every. single. day.).
**Problem:** The line asks the reader to pause on a claim instead of adding to it. One short sentence can carry emphasis when it carries a new fact. Cut a closer that repeats, including one that explains an example the reader just saw, and stop there without inventing another moral to fill its place. Keep it when it adds a fact or consequence the example does not show. Merge a row of fragments into a sentence with a specific claim (e.g. "jammed three times").
**Before:**
> Then AlphaEvolve arrived. It had no preference for symmetry. No aesthetic prior. No nostalgia for human taste. The old rules were gone.
**After:**
> AlphaEvolve had no preference for symmetry or for designs that look human-made, so the old rules stopped applying.
**Before (repeated closer):**
> Caching cuts repeat work.
>
> That is the real win.
>
> Retries hide brief outages.
>
> That is the real win.
**After:**
> Caching cuts repeat work.
>
> Retries hide brief outages.

### 3. Sayings That Sound Deep

**Watch for:** the real question is, at its core, in reality, what really matters, fundamentally, the deeper issue, the heart of the matter, X is the Y of Z, X becomes a trap, X is not a tool but a mirror, the language of, the currency of, the architecture of
**Problem:** An ordinary point is dressed as a hidden truth or an aphorism, and the dressing adds no detail. Replace the saying with the specific claim.
**Before:**
> The real question is whether teams can adapt. At its core, what really matters is organizational readiness.
**After:**
> The question is whether teams can adapt. That mostly depends on whether the organization is ready to change its habits.
**Before (aphorism):**
> Symmetry is the language of trust. Efficiency becomes a trap when teams forget the human layer.
**After:**
> Symmetric layouts often feel more predictable to users. Teams can over-optimize workflows and miss how people use them.

### 4. Staged Run-Up Before the Point

**Watch for:** Worth saying plainly:, Worth noting:, To state it plainly:, To put it plainly:, Let's dive in, let's explore, let's break this down, here's what you need to know, now let's look at, without further ado, heads up, quick note, Honestly?, Look, Here's the thing, The thing is, Let's be honest, Real talk, vague "the part" stand-ins ("the hard part is X", "the part nobody tells you about", "the part worth sharing"), and casual versions such as "one thing that bit me, so pay attention"
**Problem:** The writer announces the point or stages a moment of candor instead of making the point. Remove the run-up, not just its tone, and name the actual thing a vague "the part" points to. "Honestly" or "look" inside a casual sentence is ordinary (and fits this author's voice); the tell is the standalone opener before a routine claim.
**Before:**
> Let's dive into how caching works in Next.js. Here's what you need to know.
**After:**
> Next.js caches data at multiple layers, including request memoization, the data cache, and the router cache.
**Before (staged candor):**
> Worth saying plainly: they responded with a ticket number, an assessment of each finding, and a plan.
**After:**
> They responded with a ticket number, an assessment of each finding, and a plan.

### 5. Arguing with No One

**Watch for:** This isn't (mainly) about, I'm not saying, To be clear, Don't get me wrong, This is not to say, Some might say... but, A tempting approach would be, One might be tempted to, An obvious approach would be, You might think... but, It would be easy to just
**Problem:** The text answers an objection or rejects an option that appears nowhere else, usually a leftover from an earlier draft. Remove the defense; if it holds a real claim, state the claim. Keep an objection the text attributes or answers in full, and keep an option a reader would actually weigh. Several unrelated rejections in a row are a stronger sign than one.
**Before:**
> This isn't mainly about prompt length, and I'm not arguing that documentation doesn't matter. You could categorize the problem another way, but the issue is whether the agent can use the instruction when it acts.
**After:**
> The issue is whether the agent can use the instruction when it acts.
**Before (fake alternative):**
> Session tokens are rotated every 24 hours. A tempting approach would be to rotate them by restarting the auth service on a cron job, but that would drop every active session. Rotation happens in place, and clients refresh transparently.
**After:**
> Session tokens rotate in place every 24 hours, and clients refresh transparently.

---

## B. Rhythm by Rule

Shapes and punctuation applied everywhere, whether or not the meaning asks for them.

### 6. Forced Triads

**Problem:** Ideas arrive in threes to sound complete, whether the meaning has three parts or not. The tell can be one sentence ("innovation, inspiration, and insights"), three parallel examples, or three short facts followed by a lesson. Check that each item adds a distinct idea. Merge examples, develop the strongest one, or vary the structure. Keep three real items when the meaning actually needs three.
**Before:**
> The event features keynote sessions, panel discussions, and networking opportunities. Attendees can expect innovation, inspiration, and industry insights.
**After:**
> The event includes talks and panels. There's also time for informal networking between sessions.

### 7. Repeated Sentence Openings

**Problem:** Several sentences in a row start with the same subject, often *she*, *he*, or *this*. Merge the sentences, change the subject, or begin with the action. Do not ban the repeated word; a remaining sentence may still start with "She." Writers also repeat an opening on purpose for rhythm.
**Before:**
> She noted the door. She noted the lock on it. She filed both away.
**After:**
> She noted the door and its lock, then filed both away.

### 8. Dashes as the Universal Connector

**Rule:** Zero em dashes (—) per Part 1 rules, and no en dashes (–) or double hyphens (` -- `) used as clause connectors. Replace with commas, periods, parentheses, or the author's spaced hyphen ` - `. Keep hyphens and en dashes inside code blocks, inline code, commands, paths, URLs, numeric ranges, and established notation (`20–25 °C`, `7–2`, `pp. 12–18`).
**Before:**
> The new policy — announced without warning — affects thousands of workers. The changes -- long overdue according to critics -- will take effect immediately.
**After:**
> The new policy, announced without warning, affects thousands of workers. The changes, long overdue according to critics, will take effect immediately.

### 9. Stacked Qualifiers

**Watch for:** to be fair, it's also possible, could potentially, might arguably, in some cases it may, this is an inference
**Problem:** Repeated hedging until every claim sounds uncertain. Keep qualifiers only when the source supports them and the meaning needs them. Keep scope statements, safety notices, and real corrections. Ordinary hedges such as *perhaps* or *tends to* are human habits and not tells. *Weak alone.*
**Before:**
> It could potentially possibly be argued that the policy might have some effect on outcomes.
**After:**
> The policy may affect outcomes.

### 10. Hyphenated Pairs Everywhere

**Watch for:** high-quality, well-known, well-documented, long-term, real-time, client-facing after the noun they describe
**Problem:** Compound modifiers keep their hyphen before a noun (`a high-quality report`), but drop it after the noun (`the report is high quality`). Words the dictionary always hyphenates, such as third-party and cross-functional, keep it everywhere. *Weak alone.*

### 11. Passive Voice and Missing Subjects

**Problem:** The text hides who acts or drops the subject. Use active voice when it makes the actor and action clearer. *Weak alone.*
**Before:**
> No configuration file needed. The results are preserved automatically.
**After:**
> You do not need a configuration file. The system preserves the results automatically.

---

## C. Inflation and Borrowed Authority

The fact underneath is usually sound. Keep it and remove the dressing.

### 12. Overused AI Words

**Watch for:** Actually, additionally, align with, bolstered, crucial, deep dive, delve, enduring, enhance, garner, gate/gated/gating (figurative; keep technical uses), highlight (verb), interplay, intricate/intricacies, key (adjective), landscape (abstract noun), meaningful, meticulous/meticulously, pivotal, quietly, robust (figurative; keep technical uses), showcase, tapestry (abstract noun), testament, underscore (verb), valuable, vibrant.
**Problem:** Models use these words in clusters far more often than people do. Replace empty praise with direct verbs, plain nouns, and detail. A precise technical term, a literal use, or a formal word outside this list is not a tell by itself. *Weak alone.*
**Before:**
> Additionally, a distinctive feature of Somali cuisine is the incorporation of camel meat. An enduring testament to Italian colonial influence is the widespread adoption of pasta in the local culinary landscape, showcasing how these dishes have integrated into the traditional diet.
**After:**
> Somali cuisine also includes camel meat, which is considered a delicacy. Pasta dishes, introduced during Italian colonization, remain common, especially in the south.

### 13. Inflated Significance

**Watch for:** stands as a testament, a pivotal or crucial moment, plays a key role, marking or shaping the, underscores its importance, reflects a broader, enduring or lasting legacy, setting the stage for, evolving landscape, indelible mark; Despite these challenges... continues to thrive; the future looks bright, exciting times ahead; an imagined stranger scene dramatizing a routine speedup ("You feel it on a Tuesday afternoon when someone's waiting for a file").
**Problem:** An ordinary detail is said to mark an era, prove a legacy, or invent a generic scene. Keep the fact, real plans, and specific experiences the writer actually recounts; cut the grandiosity and imagined filler, and end on the last concrete fact.

### 14. Vague Connection or Association

**Watch for:** associated with, in association with, connected to, in connection with, linked to, tied to
**Problem:** Says two things are connected without saying how. Name the relationship the source gives. If the source does not say, keep the vague wording rather than inventing a role. (Upstream 4.0.0 loosened this to "if you do not know it"; the local override keeps it to the source.)

### 15. Shallow -ing Phrases

**Watch for:** highlighting, underscoring, emphasizing, ensuring, reflecting, symbolizing, contributing to, cultivating, fostering, encompassing, showcasing
**Problem:** An -ing phrase is bolted onto a simple fact to make it sound deeper. Keep the fact; keep the -ing phrase only when the source supports what it claims.
**Before:**
> The temple's color palette of blue, green, and gold resonates with the region's natural beauty, symbolizing Texas bluebonnets and reflecting the community's deep connection to the land.
**After:**
> The temple is painted blue, green, and gold, colors meant to evoke Texas bluebonnets.

### 16. Sales Language

**Watch for:** rich (figurative), profound, exemplifies, commitment to, natural beauty, nestled, in the heart of, groundbreaking, renowned, featuring, diverse array, breathtaking, must-visit, stunning.
**Problem:** The text reads like marketing copy. State what the thing is plainly.

### 17. Borrowed Authority

**Watch for:** experts argue, observers have cited, industry reports, some critics; cited, featured, or profiled in [a list of prestige outlets]; active social media presence.
**Problem:** Unnamed experts or lists of outlets prop up a claim. When the source names who said what, use that. Otherwise cut the claim or the list. A missing citation alone is not a tell; most writing is unsourced. (Upstream 4.0.0's new examples here add facts that aren't in the source; they are deliberately not merged.)

### 18. Avoiding is, are, and has

**Watch for:** serves as, stands as, functions as, operates as, marks, represents [a]; boasts, features, offers, maintains [a]; refers to.
**Problem:** Simple verbs replaced with stiff substitutes. Use *is*, *are*, and *has*.
**Before:**
> Gallery 825 serves as the exhibition space. The gallery features four separate spaces and boasts over 3,000 square feet.
**After:**
> Gallery 825 is the exhibition space. It has four separate spaces and more than 3,000 square feet.

---

## D. Formatting by Rule

### 19. Bold as Decoration

**Problem:** Words are bolded without reason, and every bullet gets a bold label and a colon. Remove the bold unless it is a key term being defined. Turn labeled bullet lists into prose when possible.

### 20. Decorative Headings

**Problem:** Headings capitalize every main word, use emojis/arrows (🚀, 💡, →), or repeat the document title. Use sentence case, remove emojis and decorative horizontal rules.

### 21. Curly Quotation Marks

**Problem:** Curly quotes (“...”) where straight quotes ("...") belong. *Weak alone.*

---

## E. Leftovers from the Chat and Draft

### 22. Chatbot Residue

**Watch for:** I hope this helps, Of course!, Certainly!, Great question!, You're absolutely right, Would you like..., Want me to...?, Should I continue?, let me know, here is a...
**Problem:** Chat wrapper lines left in text that should stand on its own. Cut completely. A plain "let me know" in real correspondence predates chatbots and stays when genuine.

### 23. Knowledge-Limit Disclaimers and Guesses

**Watch for:** as of [date], up to my last training update, while specific details are limited, based on available information, not publicly available, likely [grew up, studied].
**Problem:** Mentioning the model's cutoff date or filling gaps with plausible speculation. Cut the disclaimer or omit the gap.

### 24. Heading Repeated in First Sentence

**Problem:** A heading is immediately followed by a one-line sentence that repeats the heading. Cut the repeated line.

### 25. Writing About the Document Instead of Its Subject

**Watch for:** what the text replaced ("was added to replace"); how it was compiled ("compiled from published pricing"); legends the reader can already see ("the table below compares"); negative or ghost descriptions explaining what was removed or what the software *does not* do ("not the plain text version, which the caller does not keep").
**Problem:** The text narrates its own creation or describes non-behavior instead of current behavior, a frequent tell in DeepSeek, GLM, and early Claude drafts. Talk about the subject, not the document or deleted code. Keep provenance, methods needed to reproduce results, conventions readers cannot infer, and source credits the reader can follow (AGENTS.md requires keeping source URLs and author names); cut only the account of how you worked. Keep a caveat that changes what the reader should do. *Weak alone.*

---

## F. Writing for the Wrong Reader

### 26. Re-explaining What the Reader Knows

**Watch for:** A reply that walks through the entire background, diagnosis, and evidence before stating the decision.
**Problem:** The reader already has the context. Lead with the decision and state only the new information needed to act.

---

## G. Narrative Tells (carteakey.dev conventions, not upstream)

These show up in long `ai-assisted` story posts and pass every per-1k metric in Part 1. They are conventions for reading, not rules to satisfy: there is deliberately no script for them, because a model told to pass a checker learns the checker, not the voice. The examples come from the alvidaa post (Nov 2026); the next post will fail in its own way, so read for the *kind* of problem, not these exact words. When the author spots a new kind while reading, add it here with the post it came from.

### 27. Stacked Metaphors
A hotel phone, then a bouncer, then a security guard, then a cage, all in one post. Each one alone is fine. Stacked, they read as a model explaining. Keep the single best comparison in the post.

### 28. Punchline Captions
Every image caption ends on a quip. The author's captions are mostly plain, and a joke lands because it's rare. Two or three per post at most; the rest describe the image.

### 29. Mic-Drop Section Endings and Essay Closers
Every section closes on a short, quotable line after the facts are done, or the post tacks on a whole trailing `## Why this matters` / `## What This Proves` section lecturing about "the AI industry" after the build log is already finished. End each section on the last fact, and end the post on the last benchmark, roadmap item, or `Run` block.

### 30. Setup Sentences and Staged-Candor Prefixes
Sentences or prefixes that announce the next sentence or stage candor ("Then came the comedy.", "Here's how it worked.", "Worth saying plainly:", "To put it plainly:") instead of saying something. Delete the prefix and start with the fact.

### 31. Same Fact, Three Homes
The same steps told in prose, again in a table, again in a timeline. Pick one home for each fact: tables hold detail, prose holds why, timelines hold order.

### 32. Cryptic Headings (Without Flattening Personality Into Changelog Labels)
Only fix a heading when a reader has no idea what the section is about ("The same door, walked further", "Close"). **Never** flatten lively, natural headings that already have personality and a clear hook ("Of course we ran Doom", "What if it breaks?", "The Temptation of 'Cheating' Benchmarks", "The firmware is more legible than it should be") into dry, over-literal index labels ("Doom on the framebuffer", "Rollback and brick risk", "Sweep 1: catching `STRATA_ROUTE_PRIOR`").

### 33. "We" Hiding Who Did What (or Startup "We" on Solo Projects)
In model-assisted posts "we" blurs the author's decisions with the model's execution, or slips into launch-post press-release voice ("When we designed Herding", "Our roadmap focuses on") on a solo tool. Use "I" / "my" for solo projects and what the author decided, and name the model/agent for what it did. In human tutorials "we" (author and reader) is fine.

### 34. The Frictionless Arc
Every obstacle falls on the next try, nobody gets bored or annoyed, and there's no doubt anywhere. Real build logs have dead ends. Point to where the author was probably stuck and ask him what it was like. Never invent the frustration.

---

## H. Measured Phrase Tells (tropes.fyi, carteakey.dev conventions)

From the tropes.fyi list and the writing-whip skill (Ossama Chaib, CC BY 4.0, tracked in `.agents/sources.yaml`). Only the entries that never appear in this author's `authored_by: human` posts are adopted (measured 2026-11-10, per 1k words). The rest of writing-whip was rejected because it bans things the author does on purpose; `sources.yaml` lists what and why.

### 35. Unicode Arrows in Prose

**Watch for:** → ⇒ ➜ ← used as connectors in sentences or lists ("Input → Processing → Output", "this leads to X → which means Y").
**Problem:** Human 0.04, AI-assisted 0.48: the strongest single separator measured on this blog. Rewrite as a sentence, or type `->` inside a code span when it really is a pipeline. Leave arrows inside code blocks, UI labels, and templates alone.

### 36. Counting Before Listing

**Watch for:** "for two reasons", "three things", "four lessons", "five ways" before the list arrives.
**Problem:** Human 0, AI-assisted 0.16. The count is a run-up (§4) that the list already states. Drop the number and give the items.
**Before:**
> There are two reasons I switched. First, the price. Second, the context window.
**After:**
> I switched for the price and the context window.

### 37. A List Written as Prose

**Watch for:** successive paragraphs opening "The first…", "The second…", "The third…".
**Problem:** Human 0, AI-assisted 0.16. It's a list pretending not to be one. Write the list, or write real prose where each paragraph follows from the last.

### 38. Asking and Answering Your Own Question

**Watch for:** "The result? Devastating." "The catch? It only works on Linux." A short question nobody asked, answered in a fragment.
**Problem:** Human 0, AI-generated 0.51. State the result. Real questions to the reader are fine and are part of the author's voice (2.4 per 1k); the tell is the question the writer answers in the next breath.

### 39. Signposted Conclusion

**Watch for:** In conclusion, To sum up, In summary, To summarize.
**Problem:** Human 0. Part 1 already says the author cuts off cleanly without a recap; this is the phrase-level version. Delete the signpost, and usually the recap with it.

---

## When Not to Act

Leave a watched phrase alone inside a direct quotation, a title, a proper name, or a passage that discusses the phrase. 

Keep the details that carry the writer's authentic voice:
- Specific, unusual details ("the lawyer who used to work upstairs from my dentist").
- Mixed feelings and unresolved tension ("I think this is mostly good, but it bothers me").
- Natural era-bound references and in-jokes.
- Genuine asides, parentheticals, and earned reactions (e.g. the author's real surprise reaction in Part 1).
