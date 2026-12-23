// Turns an entry in src/_data/folderHubs.yaml into the posts it names.
// Slugs that aren't listed right now (hidden or future-dated posts in
// production) are skipped; test/folder-hub.test.mjs catches typos.
export function resolveFolderHub(hub, folder) {
  const bySlug = new Map(folder.posts.map((post) => [post.fileSlug, post]));
  const used = new Set();
  const take = (slug) => {
    const post = bySlug.get(slug);
    if (post) used.add(slug);
    return post;
  };
  const withPost = (rows) =>
    (rows || [])
      .map((row) => ({ ...row, post: take(row.post) }))
      .filter((row) => row.post);
  const posts = (slugs) => (slugs || []).map(take).filter(Boolean);

  const resolved = {
    picks: withPost(hub.picks),
    guide: take(hub.guide),
    models: withPost(hub.models),
    sections: (hub.sections || []).map((section) => ({
      title: section.title,
      posts: posts(section.posts),
    })),
    older: posts(hub.older),
  };
  // The newest four, even when a list below names them too.
  resolved.latest = [...folder.posts]
    .sort((a, b) => b.date - a.date)
    .slice(0, 4);
  resolved.rest = folder.posts.filter((post) => !used.has(post.fileSlug));
  return resolved;
}

export function registerFolderHub(eleventyConfig) {
  eleventyConfig.addFilter("folderHub", resolveFolderHub);
}
