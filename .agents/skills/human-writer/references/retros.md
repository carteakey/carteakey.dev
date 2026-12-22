# Writing retros

What happened on real posts, newest first. Add one when a post teaches something the skill didn't know. Keep it short.

## 2026-12-22: NemoChonk 95B on an RTX 4070

**What happened.** The post had grown to about 3,900 words of benchmark log. It took three passes.

1. **Rewritten from the old post and the logs.** Shorter and cleaner, and still too technical. The model had every fact and no idea why the author cared.
2. **Rewritten from a two-minute voice note.** The author said why they ran it: the right size for the machine, what quantization quietly takes away, their job, what the agents were good for. That became the opening and the post finally had a person in it. But the model cut the optimization journey, and that was the useful part.
3. **Journey put back in plain words.** The author asked for a bit less engine detail and a joke. Published at about 1,300 words.

**What we learned.**

- **The author's input made the difference, and editing couldn't replace it.** Get it before drafting. A messy voice note is plenty.
- **Set the stage in the author's voice, then help people do it.** A technical post is still a guide. Keep the journey and the settings, technical enough to be useful and still easy to read.
- **Check what the author says too.** The voice note had two slips (the model's base, and an experiment they'd already run). Fix them and tell the author.
- **Dictation garbles names.** Ask about any you had to guess.
- **Look at the built page.** It was silently dropping `<file>` from a command.
