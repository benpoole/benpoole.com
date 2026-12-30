// Site-wide settings for the weblog build (scripts/build.js).
export default {
  title: 'Ben Poole',
  weblogTitle: 'wunderkammer',
  description: 'The website for Ben Poole, a UK-based IT wrangler, and director of the application and migration consultancy, LDC Via Ltd.',
  url: 'https://benpoole.com', // no trailing slash; used for absolute links in feed
  author: 'Ben Poole', // Me
  timeZone: 'Europe/London', // for displaying post dates
  statsUrl: 'https://stats.benpoole.com', // stats endpoint; '' to disable

  postsDir: 'weblog', // source folder: one *.md or *.html file per post
  outDir: '_site', // build output: the complete site, ready to rsync

  indexFullPosts: 5, // newest N posts shown in full on weblog; older are in /archive.html
  feedSize: 25, // number of entries in news feed

  // Files and folders from the project root copied verbatim into build
  static: ['index.html', 'style.css', 'favicon.png', 'robots.txt', 'img', 'assets'],
};
