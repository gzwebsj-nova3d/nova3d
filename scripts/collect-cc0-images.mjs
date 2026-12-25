#!/usr/bin/env node
import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function arg(name, fallback) {
  const flag = process.argv.find((item) => item.startsWith(`--${name}=`));
  return flag ? flag.slice(name.length + 3) : fallback;
}
const PER_KEYWORD = Math.max(1, Math.min(40, Number(arg('per', 12))));
const THUMB_WIDTH = Math.max(128, Math.min(1024, Number(arg('width', 512))));
const OUT_DIR = path.resolve(ROOT, arg('out', 'training/data/cc0-images'));
const USER_AGENT = process.env.COMMONS_UA ||
  'Nova3DSceneResearch/1.0 (https://example.org/nova3d; educational CC0 image collection) node-fetch';
const API = 'https://commons.wikimedia.org/w/api.php';
const DELAY_MS = Number(arg('delay', 350));
const KEYWORDS = [
  'modern living room interior',
  'minimalist bedroom interior',
  'modern kitchen interior',
  'futuristic robot',
  'sports car studio',
  'space rocket launch',
  'castle building exterior',
  'modern office lobby',
  'japanese garden landscape',
  'wooden cabin forest',
  'street city architecture',
  'modern art sculpture'
];
const ACCEPT_LICENSE = /^(CC0|CC BY|CC BY-SA|Public domain)/i;
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function apiGet(params, retries = 3) {
  const url = new URL(API);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (response.ok) return response.json();
    lastError = new Error(`Commons API HTTP ${response.status}`);
    if ((response.status === 429 || response.status >= 500) && attempt < retries) {
      const wait = 800 * 2 ** attempt;
      await sleep(wait);
      continue;
    }
    break;
  }
  throw lastError;
}
function stripHtml(value) {
  return String(value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}
function licenseOf(extmetadata) {
  const name = stripHtml(extmetadata?.LicenseShortName?.value || extmetadata?.License?.value);
  if (!ACCEPT_LICENSE.test(name)) return null;
  return {
    name,
    url: stripHtml(extmetadata?.LicenseUrl?.value) || null,
    author: stripHtml(extmetadata?.Artist?.value) || 'unknown',
    attributionRequired: /CC BY/i.test(name) && !/CC0/i.test(name)
  };
}
async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}
async function collect() {
  await mkdir(OUT_DIR, { recursive: true });
  const manifestPath = path.join(OUT_DIR, 'manifest.json');
  let manifest = { generatedAt: new Date().toISOString(), source: 'Wikimedia Commons', thumbWidth: THUMB_WIDTH, images: [] };
  if (await exists(manifestPath)) {
    try {
      const previous = JSON.parse(await readUtf8(manifestPath));
      if (Array.isArray(previous.images)) manifest = previous;
    } catch {
    }
  }
  const seenTitles = new Set(manifest.images.map((item) => item.title));
  let added = 0;
  let skippedLicense = 0;
  let failed = 0;
  for (const keyword of KEYWORDS) {
    let data;
    try {
      data = await apiGet({
        action: 'query',
        generator: 'search',
        gsrsearch: `filetype:bitmap ${keyword}`,
        gsrnamespace: 6,
        gsrlimit: PER_KEYWORD * 2,
        prop: 'imageinfo',
        iiprop: 'url|extmetadata|size',
        iiurlwidth: THUMB_WIDTH,
        format: 'json'
      });
    } catch (error) {
      console.warn(`[采集] 关键词「${keyword}」查询失败：${error.message}`);
      failed += 1;
      continue;
    }
    const pages = Object.values(data?.query?.pages ?? {});
    let taken = 0;
    for (const page of pages) {
      if (taken >= PER_KEYWORD) break;
      const info = page?.imageinfo?.[0];
      if (!info?.thumburl) continue;
      if (seenTitles.has(page.title)) continue;
      const license = licenseOf(info.extmetadata);
      if (!license) {
        skippedLicense += 1;
        continue;
      }
      const id = `${String(manifest.images.length + 1).padStart(4, '0')}`;
      const ext = path.extname(new URL(info.thumburl).pathname) || '.jpg';
      const filename = `${id}${ext.toLowerCase()}`;
      const target = path.join(OUT_DIR, filename);
      try {
        const imageResponse = await fetch(info.thumburl, { headers: { 'User-Agent': USER_AGENT } });
        if (!imageResponse.ok) throw new Error(`HTTP ${imageResponse.status}`);
        const bytes = Buffer.from(await imageResponse.arrayBuffer());
        if (bytes.length < 1024) throw new Error('图片过小');
        await writeFile(target, bytes);
        manifest.images.push({
          id,
          filename,
          title: page.title,
          keyword,
          width: info.thumbwidth ?? THUMB_WIDTH,
          height: info.thumbheight ?? null,
          bytes: bytes.length,
          license: license.name,
          licenseUrl: license.url,
          author: license.author,
          attributionRequired: license.attributionRequired,
          descriptionUrl: info.descriptionurl ?? null,
          thumbUrl: info.thumburl
        });
        seenTitles.add(page.title);
        added += 1;
        taken += 1;
      } catch (error) {
        failed += 1;
        console.warn(`[采集] 下载失败 ${page.title}：${error.message}`);
      }
      await sleep(DELAY_MS);
    }
    console.log(`[采集] 「${keyword}」本次新增 ${taken} 张`);
    await sleep(DELAY_MS);
  }
  manifest.generatedAt = new Date().toISOString();
  manifest.count = manifest.images.length;
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({
    total: manifest.count,
    added,
    skippedLicense,
    failed,
    attributionRequired: manifest.images.filter((item) => item.attributionRequired).length,
    outDir: OUT_DIR
  }, null, 2));
}
async function readUtf8(file) {
  const { readFile } = await import('node:fs/promises');
  return readFile(file, 'utf8');
}
collect().catch((error) => {
  console.error('[采集] 失败：', error);
  process.exitCode = 1;
});
