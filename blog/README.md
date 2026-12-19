# Blog

The blog is plain, hand-written HTML. There is no build step and no
dependencies — every file here is served exactly as it appears on disk. It
shares `assets/css/site.css` and `assets/js/site.js` with the homepage.

```
blog/
  index.html                          the post index
  README.md                           this file
  <slug>/
    index.html                        one directory per post
```

## Adding a post

**1. Create the post page.**

Copy `blog/from-arduino-to-production/index.html` to
`blog/<your-slug>/index.html` and edit it. The slug is the directory name —
keep it lowercase and hyphenated.

**2. Check your asset paths.**

They differ by depth, and this is the one thing that is easy to get wrong:

| Page location | Stylesheet | Script |
|---|---|---|
| `/blog/index.html` | `../assets/css/site.css` | `../assets/js/site.js` |
| `/blog/<slug>/index.html` | `../../assets/css/site.css` | `../../assets/js/site.js` |

**3. Add the post to the index.**

Add a matching entry to the `<ul class="post-list">` in `blog/index.html`,
newest first:

```html
<li class="post-card">
	<div class="post-meta">
		<time datetime="2026-11-28">28 November 2026</time>
		<span class="post-tag">Engineering</span>
	</div>
	<h3><a href="<your-slug>/">Your post title</a></h3>
	<p>A one or two sentence summary.</p>
	<a class="post-more" href="<your-slug>/">Read the post &rarr;</a>
</li>
```

**4. Add the post to the homepage teaser.**

Copy the same card into the `<ul class="post-list">` in the `#writing` section
of `index.html`. Keep the three most recent — the homepage teaser and the blog
index are maintained by hand, so they are the only two places to update.

## Styles available to posts

Long-form content sits inside `.prose`, which handles the measure, line height
and typography. These elements are styled already:

- `h2`, `h3`, `p`, `ul`, `ol`, `li`, `strong`, `em`
- `a` — links
- `blockquote` — pull quote
- `code` — inline code
- `pre` — code block
- `hr` — divider

Useful classes:

- `.post-meta` — the date and tag row
- `.post-tag` — a single tag chip
- `.article-footer` — the divider and "All posts" link at the bottom

## Adding a tag

Tags are plain text in a `<span class="post-tag">`. There is no tag index
page — if you want one, the simplest option is to add a tag page per tag and
link it from the tag chip.

## A note on the index teaser

The homepage "Latest Writing" section and the blog index are both updated by
hand. If you end up publishing often enough for that to become tedious, the
natural upgrade is a small generator script that reads a folder of posts and
writes both indexes. It is deliberately not here yet.
