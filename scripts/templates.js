// HTML and Atom templates. Plain template literals: no templating language to learn.
import { escapeHtml as e, escapeXml as x, formatDate } from './util.js';

export function layout(site, { title, description, body, current }) {
  const pageTitle = title ? `${site.title}: ${title}` : site.title;
  const nav = [
    ['/', 'Home'],
    ['/weblog/', 'Ramblings'],
    ['https://www.linkedin.com/in/benedict-poole', 'LinkedIn'],
    ['https://ldcvia.com/', 'LDC Via'],
    ['https://github.com/benpoole/', 'GitHub'],
  ]
    .map(([href, label]) => (href === current ? label : `<a href="${href}">${label}</a>`))
    .join(' &bull;\n      ');

  return `<!DOCTYPE html>
<html lang="en-gb">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${e(pageTitle)}</title>
    <link rel="shortcut icon" type="image/png" href="/favicon.png" />
    <link rel="stylesheet" type="text/css" href="/style.css" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,400;0,600;1,400;1,600&family=PT+Serif:ital,wght@0,400;0,600;1,400;1,600&display=swap"
    />
    <link rel="alternate" type="application/atom+xml" title="${e(site.title)} — ${e(site.weblogTitle)}" href="/weblog/feed.xml" />
    <meta name="description" content="${e(description || site.description)}" />
    <meta name="author" content="${e(site.author)}" />
    <meta name="theme-color" content="hsl(212, 70%, 40%)" />${statsBeacon(site)}
  </head>

  <body>
    <header>
      <span id="linky-loodle"><a href="${e(site.url)}/">${e(site.title)}</a></span>
      <p id="tagline">IT wrangler &bull; East Anglia</p>
    </header>

    <nav aria-label="Site navigation">
      ${nav}
    </nav>

    <main>
      <div class="inner">
        ${body}
      </div>
    </main>

    <footer>
      <div class="inner">&copy; ${new Date().getFullYear()} ${e(site.author)}</div>
    </footer>
  </body>
</html>
`;
}

/**
 * Cookie-less page-view beacon for the stats app. Sends only the path and the
 * referrer; skipped for Do Not Track, Global Privacy Control, automated browsers
 * and anything not served from the live site (such as `npm run serve`).
 */
export function statsBeacon(site) {
  if (!site.statsUrl) return '';
  const host = new URL(site.url).hostname;
  return `
    <script>
      (function (d, n, w) {
        if (n.doNotTrack === '1' || w.doNotTrack === '1' || n.globalPrivacyControl || n.webdriver) return;
        if (location.hostname !== ${JSON.stringify(host)} || !n.sendBeacon) return;
        var send = function () {
          n.sendBeacon(${JSON.stringify(site.statsUrl.replace(/\/+$/, '') + '/hit')}, JSON.stringify({ p: location.pathname, r: d.referrer }));
        };
        if (d.prerendering) d.addEventListener('prerenderingchange', send, { once: true });
        else send();
      })(document, navigator, window);
    </script>`;
}

export function postMeta(site, post) {
  const tags = post.tags.length
    ? ` &bull; ${post.tags.map((t) => `<a href="/weblog/tags/${t.slug}/" rel="tag">${e(t.name)}</a>`).join(', ')}`
    : '';
  return `<div class="post-meta">
            <time datetime="${post.date.toISOString()}">${formatDate(post.date, site.timeZone)}</time>${tags}
          </div>`;
}

function article(site, post, heading) {
  const title =
    heading === 'h1'
      ? `<h1>${e(post.title)}</h1>`
      : `<h2><a href="${post.url}">${e(post.title)}</a></h2>`;
  return `        <article class="post">
          ${title}
          <div class="post-body">
${post.html}
          </div>
          ${postMeta(site, post)}
        </article>`;
}

const browseLinks = `<p class="meta-nav">
          <a href="/archive.html">All posts</a> &bull; <a href="/weblog/tags/">By tag</a> &bull; <a href="/weblog/categories/">By category</a> &bull; <a href="/weblog/feed.xml">Feed</a>
        </p>`;

function postList(site, posts) {
  return `<ul>
${posts
  .map(
    (p) =>
      `          <li><a href="${p.url}">${e(p.title)}</a> <span class="post-meta">${formatDate(p.date, site.timeZone)}</span></li>`,
  )
  .join('\n')}
        </ul>`;
}

export function postPage(site, post, { newer, older }) {
  const pager = [
    newer && `Newer: <a href="${newer.url}">${e(newer.title)}</a>`,
    older && `Older: <a href="${older.url}">${e(older.title)}</a>`,
  ].filter(Boolean);
  const body = `        ${browseLinks}
${article(site, post, 'h1')}
        ${pager.length ? `<p>${pager.join('<br />\n          ')}</p>` : ''}
        ${browseLinks}`;
  return layout(site, { title: post.title, description: post.description, body });
}

export function indexPage(site, posts) {
  const full = posts.slice(0, site.indexFullPosts);
  const hasOlder = posts.length > full.length;
  const body = `${browseLinks}
${full.map((p) => article(site, p, 'h2')).join('\n\n')}
${hasOlder ? '        <h3><a href="/archive.html">Older posts</a></h3>' : ''}
${posts.length ? '' : '        <p>No posts yet.</p>'}`;
  return layout(site, { title: site.weblogTitle, body, current: '/weblog/' });
}

/**
 * Every post, grouped by year (newest first). `intro` is the HTML fragment from
 * archive.html in the project root. Each year heading has id="<year>", so
 * /archive.html#2014 jumps straight to 2014.
 */
export function archivePage(site, { intro, years }) {
  const jump = years.map((y) => `<a href="#${y.year}">${y.year}</a>`).join(' &bull; ');
  const sections = years
    .map(
      (y) => `        <section class="archive-year">
          <h2 id="${y.year}"><a href="#${y.year}">${y.year}</a></h2>
          ${postList(site, y.posts)}
        </section>`,
    )
    .join('\n\n');
  const body = `        ${browseLinks}
${intro}
        ${years.length ? `<p class="meta-nav archive-jump">${jump}</p>` : '<p>No posts yet.</p>'}

${sections}
        ${browseLinks}`;
  return layout(site, { title: 'Archive', body });
}

/** Index of all tags or all categories. */
export function groupIndexPage(site, { heading, base, groups }) {
  const items = groups
    .map((g) => `          <li><a href="/weblog/${base}/${g.slug}/">${e(g.name)}</a> (${g.posts.length})</li>`)
    .join('\n');
  const body = `        ${browseLinks}
        <h1>${heading}</h1>
        <ul>
${items}
        </ul>
        ${browseLinks}`;
  return layout(site, { title: heading, body });
}

/** Posts within one tag or category. */
export function groupPage(site, { heading, group }) {
  const body = `        ${browseLinks}
        <h1>${heading} &#8220;${e(group.name)}&#8221;</h1>
        ${postList(site, group.posts)}
        ${browseLinks}`;
  return layout(site, { title: `${heading} “${group.name}”`, body });
}

export function atomFeed(site, posts) {
  const abs = (path) => site.url + path;
  const updated = (posts[0]?.date ?? new Date()).toISOString();
  const entries = posts
    .map(
      (p) => `  <entry>
    <title>${x(p.title)}</title>
    <link href="${abs(p.url)}" />
    <id>${abs(p.url)}</id>
    <published>${p.date.toISOString()}</published>
    <updated>${p.date.toISOString()}</updated>
    <category term="${x(p.category.name)}" />
${p.tags.map((t) => `    <category term="${x(t.name)}" />`).join('\n')}
    <content type="html" xml:base="${abs(p.url)}">${x(p.html)}</content>
  </entry>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${x(site.title)}: ${x(site.weblogTitle)}</title>
  <subtitle>${x(site.description)}</subtitle>
  <link href="${abs('/weblog/feed.xml')}" rel="self" type="application/atom+xml" />
  <link href="${abs('/weblog/')}" rel="alternate" type="text/html" />
  <id>${abs('/weblog/')}</id>
  <updated>${updated}</updated>
  <author><name>${x(site.author)}</name></author>
${entries}
</feed>
`;
}

/**
 * Replaces the old single-page weblog.html. Old links look like
 * weblog.html#<anchor>; the fragment never reaches the server, so
 * the mapping has to happen in the browser.
 */
export function legacyRedirectPage(posts) {
  const map = Object.fromEntries(posts.map((p) => [p.legacyId, p.url]));
  return `<!DOCTYPE html>
<html lang="en-gb">
  <head>
    <meta charset="utf-8" />
    <title>The weblog has moved</title>
    <meta name="robots" content="noindex" />
    <link rel="canonical" href="/weblog/" />
    <script>
      var posts = ${JSON.stringify(map)};
      location.replace(posts[location.hash.slice(1)] || "/weblog/");
    </script>
    <noscript><meta http-equiv="refresh" content="0; url=/weblog/" /></noscript>
  </head>
  <body>
    <p>The weblog has moved to <a href="/weblog/">/weblog/</a>.</p>
  </body>
</html>
`;
}
