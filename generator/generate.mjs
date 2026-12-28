#!/usr/bin/env node
// المولّد: ياخد ملف بيانات العميل ويطلّع موقع كامل جاهز للنشر.
//
// الاستخدام:
//   node generator/generate.mjs --data examples/cafe-nakhla.json
//   node generator/generate.mjs --data my-client.json --out dist --template landing
//   node generator/generate.mjs --all
//
// بيطلع مجلد جوه dist/ باسم الـ slug، فيه index.html + أي صور محلية + نسخة من البيانات.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render } from './lib/render.mjs';
import { iconSvg, iconName } from './lib/icons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = ['landing', 'profile', 'store', 'inventory', 'booking'];
const TEMPLATE_NAMES = {
  landing: 'صفحة هبوط',
  profile: 'موقع تعريفي',
  store: 'متجر بسيط',
  inventory: 'مخزون وفواتير',
  booking: 'حجز مواعيد',
};

const DEFAULT_COLORS = {
  primary: '#111111',
  primaryDark: '#000000',
  accent: '#ffc53d',
  bg: '#ffffff',
  surface: '#fffaeb',
  text: '#151208',
  muted: '#6b6250',
  line: '#f0e6c9',
};

function parseArgs(argv) {
  const args = { out: 'dist', template: '', data: '', all: false, quiet: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--all') args.all = true;
    else if (arg === '--quiet') args.quiet = true;
    else if (arg === '--data') args.data = argv[++i];
    else if (arg === '--out') args.out = argv[++i];
    else if (arg === '--template') args.template = argv[++i];
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (!arg.startsWith('--')) args.data = arg;
  }
  return args;
}

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'site';
}

function digits(value) {
  return String(value || '').replace(/[^\d]/g, '');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function priceText(value, currency) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value === 'string') return value;
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  const formatted = num.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return currency ? `${formatted} ${currency}` : formatted;
}

// بصمة قصيرة لبيانات الموقع: بتتغيّر لما البيانات تتغيّر، فالجافاسكريبت يقدر يعرف
// إن اللي محفوظ على الجهاز بتاع نسخة قديمة ويحدّثه بدل ما يفضل عالق على بيانات قديمة.
function dataHash(value) {
  let hash = 0x811c9dc5;
  const text = String(value);
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function buildContext(data) {
  const brand = data.brand || {};
  const contact = data.contact || {};
  const currency = data.currency || 'ج.م';
  const colors = { ...DEFAULT_COLORS, ...(brand.colors || {}) };
  const name = (brand.name || '').trim();
  const wa = digits(contact.whatsapp || contact.phone);
  const tel = (contact.phone || '').trim();
  const email = (contact.email || '').trim();
  const mapUrl = (contact.mapUrl || '').trim()
    || (contact.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}` : '');

  const logo = (brand.logo || '').trim();
  const logoIsImage = /^(https?:\/\/|\/|\.\/|assets\/)/.test(logo) || /\.(png|jpe?g|svg|webp|gif)$/i.test(logo);
  // شعار: صورة، أو أيقونة SVG من المجموعة المدمجة، أو أول حرف من الاسم. مفيش إيموجي خالص.
  const logoIcon = logoIsImage ? '' : iconName(logo);
  const monogram = (name || 'م').trim().charAt(0);
  const logoHtml = logoIsImage
    ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}" class="brand-logo-img" loading="lazy">`
    : logoIcon
      ? `<span class="brand-logo-mark" aria-hidden="true">${iconSvg(logoIcon)}</span>`
      : `<span class="brand-logo-mark" aria-hidden="true">${escapeHtml(monogram)}</span>`;

  const cssVars = Object.entries(colors)
    .map(([key, value]) => `    --${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${value};`)
    .join('\n');

  const slotMinutes = Number(data.booking?.slotMinutes) || 30;

  const services = (data.services || []).map((item) => ({
    ...item,
    priceText: priceText(item.price, currency),
    desc: item.desc || '',
    icon: item.icon || '',
    iconSvg: iconSvg(item.icon || 'dot'),
    minutes: Number(item.minutes) || slotMinutes,
  }));

  const lowStock = Number(data.inventory?.lowStock) || 3;
  const products = (data.products || []).map((item, index) => {
    const stock = item.stock === undefined || item.stock === null ? null : Number(item.stock);
    return {
      ...item,
      id: item.id || item.sku || `p${index + 1}`,
      priceText: priceText(item.price, currency),
      priceNumber: Number(item.price) || 0,
      stock,
      unit: item.unit || 'قطعة',
      desc: item.desc || '',
      image: item.image || '',
      outOfStock: stock === 0,
      stockLow: stock !== null && stock > 0 && stock <= lowStock,
    };
  });

  // نسخة JSON خام للقوالب اللي بتحتاج بيانات في الجافاسكريبت (المخزون).
  const productsJson = JSON.stringify(
    products.map((item) => ({
      id: item.id,
      name: item.name,
      sku: item.sku || '',
      price: item.priceNumber,
      stock: item.stock === null ? 0 : item.stock,
      unit: item.unit,
    })),
  ).replace(/</g, '\\u003c');

  const hours = (data.hours || []).map((item) => ({
    day: item.day || '',
    from: item.from || '',
    to: item.to || '',
    closed: Boolean(item.closed),
    // U+2066/U+2069 بيثبتوا اتجاه الوقت جوه نص عربي عشان "08:00 – 23:00" ما يتقلبش.
    text: item.closed ? 'مغلق' : `\u2066${item.from || '—'} – ${item.to || '—'}\u2069`,
  }));

  const features = (data.features || []).map((item) => ({
    title: item.title || '',
    text: item.text || '',
    icon: item.icon || '',
    iconSvg: iconSvg(item.icon || 'check'),
  }));

  const gallery = (data.gallery || []).map((item) => (typeof item === 'string' ? { src: item, alt: name } : item));

  const stats = (data.stats || []).map((item) => ({ value: item.value || '', label: item.label || '' }));

  const testimonials = (data.testimonials || []).map((item) => ({
    text: item.text || '',
    author: item.author || '',
    role: item.role || '',
  }));

  const booking = {
    slotMinutes: Number(data.booking?.slotMinutes) || 30,
    openTime: data.booking?.openTime || '10:00',
    closeTime: data.booking?.closeTime || '22:00',
    daysAhead: Number(data.booking?.daysAhead) || 14,
    note: data.booking?.note || '',
  };

  const invoice = {
    taxRate: data.invoice?.taxRate === undefined ? 0 : Number(data.invoice.taxRate),
    taxLabel: data.invoice?.taxLabel || 'ضريبة',
    currency,
    footer: data.invoice?.footer || '',
  };

  const hero = {
    title: data.hero?.title || name,
    subtitle: data.hero?.subtitle || brand.tagline || '',
    cta: data.hero?.cta || (wa ? 'اطلب عبر واتساب' : 'تواصل معنا'),
    cta2: data.hero?.cta2 || (tel ? 'اتصل بنا' : ''),
    badge: data.hero?.badge || '',
    image: data.hero?.image || '',
  };

  // نسخة JSON آمنة للاستخدام جوه <script> (بتهرب من < عشان مفيش </script> يتقفل بالغلط).
  const hoursJson = JSON.stringify(hours.map((item) => ({ day: item.day, text: item.text, closed: item.closed })))
    .replace(/</g, '\\u003c');

  const dataVersion = dataHash(JSON.stringify({
    brand: name,
    products: products.map((item) => [item.id, item.name, item.priceNumber, item.stock]),
    services: services.map((item) => [item.name, item.priceText, item.minutes]),
    currency,
  }));

  const waMessage = encodeURIComponent(`مرحبًا ${name || ''}، عايز أستفسر عن خدماتكم.`);
  const orderMessage = encodeURIComponent(`مرحبًا ${name || ''}، عايز أطلب:`);

  return {
    meta: {
      title: data.meta?.title || name,
      description: data.meta?.description || brand.tagline || '',
      lang: 'ar',
    },
    brand: {
      name,
      tagline: brand.tagline || '',
      logo,
      logoHtml,
      logoIsImage,
      initial: name ? name.trim().charAt(0) : 'م',
    },
    colors,
    cssVars,
    currency,
    year: new Date().getFullYear(),
    templateName: TEMPLATE_NAMES[data.template] || '',
    hero,
    about: {
      title: data.about?.title || 'من إحنا',
      text: data.about?.text || '',
      points: data.about?.points || [],
    },
    services,
    products,
    productsJson,
    hours,
    hoursJson,
    dataVersion,
    lowStock,
    icons: {
      phone: iconSvg('phone'),
      mail: iconSvg('mail'),
      whatsapp: iconSvg('whatsapp'),
      map: iconSvg('map-pin'),
      chat: iconSvg('chat'),
      cart: iconSvg('cart'),
      bag: iconSvg('bag'),
      image: iconSvg('image'),
      check: iconSvg('check'),
      clock: iconSvg('clock'),
      calendar: iconSvg('calendar'),
      receipt: iconSvg('receipt'),
      store: iconSvg('store'),
      truck: iconSvg('truck'),
      search: iconSvg('search'),
      tag: iconSvg('tag'),
    },
    features,
    gallery,
    stats,
    testimonials,
    contact: {
      phone: tel,
      phoneDigits: digits(tel),
      whatsapp: contact.whatsapp || '',
      whatsappDigits: wa,
      email,
      address: contact.address || '',
      mapUrl,
      note: contact.note || '',
    },
    links: {
      wa: wa ? `https://wa.me/${wa}?text=${waMessage}` : '',
      waOrder: wa ? `https://wa.me/${wa}?text=${orderMessage}` : '',
      tel: tel ? `tel:${digits(tel)}` : '',
      mail: email ? `mailto:${email}` : '',
      map: mapUrl,
    },
    social: {
      instagram: data.social?.instagram || '',
      facebook: data.social?.facebook || '',
      tiktok: data.social?.tiktok || '',
      x: data.social?.x || '',
    },
    socialAny: Boolean(data.social?.instagram || data.social?.facebook || data.social?.tiktok || data.social?.x),
    booking,
    invoice,
    footer: { note: data.footer?.note || '' },
    hasWhatsapp: Boolean(wa),
    // قيم جاهزة للحقن جوه <script>: JSON.stringify بيمنع أي علامة تنصيص في اسم العميل
    // إنها تكسر الجافاسكريبت، وده كان بيحصل لو الاسم فيه " أو \.
    js: {
      brandName: JSON.stringify(name),
      currency: JSON.stringify(currency),
      whatsapp: JSON.stringify(wa),
      version: JSON.stringify(dataVersion),
    },
  };
}

function validate(data, file) {
  const errors = [];
  const warnings = [];
  if (!data.brand || !String(data.brand.name || '').trim()) errors.push('brand.name مطلوب');
  if (!data.template) errors.push('template مطلوب (landing | profile | store | inventory | booking)');
  else if (!TEMPLATES.includes(data.template)) errors.push(`template غير معروف: ${data.template}`);
  const contact = data.contact || {};
  if (!contact.phone && !contact.whatsapp) warnings.push('مفيش رقم تواصل (contact.phone أو contact.whatsapp) — أزرار الواتساب والاتصال هتختفي');
  if (!Array.isArray(data.services) && !Array.isArray(data.products)) warnings.push('مفيش services ولا products — الموقع هيطلع بقسم واحد بس');
  if (!data.slug) warnings.push('مفيش slug — هيتم توليده من الاسم');
  if (data.template === 'store' && !Array.isArray(data.products)) errors.push('قالب المتجر محتاج products');
  if (data.template === 'inventory' && !Array.isArray(data.products)) errors.push('قالب المخزون محتاج products');
  if (data.template === 'booking' && !Array.isArray(data.services)) errors.push('قالب الحجز محتاج services');
  return { errors, warnings };
}

function copyAssets(data, siteDir, dataDir) {
  const assets = [];
  const candidates = [];
  if (data.brand?.logo && !/^https?:/.test(data.brand.logo)) candidates.push(data.brand.logo);
  if (data.hero?.image && !/^https?:/.test(data.hero.image)) candidates.push(data.hero.image);
  for (const item of data.gallery || []) {
    const src = typeof item === 'string' ? item : item.src;
    if (src && !/^https?:/.test(src)) candidates.push(src);
  }
  for (const rel of candidates) {
    const source = path.resolve(dataDir, rel);
    if (!fs.existsSync(source)) continue;
    const targetName = path.basename(source);
    fs.mkdirSync(path.join(siteDir, 'assets'), { recursive: true });
    fs.copyFileSync(source, path.join(siteDir, 'assets', targetName));
    assets.push(targetName);
  }
  return assets;
}

function generateOne(dataFile, options) {
  const absData = path.resolve(process.cwd(), dataFile);
  if (!fs.existsSync(absData)) throw new Error(`ملف البيانات مش موجود: ${absData}`);
  const data = JSON.parse(fs.readFileSync(absData, 'utf8'));
  const { errors, warnings } = validate(data, absData);
  if (errors.length) throw new Error(`بيانات غير صالحة في ${path.basename(absData)}:\n- ${errors.join('\n- ')}`);

  const template = options.template || data.template;
  const templateFile = path.join(ROOT, 'templates', template, 'index.html');
  if (!fs.existsSync(templateFile)) throw new Error(`القالب مش موجود: ${templateFile}`);

  const slug = slugify(data.slug || data.brand.name);
  const outRoot = path.resolve(process.cwd(), options.out);
  const siteDir = path.join(outRoot, slug);
  fs.rmSync(siteDir, { recursive: true, force: true });
  fs.mkdirSync(siteDir, { recursive: true });

  const templateHtml = fs.readFileSync(templateFile, 'utf8');
  const context = buildContext({ ...data, template });
  const html = render(templateHtml, context);

  const leftovers = html.match(/\{\{[^}]*\}\}/g);
  if (leftovers) throw new Error(`القالب فيه متغيرات ما اتملّتش: ${[...new Set(leftovers)].slice(0, 8).join(', ')}`);

  fs.writeFileSync(path.join(siteDir, 'index.html'), html, 'utf8');
  const assets = copyAssets(data, siteDir, path.dirname(absData));
  fs.writeFileSync(path.join(siteDir, 'site-data.json'), `${JSON.stringify({ ...data, slug, template }, null, 2)}\n`, 'utf8');

  return { slug, siteDir, template, warnings, assets, bytes: Buffer.byteLength(html) };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.all && !args.data)) {
    console.log(`الاستخدام:
  node generator/generate.mjs --data <ملف البيانات> [--out dist] [--template landing|profile|store|inventory|booking]
  node generator/generate.mjs --all

القوالب: ${TEMPLATES.map((t) => `${t} (${TEMPLATE_NAMES[t]})`).join(' · ')}`);
    process.exit(args.help ? 0 : 1);
  }

  const files = args.all
    ? fs.readdirSync(path.join(ROOT, 'examples')).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(ROOT, 'examples', f))
    : [args.data];

  let failed = 0;
  for (const file of files) {
    try {
      const result = generateOne(file, args);
      if (!args.quiet) {
        const shown = path.relative(process.cwd(), result.siteDir);
        const where = shown.startsWith('..') ? result.siteDir : shown;
        console.log(`✅ ${path.basename(file)} → ${where}/  (${(result.bytes / 1024).toFixed(1)} كيلوبايت، قالب ${result.template})`);
        for (const warning of result.warnings) console.log(`   ⚠️  ${warning}`);
        if (result.assets.length) console.log(`   📎 صور منسوخة: ${result.assets.join(', ')}`);
      }
    } catch (error) {
      failed += 1;
      console.error(`❌ ${path.basename(file)}: ${error.message}`);
    }
  }
  if (files.length > 1 && !args.quiet) {
    console.log(`\nتم توليد ${files.length - failed} من ${files.length}. المخرجات في ${args.out}/`);
  }
  process.exit(failed ? 1 : 0);
}

main();
