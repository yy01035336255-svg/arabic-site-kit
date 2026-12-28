#!/usr/bin/env node
// سكربت النشر: بينقل موقع مولّد لمجلد demo/<slug> جوه الريبو، بيفحصه، وبيدفعه على GitHub Pages.
//
// الاستخدام:
//   node publish/publish.mjs --site dist/cafe-nakhla
//   node publish/publish.mjs --site dist/cafe-nakhla --slug cafe-nakhla
//   GITHUB_TOKEN=... node publish/publish.mjs --site dist/cafe-nakhla
//   node publish/publish.mjs --site dist/cafe-nakhla --dry-run      (من غير git خالص)
//
// بيطلع اللينك النهائي على الشكل:
//   https://<owner>.github.io/<repo>/demo/<slug>/

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const args = {
    site: '',
    slug: '',
    repoDir: process.cwd(),
    branch: 'main',
    message: '',
    dryRun: false,
    noPush: false,
    skipCheck: false,
    owner: '',
    repo: '',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--site') args.site = argv[++i];
    else if (arg === '--slug') args.slug = argv[++i];
    else if (arg === '--repo-dir') args.repoDir = argv[++i];
    else if (arg === '--branch') args.branch = argv[++i];
    else if (arg === '--message') args.message = argv[++i];
    else if (arg === '--owner') args.owner = argv[++i];
    else if (arg === '--repo') args.repo = argv[++i];
    else if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--no-push') args.noPush = true;
    else if (arg === '--skip-check') args.skipCheck = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
  }
  return args;
}

function git(repoDir, args, options = {}) {
  return execFileSync('git', args, {
    cwd: repoDir,
    encoding: 'utf8',
    stdio: options.quiet ? ['ignore', 'pipe', 'pipe'] : ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'site';
}

function copyDir(from, to) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(source, target);
    else fs.copyFileSync(source, target);
  }
}

function remoteInfo(repoDir) {
  try {
    const url = git(repoDir, ['remote', 'get-url', 'origin'], { quiet: true });
    const match = url.match(/github\.com[:/]([^/]+)\/([^/.]+)(\.git)?$/);
    if (match) return { owner: match[1], repo: match[2], url };
    return { url };
  } catch (error) {
    return {};
  }
}

function readManifest(demoRoot) {
  const file = path.join(demoRoot, 'sites.json');
  if (!fs.existsSync(file)) return [];
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    return [];
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.site) {
    console.log(`الاستخدام:
  node publish/publish.mjs --site <مجلد الموقع> [--slug اسم-اللينك] [--repo-dir .] [--dry-run] [--no-push]

المتغيرات:
  GITHUB_TOKEN   توكن فيه صلاحية push (لو مش مستخدم git credential).
`);
    process.exit(args.help ? 0 : 1);
  }

  const repoDir = path.resolve(process.cwd(), args.repoDir);
  const siteDir = path.resolve(process.cwd(), args.site);
  if (!fs.existsSync(path.join(siteDir, 'index.html'))) {
    console.error(`❌ مفيش index.html في ${siteDir} — شغّل المولّد الأول.`);
    process.exit(1);
  }

  // 1) فحص التسليم
  if (!args.skipCheck) {
    console.log('🔍 بفحص الموقع قبل النشر…');
    try {
      execFileSync(process.execPath, [path.join(ROOT, 'checker', 'check.mjs'), siteDir], { stdio: 'inherit' });
    } catch (error) {
      console.error('❌ الفحص فشل — مش هينشر. لو متأكد وعايز تنشر برضه: --skip-check');
      process.exit(1);
    }
  }

  const slug = slugify(args.slug || path.basename(siteDir));
  const demoRoot = path.join(repoDir, 'demo');
  const targetDir = path.join(demoRoot, slug);

  const remote = remoteInfo(repoDir);
  const owner = args.owner || remote.owner || '';
  const repo = args.repo || remote.repo || '';
  const liveUrl = owner && repo ? `https://${owner}.github.io/${repo}/demo/${slug}/` : `https://<owner>.github.io/<repo>/demo/${slug}/`;

  // --dry-run: فحص بس، من غير أي كتابة على الريبو
  if (args.dryRun) {
    console.log(`\n🧪 تجربة بدون نشر. اللينك هيكون: ${liveUrl}`);
    process.exit(0);
  }

  // 2) النسخ
  copyDir(siteDir, targetDir);
  console.log(`📁 اتنقل الموقع إلى ${path.relative(process.cwd(), targetDir) || targetDir}`);

  // 3) تحديث فهرس الأمثلة
  let title = slug;
  const dataFile = path.join(siteDir, 'site-data.json');
  let template = '';
  if (fs.existsSync(dataFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
      title = data.brand?.name || title;
      template = data.template || '';
    } catch (error) {
      /* البيانات مش أساسية للنشر */
    }
  }
  const manifest = readManifest(demoRoot).filter((item) => item.slug !== slug);
  manifest.push({ slug, title, template, path: `demo/${slug}/`, updated: new Date().toISOString().slice(0, 10) });
  manifest.sort((a, b) => a.slug.localeCompare(b.slug));
  fs.mkdirSync(demoRoot, { recursive: true });
  fs.writeFileSync(path.join(demoRoot, 'sites.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  // 4) git add + commit
  try {
    git(repoDir, ['add', '--', path.join('demo', slug), path.join('demo', 'sites.json')]);
    const staged = git(repoDir, ['diff', '--cached', '--name-only']);
    if (staged) {
      const message = args.message || `نشر الموقع: ${title} (${slug})`;
      git(repoDir, ['-c', 'user.name=arabic-site-kit', '-c', 'user.email=kit@localhost', 'commit', '-m', message]);
      console.log(`✅ commit: ${message}`);
    } else {
      console.log('ℹ️  مفيش تغييرات جديدة — الموقع منشور بالفعل بنفس المحتوى.');
    }
  } catch (error) {
    console.error(`❌ git add/commit فشل: ${error.stderr || error.message}`);
    process.exit(1);
  }

  // 5) push
  if (args.noPush) {
    console.log(`\n📌 التغييرات محفوظة محليًا. للنشر: git push origin ${args.branch}`);
    console.log(`   اللينك بعد النشر: ${liveUrl}`);
    process.exit(0);
  }

  const token = process.env.GITHUB_TOKEN || '';
  const pushUrl = token && owner && repo
    ? `https://x-access-token:${token}@github.com/${owner}/${repo}.git`
    : null;

  try {
    if (pushUrl) {
      git(repoDir, ['push', pushUrl, `HEAD:${args.branch}`], { quiet: true });
    } else {
      git(repoDir, ['push', 'origin', `HEAD:${args.branch}`], { quiet: true });
    }
    console.log('🚀 اتدفع على GitHub');
  } catch (error) {
    const message = String(error.stderr || error.message).replace(/x-access-token:[^@]+@/g, 'x-access-token:***@');
    console.error(`❌ الدفع فشل: ${message}`);
    console.error('   تأكد إن GITHUB_TOKEN موجود، أو إن git credential معد صح.');
    process.exit(1);
  }

  console.log(`\n🌐 اللينك: ${liveUrl}`);
  console.log('   GitHub Pages بياخد من دقيقة لدقيقتين لحد ما يظهر التحديث.');
}

main();
