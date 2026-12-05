const fs = require('fs');
const path = require('path');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.vercel',
  'data',
  'api',
  'assets',
  'css',
  'js',
  'lib',
  'scripts'
]);

const EXCLUDED_FILES = new Set([
  'admin.html',
  'header.html',
  'footer.html',
  '404.html'
]);

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDate(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function getRouteMeta(routePath) {
  if (routePath === '/') {
    return { priority: '1.0', changefreq: 'weekly' };
  }
  if (routePath === '/blog') {
    return { priority: '0.9', changefreq: 'daily' };
  }
  if (
    routePath === '/website-development' ||
    routePath === '/search-engine-optimisation' ||
    routePath === '/social-media-optimisation' ||
    routePath === '/performance-marketing' ||
    routePath === '/whatsapp-marketing' ||
    routePath === '/email-marketing'
  ) {
    return { priority: '0.9', changefreq: 'monthly' };
  }
  if (
    routePath === '/about' ||
    routePath === '/pricing' ||
    routePath === '/contact' ||
    routePath.startsWith('/industries/')
  ) {
    return { priority: '0.8', changefreq: 'monthly' };
  }
  return { priority: '0.7', changefreq: 'monthly' };
}

function filePathToRoute(rootDir, fullPath) {
  const rel = path.relative(rootDir, fullPath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) {
    return '/' + rel.slice(0, -'/index.html'.length);
  }
  return '/' + rel.slice(0, -'.html'.length);
}

function collectHtmlPages(rootDir) {
  const entries = [];

  function walk(currentDir) {
    let items = [];
    try {
      items = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const item of items) {
      if (item.name.startsWith('.')) continue;

      const fullPath = path.join(currentDir, item.name);
      if (item.isDirectory()) {
        if (!SKIP_DIRS.has(item.name)) {
          walk(fullPath);
        }
        continue;
      }

      if (!item.isFile() || !item.name.endsWith('.html')) continue;
      if (EXCLUDED_FILES.has(item.name)) continue;

      const routePath = filePathToRoute(rootDir, fullPath);
      const { priority, changefreq } = getRouteMeta(routePath);

      let lastmod = null;
      try {
        const mtime = fs.statSync(fullPath).mtime;
        // Serverless zip packaging resets mtime to 2018-10-20; omit stale epoch dates
        if (mtime && mtime.getUTCFullYear() >= 2025) {
          lastmod = formatDate(mtime);
        }
      } catch {
        lastmod = null;
      }

      entries.push({
        routePath,
        lastmod,
        changefreq,
        priority
      });
    }
  }

  walk(rootDir);

  // Deterministic ordering: highest priority first, then alphabetical
  entries.sort((a, b) => {
    const diff = parseFloat(b.priority) - parseFloat(a.priority);
    if (diff !== 0) return diff;
    return a.routePath.localeCompare(b.routePath);
  });

  return entries;
}

function buildSitemapXml({ rootDir, posts = [], baseUrl = 'https://bigwin-digital.vercel.app' }) {
  const cleanBase = String(baseUrl).replace(/\/+$/, '');
  const seen = new Set();
  const urls = [];

  // 1. Static HTML pages discovered automatically from the project tree
  const staticPages = collectHtmlPages(rootDir);
  for (const page of staticPages) {
    if (seen.has(page.routePath)) continue;
    seen.add(page.routePath);
    urls.push({
      loc: `${cleanBase}${page.routePath}`,
      lastmod: page.lastmod,
      changefreq: page.changefreq,
      priority: page.priority
    });
  }

  // 2. Dynamic published blog posts
  const publishedPosts = (Array.isArray(posts) ? posts : []).filter(
    (p) => p && p.status !== 'draft' && typeof p.slug === 'string' && p.slug.trim() !== ''
  );

  for (const post of publishedPosts) {
    const cleanSlug = encodeURIComponent(post.slug.trim());
    const routePath = `/blogs/${cleanSlug}`;
    if (seen.has(routePath)) continue;
    seen.add(routePath);

    urls.push({
      loc: `${cleanBase}${routePath}`,
      lastmod: formatDate(post.updatedAt || post.createdAt),
      changefreq: 'weekly',
      priority: '0.7'
    });
  }

  const urlNodes = urls
    .map((u) => {
      const lastmodLine = u.lastmod ? `\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : '';
      return `  <url>
    <loc>${escapeXml(u.loc)}</loc>${lastmodLine}
    <changefreq>${escapeXml(u.changefreq)}</changefreq>
    <priority>${escapeXml(u.priority)}</priority>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;
}

module.exports = {
  buildSitemapXml,
  collectHtmlPages
};
