// Vercel Serverless Function — /sitemap.xml
// Dynamically generates sitemap.xml from all public HTML pages + published blog posts in JSONBin.
// Rewritten from /sitemap.xml via vercel.json.

const fs = require('fs');
const path = require('path');
const { buildSitemapXml } = require('../lib/sitemap-builder');

const BIN_ID  = process.env.JSONBIN_BIN_ID;
const API_KEY = process.env.JSONBIN_API_KEY;
const BIN_URL = BIN_ID ? `https://api.jsonbin.io/v3/b/${BIN_ID}` : '';

function resolveRootDir() {
  const candidates = [
    process.cwd(),
    path.resolve(__dirname, '..')
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return process.cwd();
}

async function readPublishedPosts() {
  if (!BIN_URL || !API_KEY) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const r = await fetch(`${BIN_URL}/latest`, {
      headers: { 'X-Master-Key': API_KEY },
      cache: 'no-store',
      signal: controller.signal
    });
    if (!r.ok) return [];
    const json = await r.json();
    const record = json.record;
    if (Array.isArray(record)) return record;
    if (record && Array.isArray(record.posts)) return record.posts;
    return [];
  } catch (err) {
    console.warn('Sitemap JSONBin fetch failed:', err.message);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).send('Method not allowed');
  }

  const host = (req.headers['x-forwarded-host'] || req.headers.host || 'bigwin-digital.vercel.app')
    .split(',')[0]
    .trim();
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  // Always publish the verified production hostname in the sitemap, including preview requests.
  const baseUrl = 'https://bigwindigital.com';

  const posts = await readPublishedPosts();
  const xml = buildSitemapXml({
    rootDir: resolveRootDir(),
    posts,
    baseUrl
  });

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=0, must-revalidate');
  if (req.method === 'HEAD') {
    return res.status(200).end();
  }
  return res.status(200).send(xml);
};
