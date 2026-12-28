// مجموعة أيقونات SVG مدمجة — بدون إيموجي وبدون أي ملف أو مكتبة خارجية.
// كل أيقونة بترسم بـcurrentColor، فاللون بييجي من الـCSS (أبيض وأصفر أو أي لون العميل).
//
// الاستخدام في القوالب:
//   {{{iconSvg}}}          الأيقونة المحسوبة للعنصر
//   {{{iconSvg.phone}}}    أيقونة باسمها
//
// في ملف البيانات: "icon": "coffee"  (أو "coffee" في features/logo)

const PATHS = {
  coffee: '<path d="M4 8h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M16 9h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M4 21h13"/><path d="M8 3v2M12 3v2"/>',
  cup: '<path d="M6.5 7.5h11l-1.2 11.2a2 2 0 0 1-2 1.8H9.7a2 2 0 0 1-2-1.8L6.5 7.5Z"/><path d="M5 3.5h14"/><path d="M10 11v6M14 11v6"/>',
  cake: '<path d="M4 20.5h16"/><path d="M5.5 20.5v-6.2c0-1 .8-1.8 1.8-1.8h9.4c1 0 1.8.8 1.8 1.8v6.2"/><path d="M5.5 16.4c1.4 1.3 2.8 1.3 4.2 0s2.8-1.3 4.2 0 2.8 1.3 4.2 0"/><path d="M12 12.5V9"/><path d="M12 6.8c.9-.9.4-2.1 0-2.8-.4.7-.9 1.9 0 2.8Z"/>',
  bean: '<path d="M16.6 4.2c3 3 3 8.4 0 11.4s-8.4 3-11.4 0-3-8.4 0-11.4 8.4-3 11.4 0Z" transform="rotate(45 12 12)"/><path d="M9.6 14.4c-1.6-2.4-1.6-5.2 0-7.6" transform="rotate(45 12 12)"/>',
  sandwich: '<path d="M3.5 10.5 12 5l8.5 5.5"/><path d="M4 10.5h16"/><path d="M4.5 13.5h15"/><path d="M5 13.5c0 3.4 3.1 6 7 6s7-2.6 7-6"/>',
  laptop: '<rect x="4" y="5" width="16" height="10" rx="2"/><path d="M2 19h20"/><path d="M9 19h6"/>',
  wifi: '<path d="M4 9a13 13 0 0 1 16 0"/><path d="M7 12.5a9 9 0 0 1 10 0"/><path d="M10 16a4.5 4.5 0 0 1 4 0"/><path d="M12 19.5v.01"/>',
  tooth: '<path d="M8.2 3.6c1.4 0 2.4.9 3.8.9s2.4-.9 3.8-.9c2.2 0 3.4 1.8 3.4 4 0 2-.7 3.2-1.2 5-.4 1.5-.5 3.4-1 5-.3 1-.9 1.7-1.6 1.7-.9 0-1.2-1.2-1.4-2.6-.2-1.4-.5-2.9-1.4-2.9s-1.2 1.5-1.4 2.9c-.2 1.4-.5 2.6-1.4 2.6-.7 0-1.3-.7-1.6-1.7-.5-1.6-.6-3.5-1-5-.5-1.8-1.2-3-1.2-5 0-2.2 1.2-4 3.4-4Z"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="M3 13l9 5 9-5"/><path d="M3 17.5 12 22l9-4.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>',
  'map-pin': '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/>',
  chat: '<path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3 21l1.4-5.4A8.5 8.5 0 1 1 21 12Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  whatsapp: '<path d="M21 11.7a8.7 8.7 0 0 1-12.9 7.7L3 21l1.6-5a8.7 8.7 0 1 1 16.4-4.3Z"/><path d="M9 9.2c0 3 2.3 5.4 5.2 5.6.6 0 1.2-.5 1.2-1.1v-.7l-1.7-.7-.8.8a4.6 4.6 0 0 1-2.2-2.2l.8-.8-.7-1.7h-.7c-.6 0-1.1.6-1.1 1.2Z"/>',
  cart: '<circle cx="9.5" cy="19" r="1.6"/><circle cx="17.5" cy="19" r="1.6"/><path d="M3 4h2.2l2.3 10.4a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H6"/>',
  bag: '<path d="M4.5 8.5h15l-1.2 10.4a2 2 0 0 1-2 1.8H7.7a2 2 0 0 1-2-1.8L4.5 8.5Z"/><path d="M9 8.5V6.2a3 3 0 0 1 6 0v2.3"/><path d="M9.5 12.2h5"/>',
  box: '<path d="m12 3 8 4.2v9.6L12 21l-8-4.2V7.2L12 3Z"/><path d="M4 7.2 12 11.5l8-4.3"/><path d="M12 11.5V21"/>',
  home: '<path d="m4 10.5 8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  truck: '<path d="M3 6h10v10H3z"/><path d="M13 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.6L16 9.8"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.6-3 7.8-7 9.5-4-1.7-7-4.9-7-9.5V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.4a3.2 3.2 0 0 1 0 5.2"/><path d="M17.5 20a5.6 5.6 0 0 0-2-4.3"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 17v-5M12.5 17V8M17 17v-3"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-.8-2 .8-2H18a3 3 0 0 0 3-3 9 9 0 0 0-9-11Z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 9.5h17M3.5 14.5h17"/><path d="M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/>',
  smartphone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 5.5h3"/><path d="M12 18.5v.01"/>',
  tag: '<path d="M20 12.5 12.5 20a2 2 0 0 1-2.8 0L4 14.3V4h10.3l5.7 5.7a2 2 0 0 1 0 2.8Z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
  store: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.4 0"/><path d="M5.5 12v8h13v-8"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>',
  printer: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v5H7z"/>',
  download: '<path d="M12 4v10"/><path d="m8 11 4 4 4-4"/><path d="M4 19h16"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  scissors: '<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.6 8.6 20 18M8.6 15.4 20 6"/>',
  ruler: '<rect x="2.5" y="8.5" width="19" height="7" rx="1.8" transform="rotate(-18 12 12)"/><path d="M7.4 9.2l1 2.6M11.2 8l1 2.6M15 6.8l1 2.6M18.8 5.6l1 2.6"/>',
  clocky: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  drop: '<path d="M12 3.5c3 4 6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 3-6 6-10Z"/>',
  leaf: '<path d="M20 4c-8 0-14 3.5-14 10a6 6 0 0 0 6 6c6.5 0 8-8 8-16Z"/><path d="M11 20c0-4 2-7 6-9"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z"/>',
  pen: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="m14.5 5.5 4 4"/>',
  layout: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17"/><path d="M9.5 9.5v10"/>',
  user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10.5" r="1.6"/><path d="m4.5 17 4.6-4.4 3.2 3 2.8-2.4L19.5 17"/>',
  dot: '<circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="8.4" stroke-dasharray="2 3"/>',
};

// خريطة من الإيموجي القديم لاسم أيقونة — عشان أي ملف بيانات قديم يفضل شغال بشكل نضيف.
const ALIASES = {
  '☕': 'coffee', '🥤': 'cup', '🍰': 'cake', '🫘': 'bean', '🥪': 'sandwich', '🍞': 'sandwich',
  '💻': 'laptop', '🖥': 'laptop', '📶': 'wifi', '🦷': 'tooth', '✨': 'sparkle', '🌟': 'star',
  '⭐': 'star', '📐': 'ruler', '🎨': 'palette', '🌐': 'globe', '📱': 'smartphone', '🛍': 'bag',
  '🛍️': 'bag', '⏱': 'clock', '⏱️': 'clock', '📦': 'box', '🤝': 'users', '🏠': 'home',
  '🧺': 'bag', '📞': 'phone', '💬': 'chat', '✉': 'mail', '✉️': 'mail', '📍': 'map-pin',
  '🛒': 'cart', '✅': 'check', '✓': 'check', '◉': 'map-pin', '◐': 'dot', '◧': 'dot',
  '➕': 'plus', '🔍': 'search', '🌴': 'coffee', '☑': 'check', '🧾': 'receipt',
  '🚚': 'truck', '🛡': 'shield', '📊': 'chart', '🏷': 'tag', '🏪': 'store', '💧': 'drop',
  '🌿': 'leaf', '⚡': 'bolt', '✏': 'pen', '✂': 'scissors', '🖨': 'printer', '⬇': 'download',
};

export const ICON_NAMES = Object.keys(PATHS);

export function iconName(value) {
  const key = String(value || '').trim();
  if (!key) return '';
  if (PATHS[key]) return key;
  if (ALIASES[key]) return ALIASES[key];
  return '';
}

export function iconSvg(value, extraClass) {
  const name = iconName(value) || 'dot';
  const cls = extraClass ? `icon-svg ${extraClass}` : 'icon-svg';
  return `<svg class="${cls}" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name]}</svg>`;
}

// نسخة من الخريطة جاهزة للحقن في القوالب باسم الأيقونة
export function iconMap() {
  return { dot: iconSvg('dot') };
}
