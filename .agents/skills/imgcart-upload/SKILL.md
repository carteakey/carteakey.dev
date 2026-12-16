---
name: imgcart-upload
description: >
  Put media into R2 through ImgCart (img.carteakey.dev) with
  utils/drain-imgcart-inbox.mjs: key prefixes, flags, verification, manifest
  capture, and the retry rules for the HTTP 503 the Worker returns on some
  uploads. Use when publishing images for a post or note, migrating repo images
  off git, bulk-uploading a folder, or when an upload fails with 503.
---

# ImgCart upload

Every new image goes to R2 first. `src/static/img` keeps only versioned
thumbnails, Excalidraw sources, and small inline sketches (see the repo
`AGENTS.md`).

## Credentials

`IMGCART_URL` and `IMGCART_TOKEN` live in the repo's gitignored `.env`. The
script loads that file itself, so an exported shell env is not required.

```sh
grep -oE "^IMGCART_[A-Z]+" .env   # names only, never print values
```

If they are missing, copy them from a machine that has them
(`ssh m1 'grep -E "^IMGCART_(URL|TOKEN)=" ~/repos/carteakey.dev/.env' >> .env`,
`chmod 600 .env`). They are **not** in Netlify env: uploads are local-only.
Never write the token into a skill, a note, a commit, or a chat message.

Verify before a batch:

```sh
curl -s -o /dev/null -w '%{http_code}\n' "$IMGCART_URL/health"                        # 200
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $IMGCART_TOKEN" \
  "$IMGCART_URL/api/images?limit=1"                                                    # 200
```

`401` means the token does not match the Worker's `AUTH_SECRET`; `200` on
`/health` but `401` on `/api/*` is exactly that case.

## Upload one file

```sh
node utils/drain-imgcart-inbox.mjs upload <file> --slug <prefix/slug> \
  --webp --max-edge 1600 [--alt "text"] [--tags a,b] \
  [--visibility public|private] [--thumb-width 480 --thumb-slug <prefix/thumbs/slug>]
```

- Loads `.env`, so no export step.
- `--webp` converts and strips EXIF/GPS. Always pass it for public media.
- `--max-edge 1600` caps the long edge; it never upscales.
- Prints JSON: `key`, `url`, `width`, `height`, `bytes`, thumbnail fields, and
  an `automation` block proving whether the slug was generated or supplied.
- Uploads are **additive**. Nothing is deleted locally and nothing is removed
  from R2. Re-uploading the same slug overwrites that object, so a changed
  image either takes a new slug or needs an intentional replace.

## Prefixes

| Destination | Prefix |
| --- | --- |
| `/gallery/` full-res + grid thumb | `carteakey/photos/<slug>.webp`, `carteakey/photos/thumbs/<slug>.webp` |
| `/vibes/` | `carteakey/vibes/<slug>.webp` |
| `/folio/agent-tick/` | `carteakey/ai-memes/<slug>.webp` |
| Post, note, review figures | `carteakey/posts/<post-slug>/<name>.webp`, `carteakey/notes/<slug>.webp` |
| Infographics | `infographics/<slug>.png` |
| Private capture queue | `_inbox/<timestamp>-<sha>.<ext>` |

Keep a folder's existing structure under the post prefix when migrating a set
(`carteakey/posts/image-generator-battle/images/kitchen-sign/…`), so the old path
in the markdown maps one-to-one onto the new key.

## Rules

1. **Never commit new binaries** to `src/static/img`. R2 first, shortcode second.
2. **Do not silently downscale evidence.** Comparison and benchmark images are
   the record; keep `--max-edge 1600` unless the destination genuinely needs
   less, and say so if it does.
3. **Capture the manifest before editing content.** Post images need `width` and
   `height` for `{% remote_image %}` or the page shifts on load. Write every
   response to a file as you go.
4. **Order of operations:** upload → rewrite references → verify in production
   → delete local files last. Deleting first turns a failed upload into a broken
   page.
5. **Public prefixes only for public material.** `visibility: private` objects
   are never served from `GET /<key>`.
6. **Sequential, never parallel.** The Worker runs AI metadata per upload; a
   parallel batch is slower and triggers more failures.

## Batch pattern

```sh
dir=src/static/img/<folder>; out=/tmp/mig; mkdir -p "$out"; fails=0
for f in $(find "$dir" -name '*.png' | sort); do
  rel=${f#"$dir"/}
  node utils/drain-imgcart-inbox.mjs upload "$f" \
    --slug "carteakey/posts/<post-slug>/${rel%.png}" \
    --webp --max-edge 1600 > "$out/${rel//\//_}.json" 2>&1
  if grep -q '503' "$out/${rel//\//_}.json"; then
    fails=$((fails+1))
    [ "$fails" -ge 3 ] && { echo "ABORT: 3 consecutive 503s, upload path is down"; break; }
  else
    fails=0
  fi
done
grep -l '"key"' "$out"/*.json | wc -l      # succeeded
grep -l '503'    "$out"/*.json | wc -l      # failed
```

Expect roughly 20–30 s per image: the Worker calls Vertex AI for slug, alt,
tags and OCR on every upload. A 70-image folder is a 30-minute job, so run it in
the background and poll the response files for progress.

## The HTTP 503 failure mode

Symptom:

```
HTTP 503 from https://img.carteakey.dev/api/upload: Service Unavailable
```

**It is the upload path, not your file, and the body comes from the edge.**
Measured on 2026-12-16 while migrating `src/static/img/image-generator-battle`
(71 files):

- The first ~24 uploads succeeded, then every upload failed with 503 —
  34 failures out of 61 attempts, spread across six prompt folders.
- A file that had uploaded successfully 40 minutes earlier failed on re-upload,
  same bytes, same slug. `--max-edge 1024` did not help either.
- `GET /health` and authenticated `GET /api/images` kept returning `200`.
- `POST /api/upload` **without** auth returns `401 {"error":"unauthorized"}`, and
  **with** auth and an empty body returns `500 {"error":"internal_error", ...}`.
  The Worker is running and answering.
- Workers analytics (`cf sql`, `events.workersInvocations`) show only `200`, `302`
  and `404` for the script in that window — **no `5xx` invocation at all**.
- The 503 body is the bare text `Service Unavailable`, not the Worker's JSON.

Put together: the request never completes inside the runtime, the platform
returns its generic 503, and no invocation is recorded against the script. The
most likely mechanism is the invocation being terminated on a runtime limit
(the 30 s wall clock is the usual one) while the AI metadata step waits on
Vertex Express Mode — which also explains why it started mid-batch rather than
on one bad file, and why cheap requests still work.

So it is a server-side failure in the upload path, and **the durable fix belongs
in ImgCart**: metadata should be best-effort, and the image should still store if
the AI step fails or times out. Until that ships there is no client-side
workaround — the CLI has no flag to skip the AI step.

The rule follows from the evidence: **never diagnose a 503 as "this image is
bad".** Use a canary instead.

Canary test — run before resuming a batch, and after a 3-failure abort:

```sh
# any file that already uploaded once; re-upload is idempotent (same slug)
node utils/drain-imgcart-inbox.mjs upload <known-good.png> --slug <its-existing-slug> \
  --webp --max-edge 1600
```

- Canary **succeeds** → path is healthy, resume the batch, treat earlier
  failures as isolated.
- Canary **fails with 503** → stop. Every further upload fails, so the batch is
  only burning time. Re-canary later, and if it keeps failing, check whether the
  Worker is even recording invocations (`cf sql` on `events.workersInvocations`):
  no `5xx` rows plus a plain-text 503 body means the runtime killed it, not the
  script returning an error.

Abort after three consecutive 503s. Report the failed list by name and leave the
local files in place; a partial batch is a resumable batch because uploads
overwrite by slug.

## Verify after upload

```sh
curl -s -o /dev/null -w '%{http_code} %{size_download}B %{content_type}\n' \
  "https://img.carteakey.dev/carteakey/posts/<slug>/<name>.webp"     # 200 image/webp
```

Then reference it with `{% remote_image %}` / `{% remote_image_cc %}` (never
markdown `![]()`), and confirm the page still builds and renders in light, dark,
and mobile (`visual-check`).

## Related

- `media-import`: classify new captures and drain the private `_inbox/`
  (`list`, `pull`, `ack`, `promote` are the other subcommands of the same CLI).
- `sketches`: generating the thumbnail or diagram that will be uploaded.
