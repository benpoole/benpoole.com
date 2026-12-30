#!/usr/bin/env node
// Builds the weblog from flat files in weblog/ into _site/.
//
//   weblog/my-post.md   -> _site/weblog/my-post/index.html   (served as /weblog/my-post/)
//   weblog/other.html   -> _site/weblog/other/index.html
//
// Each post starts with YAML front matter: title, timestamp, tags (comma-delimited), category.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import site from '../site.config.js';
import { slugify } from './util.js';
import * as tpl from './templates.js';

const root = path.resolve(import.meta.dirname, '..');
const srcDir = path.join(root, site.postsDir);
const outDir = path.join(root, site.outDir);

const POST_EXTENSIONS = new Set(['.md', '.html']);
// Slugs that would clash with generated pages under /weblog/.
const RESERVED_SLUGS = new Set(['tags', 'categories', 'feed', 'index']);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const markdown = new MarkdownIt({ html: true, typographer: true, linkify: true });

function isPostFile(name) {
  return !name.startsWith('.') && POST_EXTENSIONS.has(path.extname(name).toLowerCase());
}

function parseTimestamp(value) {
  if (value === undefined || value === null || value === '') throw new Error('missing "timestamp"');
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error(`invalid "timestamp": ${value}`);
  return date;
}

function parseTags(value) {
  if (value === undefined || value === null) return [];
  const names = Array.isArray(value) ? value.map(String) : String(value).split(',');
  const tags = new Map();
  for (const raw of names) {
    const name = raw.trim();
    const slug = slugify(name);
    if (slug && !tags.has(slug)) tags.set(slug, { name, slug });
  }
  return [...tags.values()];
}

function parseCategory(value) {
  const name = value === undefined || value === null || String(value).trim() === '' ? 'Uncategorised' : String(value).trim();
  const slug = slugify(name);
  if (!slug) throw new Error(`category "${name}" has no usable characters`);
  return { name, slug };
}

function loadPosts() {
  const posts = [];
  const errors = [];
  const bySlug = new Map();

  for (const file of fs.readdirSync(srcDir).sort()) {
    if (!isPostFile(file)) continue;
    const ext = path.extname(file).toLowerCase();
    const slug = path.basename(file, path.extname(file));
    try {
      if (!SLUG_PATTERN.test(slug)) {
        throw new Error('file name must be lower-case letters, digits and single hyphens (e.g. my-post.md)');
      }
      if (RESERVED_SLUGS.has(slug)) throw new Error(`"${slug}" is reserved for a generated page`);
      if (bySlug.has(slug)) throw new Error(`same slug as ${bySlug.get(slug)}; post names must be unique`);
      bySlug.set(slug, file);

      const { data, content } = matter(fs.readFileSync(path.join(srcDir, file), 'utf8'));
      if (typeof data.title !== 'string' || !data.title.trim()) throw new Error('missing "title"');

      posts.push({
        slug,
        file,
        url: `/weblog/${slug}/`,
        title: data.title.trim(),
        description: data.description,
        legacyId: data.legacy_id ? String(data.legacy_id) : undefined, // anchor in the old single-page weblog.html
        date: parseTimestamp(data.timestamp),
        tags: parseTags(data.tags),
        category: parseCategory(data.category),
        html: ext === '.md' ? markdown.render(content) : content.trim(),
      });
    } catch (err) {
      errors.push(`  ${site.postsDir}/${file}: ${err.message}`);
    }
  }

  if (errors.length) throw new Error(`Invalid posts:\n${errors.join('\n')}`);
  return posts.sort((a, b) => b.date - a.date || a.slug.localeCompare(b.slug));
}

/** Groups posts by a key (tags or category); each group keeps posts newest-first. */
function groupBy(posts, keysOf) {
  const groups = new Map();
  for (const post of posts) {
    for (const { name, slug } of keysOf(post)) {
      if (!groups.has(slug)) groups.set(slug, { name, slug, posts: [] });
      groups.get(slug).posts.push(post);
    }
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'en-GB', { sensitivity: 'base' }));
}

/** Posts grouped by year in the site's time zone, newest year first (posts stay newest-first). */
function groupByYear(posts) {
  const yearOf = new Intl.DateTimeFormat('en-GB', { timeZone: site.timeZone, year: 'numeric' });
  const years = new Map();
  for (const post of posts) {
    const year = yearOf.format(post.date);
    if (!years.has(year)) years.set(year, { year, posts: [] });
    years.get(year).posts.push(post);
  }
  return [...years.values()];
}

/** The editable intro for the archive page: archive.html in the project root, minus its leading comment. */
function loadArchiveIntro() {
  const file = path.join(root, 'archive.html');
  if (!fs.existsSync(file)) return '<h1>Archive</h1>';
  return fs.readFileSync(file, 'utf8').replace(/^\s*<!--[\s\S]*?-->\s*/, '').trim();
}

function write(relPath, contents) {
  const file = path.join(outDir, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
}

function build() {
  const started = performance.now();
  const posts = loadPosts();
  const tags = groupBy(posts, (p) => p.tags);
  const categories = groupBy(posts, (p) => [p.category]);

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // Existing static site files.
  for (const entry of site.static) {
    const from = path.join(root, entry);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(outDir, entry), { recursive: true });
    else console.warn(`warning: static entry "${entry}" not found, skipped`);
  }

  // The hand-written home page doesn't use the layout template, so add the stats beacon here.
  const home = path.join(outDir, 'index.html');
  if (fs.existsSync(home)) {
    fs.writeFileSync(home, fs.readFileSync(home, 'utf8').replace('</head>', `${tpl.statsBeacon(site)}\n  </head>`));
  }

  // Anything in weblog/ that isn't a post (e.g. images) is copied through as-is.
  for (const entry of fs.readdirSync(srcDir)) {
    if (entry.startsWith('.') || isPostFile(entry)) continue;
    fs.cpSync(path.join(srcDir, entry), path.join(outDir, 'weblog', entry), { recursive: true });
  }

  posts.forEach((post, i) => {
    write(`weblog/${post.slug}/index.html`, tpl.postPage(site, post, { newer: posts[i - 1], older: posts[i + 1] }));
  });

  write('weblog/index.html', tpl.indexPage(site, posts));
  write('weblog/tags/index.html', tpl.groupIndexPage(site, { heading: 'Tags', base: 'tags', groups: tags }));
  write('weblog/categories/index.html', tpl.groupIndexPage(site, { heading: 'Categories', base: 'categories', groups: categories }));
  for (const group of tags) write(`weblog/tags/${group.slug}/index.html`, tpl.groupPage(site, { heading: 'Tagged', group }));
  for (const group of categories) write(`weblog/categories/${group.slug}/index.html`, tpl.groupPage(site, { heading: 'Category', group }));
  write('archive.html', tpl.archivePage(site, { intro: loadArchiveIntro(), years: groupByYear(posts) }));
  write('weblog/feed.xml', tpl.atomFeed(site, posts.slice(0, site.feedSize)));
  // The old single-page weblog: send weblog.html#<legacy_id> links to the post's new home.
  write('weblog.html', tpl.legacyRedirectPage(posts.filter((p) => p.legacyId)));

  const ms = Math.round(performance.now() - started);
  console.log(`Built ${posts.length} posts, ${tags.length} tags, ${categories.length} categories into ${site.outDir}/ in ${ms}ms`);
}

try {
  build();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
