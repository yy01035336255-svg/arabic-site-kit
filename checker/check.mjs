#!/usr/bin/env node
// فاحص التسليم: بيتأكد إن الموقع المولّد سليم قبل ما تنشره.
//
// الاستخدام:
//   node checker/check.mjs dist/cafe-nakhla
//   node checker/check.mjs --all            (بيفحص كل مجلد جوه dist/)
//   node checker/check.mjs dist/cafe-nakhla --json
//
// بيرجع كود خروج 1 لو فيه أي مشكلة، و0 لو كل حاجة تمام.

import fs from 'node:fs';
import path from 'node:path';

const OK = '✅';
const BAD = '❌';
const WARN = '⚠️ ';

function parseArgs(argv) {
  const args = { target: '', all: false, json: false, quiet: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--all') args.all = true;
    else if (arg === '--json') args.json = true;
    else if (arg === '--quiet') args.quiet = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (!arg.startsWith('--')) args.target = arg;
  }
  return args;
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function attrAll(html, name) {
  // مسافة قبل الاسم عشان data-href ما يتحسبش href
  const re = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'gi');
  const values = [];
  let match;
  while ((match = re.exec(html)) !== null) values.push(match[2] !== undefined ? match[2] : match[3]);
  return values;
}

function ids(html) {
  const set = new Set();
  const re = /\sid\s*=\s*("([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = re.exec(html)) !== null) set.add(match[2] !== undefined ? match[2] : match[3]);
  return set;
}

function isExternal(url) {
  return /^(https?:)?\/\//i.test(url) || /^(mailto:|tel:|sms:|data:|javascript:|whatsapp:)/i.test(url);
}

function checkSite(siteDir) {
  const results = [];
  const add = (level, title, detail) => results.push({ level, title, detail: detail || '' });

  const indexPath = path.join(siteDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    add('fail', 'ملف index.html', 'مش موجود — الموقع مش جاهز للنشر');
    return { siteDir, results };
  }

  const html = fs.readFileSync(indexPath, 'utf8');
  const bytes = Buffer.byteLength(html);
  // بنشيل محتوى السكربت قبل قراءة الروابط، عشان مسارات زي href جوه الجافاسكريبت ما تتحسبش روابط HTML.
  const htmlNoScript = html.replace(/<script[\s\S]*?<\/script>/gi, '');

  if (bytes < 1200) add('warn', 'حجم الصفحة', `${bytes} بايت فقط — يمكن الصفحة فاضية`);
  else add('pass', 'حجم الصفحة', `${(bytes / 1024).toFixed(1)} كيلوبايت`);

  // 1) اللغة والاتجاه
  const htmlTag = (html.match(/<html[^>]*>/i) || [''])[0];
  if (/lang\s*=\s*("ar"|'ar')/i.test(htmlTag)) add('pass', 'لغة الصفحة', 'lang="ar"');
  else add('fail', 'لغة الصفحة', 'مفيش lang="ar" على وسم <html>');

  if (/dir\s*=\s*("rtl"|'rtl')/i.test(htmlTag)) add('pass', 'اتجاه الصفحة', 'dir="rtl"');
  else add('fail', 'اتجاه الصفحة', 'مفيش dir="rtl" على وسم <html>');

  // 2) أساسيات الهيد
  if (/<meta[^>]+name\s*=\s*("viewport"|'viewport')/i.test(html)) add('pass', 'viewport', 'الموبايل مضبوط');
  else add('fail', 'viewport', 'مفيش meta viewport — الصفحة هتبان مكبرة على الموبايل');

  if (/<meta[^>]+charset\s*=\s*("utf-8"|'utf-8'|utf-8)/i.test(html)) add('pass', 'ترميز', 'charset=utf-8');
  else add('fail', 'ترميز', 'مفيش charset=utf-8 — العربي ممكن يطلع مشفّر');

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  if (title.trim().length >= 3) add('pass', 'عنوان الصفحة', title.trim());
  else add('fail', 'عنوان الصفحة', 'عنوان فاضي أو قصير جدًا');

  const desc = (html.match(/<meta[^>]+name\s*=\s*("description"|'description')[^>]*content\s*=\s*("([^"]*)"|'([^']*)')/i) || []);
  if (desc.length && (desc[3] || desc[4] || '').trim().length > 10) add('pass', 'وصف الصفحة', 'موجود');
  else add('warn', 'وصف الصفحة', 'مفيش meta description — بيأثر على شكل اللينك لما يتشير');

  // 3) بواقي القالب
  const leftovers = html.match(/\{\{[^}]*\}\}/g);
  if (leftovers) add('fail', 'بواقي قالب', `فيه متغيرات ما اتملّتش: ${[...new Set(leftovers)].slice(0, 5).join(' , ')}`);
  else add('pass', 'بواقي قالب', 'مفيش {{ }} سايبة');

  // 4) الروابط والأصول المحلية
  const refs = [...attrAll(htmlNoScript, 'href'), ...attrAll(htmlNoScript, 'src')];
  const missing = [];
  const anchors = [];
  for (const ref of refs) {
    const url = ref.trim();
    if (!url) continue;
    if (url.startsWith('#')) {
      if (url.length > 1) anchors.push(url.slice(1));
      continue;
    }
    if (isExternal(url)) continue;
    const clean = url.split('#')[0].split('?')[0];
    if (!clean) continue;
    const target = path.resolve(siteDir, clean.replace(/^\//, ''));
    if (!fs.existsSync(target)) missing.push(url);
  }
  if (missing.length) add('fail', 'روابط وأصول', `مش موجودة: ${[...new Set(missing)].join(' , ')}`);
  else add('pass', 'روابط وأصول', `${refs.filter((r) => r && !isExternal(r) && !r.startsWith('#')).length} مرجع محلي كلهم موجودين`);

  // 5) روابط داخلية (#) بتشاور على عناصر موجودة
  const pageIds = ids(html);
  const brokenAnchors = anchors.filter((anchor) => !pageIds.has(anchor));
  if (brokenAnchors.length) add('fail', 'روابط داخلية', `مفيش عنصر بالمعرّف: ${[...new Set(brokenAnchors)].join(' , ')}`);
  else add('pass', 'روابط داخلية', anchors.length ? `${anchors.length} رابط داخلي سليم` : 'مفيش روابط داخلية');

  // 6) روابط التواصل
  const contacts = refs.filter((ref) => /^(tel:|mailto:|https:\/\/wa\.me)/i.test(ref.trim()));
  const problems = [];
  for (const ref of contacts) {
    const url = ref.trim();
    if (/^tel:/i.test(url)) {
      const value = url.slice(4);
      if (!/^\+?\d{7,15}$/.test(value)) problems.push(`رقم تليفون غير سليم: ${url}`);
    } else if (/^mailto:/i.test(url)) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+/.test(url.slice(7).split('?')[0])) problems.push(`إيميل غير سليم: ${url}`);
    } else if (/wa\.me/i.test(url)) {
      const number = url.replace(/^https:\/\/wa\.me\//i, '').split('?')[0];
      if (!/^\d{8,15}$/.test(number)) problems.push(`رقم واتساب لازم يكون أرقام فقط: ${url}`);
    }
  }
  if (!contacts.length) add('warn', 'روابط تواصل', 'مفيش tel: ولا mailto: ولا واتساب — العميل مش هيعرف يتواصل');
  else if (problems.length) add('fail', 'روابط تواصل', problems.join(' | '));
  else add('pass', 'روابط تواصل', `${contacts.length} رابط تواصل سليم (تليفون/إيميل/واتساب)`);

  // 7) الصور فيها alt
  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const noAlt = imgTags.filter((tag) => !/\balt\s*=\s*("[^"]*"|'[^']*')/i.test(tag));
  if (noAlt.length) add('warn', 'نص بديل للصور', `${noAlt.length} صورة من غير alt`);
  else add('pass', 'نص بديل للصور', imgTags.length ? `${imgTags.length} صورة كلها فيها alt` : 'مفيش صور خارجية');

  // 8) معرّفات مكررة
  const allIds = [];
  const idRe = /\sid\s*=\s*("([^"]*)"|'([^']*)')/gi;
  let idMatch;
  while ((idMatch = idRe.exec(html)) !== null) allIds.push(idMatch[2] !== undefined ? idMatch[2] : idMatch[3]);
  const dupes = allIds.filter((id, index) => allIds.indexOf(id) !== index);
  if (dupes.length) add('warn', 'معرّفات مكررة', [...new Set(dupes)].join(' , '));
  else add('pass', 'معرّفات العناصر', `${allIds.length} معرّف بدون تكرار`);

  // 9) أزرار جوه فورم من غير type
  const buttons = html.match(/<button\b[^>]*>/gi) || [];
  const noType = buttons.filter((tag) => !/\btype\s*=\s*("[^"]*"|'[^']*')/i.test(tag));
  if (noType.length) add('warn', 'أزرار الفورم', `${noType.length} زرار من غير type — ممكن يعمل submit غلط`);
  else add('pass', 'أزرار الفورم', `${buttons.length} زرار كلهم محددين النوع`);

  // 10) ملفات زيادة
  const files = walk(siteDir);
  const hasData = files.some((file) => file.endsWith('site-data.json'));
  add(hasData ? 'pass' : 'warn', 'ملف البيانات', hasData ? 'site-data.json موجود مع الموقع' : 'مفيش نسخة من بيانات العميل جوه الموقع');

  const stray = files.filter((file) => /\.(psd|ai|zip|log)$/i.test(file));
  if (stray.length) add('warn', 'ملفات غريبة', stray.map((f) => path.basename(f)).join(' , '));

  return { siteDir, results, bytes };
}

function tally(report) {
  const counts = { pass: 0, warn: 0, fail: 0 };
  for (const item of report.results) counts[item.level] += 1;
  return counts;
}

function printReport(report, quiet) {
  const counts = { pass: 0, warn: 0, fail: 0 };
  const lines = [];
  lines.push(`\n📦 ${path.basename(report.siteDir)}  (${report.siteDir})`);
  for (const item of report.results) {
    counts[item.level] += 1;
    const mark = item.level === 'pass' ? OK : item.level === 'warn' ? WARN : BAD;
    if (quiet && item.level === 'pass') continue;
    lines.push(`  ${mark} ${item.title}${item.detail ? ` — ${item.detail}` : ''}`);
  }
  lines.push(`  ——— ${counts.pass} ناجح · ${counts.warn} تحذير · ${counts.fail} فاشل`);
  const verdict = counts.fail === 0 ? `${OK} جاهز للتسليم` : `${BAD} مش جاهز — صلّح ${counts.fail} مشكلة الأول`;
  lines.push(`  ${verdict}`);
  console.log(lines.join('\n'));
  return counts;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.target && !args.all)) {
    console.log(`الاستخدام:
  node checker/check.mjs <مجلد الموقع>
  node checker/check.mjs --all            فحص كل المواقع في dist/
  node checker/check.mjs <مجلد> --json`);
    process.exit(args.help ? 0 : 1);
  }

  let targets = [];
  if (args.all) {
    const dist = path.resolve(process.cwd(), 'dist');
    if (!fs.existsSync(dist)) {
      console.error(`${BAD} مفيش مجلد dist — شغّل المولّد الأول: node generator/generate.mjs --all`);
      process.exit(1);
    }
    targets = fs.readdirSync(dist, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(dist, entry.name));
  } else {
    targets = [path.resolve(process.cwd(), args.target)];
  }

  if (!targets.length) {
    console.error(`${BAD} مفيش مواقع للفحص`);
    process.exit(1);
  }

  const reports = [];
  let failed = 0;
  for (const target of targets) {
    if (!fs.existsSync(target)) {
      console.error(`${BAD} المسار مش موجود: ${target}`);
      failed += 1;
      continue;
    }
    const report = checkSite(target);
    const counts = args.json ? tally(report) : printReport(report, args.quiet);
    if (counts.fail) failed += 1;
    reports.push({ site: path.basename(target), ...counts, results: report.results });
  }

  if (args.json) {
    console.log(JSON.stringify({ sites: reports, failed }, null, 2));
  } else if (targets.length > 1) {
    console.log(`\n${failed ? BAD : OK} ${targets.length - failed} من ${targets.length} مواقع جاهزة للتسليم.`);
  } else if (failed) {
    console.error(`${BAD} مش جاهز للتسليم`);
  }

  process.exit(failed ? 1 : 0);
}

main();
