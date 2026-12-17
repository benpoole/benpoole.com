// Site-wide settings for the weblog build (scripts/build.js).
export default {
  title: 'Ben Poole',
  weblogTitle: 'wunderkammer',
  description: 'The website for Ben Poole, a UK-based IT wrangler, and director of the application and migration consultancy, LDC Via Ltd.',
  url: 'https://benpoole.com', // no trailing slash; used for absolute links in the feed
  author: 'Ben Poole',
  timeZone: 'Europe/London', // used when displaying post dates

  postsDir: 'weblog', // source folder: one *.md or *.html file per post
  outDir: '_site', // build output: the complete site, ready to rsync

  indexFullPosts: 6, // newest N posts shown in full on /weblog/; older ones are on /archive.html
  feedSize: 20, // number of entries in /weblog/feed.xml

  // Files and folders from the project root copied verbatim into the build.
  static: ['index.html', 'style.css', 'favicon.png', 'robots.txt', 'img', 'assets'],
};
