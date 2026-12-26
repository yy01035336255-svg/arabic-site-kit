#!/usr/bin/env node
// بيزامن الأرقام اللي على صفحة العدّة (index.html) مع الواقع في الريبو.
// كل رقم في الصفحة بيتحسب من حاجة حقيقية:
//   templates = عدد مجلدات القوالب اللي فيها index.html
//   demos     = عدد المواقع المولّدة والمنشورة في demo/
//   external  = عدد أي مراجع خارجية (خطوط/سكربتات/ستايلات من CDN) في القوالب
//   steps     = عدد خطوات البداية المكتوبة في الصفحة نفسها
//
// الاستخدام:
//   node build/sync-index.mjs            يكتب الأرقام في index.html
//   node build/sync-index.mjs --check    بيتأكد بس، وبيرجع 1 لو فيه رقم غلط (للاستخدام في CI)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX = path.join(ROOT, 'index.html');

function dirs(parent) {
  if (!fs.existsSync(parent)) return [];
  return fs
    .readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function countTemplates() {
  return dirs(path.join(ROOT, 'templates')).filter((name) =>
    fs.existsSync(path.join(ROOT, 'templates', name, 'index.html')),
  ).length;
}

function countDemos() {
  return dirs(path.join(ROOT, 'demo')).filter((name) => fs.existsSync(path.join(ROOT, 'demo', name, 'index.html')))
    .length;
}

function countExternal() {
  let total = 0;
  for (const name of dirs(path.join(ROOT, 'templates'))) {
    const file = path.join(ROOT, 'templates', name, 'index.html');
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    // بنعدّ بس الأصول اللي بتتحمّل من الخارج (سكربت/ستايل/صورة/خط)، مش الروابط العادية زي واتساب وإنستجرام.
    const patterns = [
      /<script[^>]+src\s*=\s*["']https?:/gi,
      /<link[^>]+href\s*=\s*["']https?:/gi,
      /<img[^>]+src\s*=\s*["']https?:/gi,
      /url\(\s*["']?https?:/gi,
    ];
    for (const pattern of patterns) total += (html.match(pattern) || []).length;
  }
  return total;
}

function countSteps(html) {
  return (html.match(/class="step"/g) || []).length;
}

function main() {
  const check = process.argv.includes('--check');
  const html = fs.readFileSync(INDEX, 'utf8');

  const values = {
    templates: countTemplates(),
    demos: countDemos(),
    external: countExternal(),
    steps: countSteps(html),
  };

  let changed = 0;
  let mismatched = 0;
  const next = html.replace(
    /(<[a-zA-Z][^>]*\sdata-kit-count="([a-z]+)"[^>]*>)([\s\S]*?)(<\/[a-zA-Z]+>)/g,
    (match, open, key, current, close) => {
      if (!(key in values)) {
        console.warn(`⚠️  مفتاح غير معروف في الصفحة: ${key}`);
        return match;
      }
      const value = String(values[key]);
      if (current.trim() === value) return match;
      mismatched += 1;
      changed += 1;
      return `${open}${value}${close}`;
    },
  );

  console.log('الأرقام المحسوبة من الريبو:');
  console.log(`  القوالب (templates/):      ${values.templates}`);
  console.log(`  الأمثلة المنشورة (demo/):  ${values.demos}`);
  console.log(`  مراجع خارجية (CDN):        ${values.external}`);
  console.log(`  خطوات البداية:             ${values.steps}`);

  const manifestFile = path.join(ROOT, 'demo', 'sites.json');
  if (fs.existsSync(manifestFile)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
      if (manifest.length !== values.demos) {
        console.warn(`⚠️  demo/sites.json فيه ${manifest.length} بينما المجلدات ${values.demos} — شغّل النشر لتحديث الفهرس.`);
      }
    } catch (error) {
      console.warn('⚠️  demo/sites.json مش JSON سليم.');
    }
  }

  if (check) {
    if (mismatched) {
      console.error(`❌ صفحة العدّة فيها ${mismatched} رقم مش مطابق للواقع — شغّل: node build/sync-index.mjs`);
      process.exit(1);
    }
    console.log('✅ كل الأرقام في صفحة العدّة مطابقة للريبو.');
    process.exit(0);
  }

  if (changed) {
    fs.writeFileSync(INDEX, next, 'utf8');
    console.log(`✅ اتحدّث ${changed} رقم في index.html`);
  } else {
    console.log('✅ الأرقام مطابقة بالفعل — مفيش تغيير.');
  }
}

main();
