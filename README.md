# عدة المواقع العربية

> من ملف بيانات العميل… لموقع عربي جاهز للنشر في دقايق.

عدة (kit) صغيرة لبناء مواقع العملاء بسرعة: **5 قوالب عربية كاملة RTL ومتعمولة للموبايل الأول**، مولّد بياخد ملف بيانات واحد ويطلّع موقع كامل، فاحص تسليم بيتأكد إن الموقع سليم، وسكربت نشر بيرفعه على GitHub Pages.

قواعد التصميم في كل القوالب: خلفية بيضا وأصفر للتمييز، اتجاه من اليمين للشمال، أرقام لاتينية (1234) مش عربية (١٢٣٤)، وأيقونات SVG مرسومة جوه الصفحة — **مفيش إيموجي ولا صور ولا خطوط من برّه

- **الموقع التعريفي للعدة:** <https://yy01035336255-svg.github.io/arabic-site-kit/>
- **أمثلة مباشرة (مواقع مولّدة فعلًا):**
  - صفحة هبوط: <https://yy01035336255-svg.github.io/arabic-site-kit/demo/cafe-nakhla/>
  - موقع تعريفي: <https://yy01035336255-svg.github.io/arabic-site-kit/demo/studio-noor/>
  - متجر بسيط: <https://yy01035336255-svg.github.io/arabic-site-kit/demo/grocery-el-hay/>
  - مخزون وفواتير: <https://yy01035336255-svg.github.io/arabic-site-kit/demo/houseware-storehouse/>
  - حجز مواعيد: <https://yy01035336255-svg.github.io/arabic-site-kit/demo/clinic-sara/>

مفيش مكتبات خارجية، مفيش build tools، ومفيش سيرفر: Node.js 18+ وبس.

---

## المحتويات

| المسار | إيه اللي فيه |
| --- | --- |
| `templates/` | 5 قوالب HTML+CSS+JS، كل واحد ملف واحد ومستقل |
| `generator/` | المولّد + محرك القوالب (`generator/lib/render.mjs`) |
| `checker/` | فاحص التسليم (روابط، RTL، أصول، روابط تواصل) |
| `publish/` | سكربت النشر على GitHub Pages |
| `build/` | مزامنة أرقام صفحة العدّة مع الواقع (`sync-index.mjs`) |
| `examples/` | مثال بيانات كامل لكل قالب |
| `demo/` | المواقع المولّدة المنشورة (بتتحوّل من `publish`) |
| `index.html` | الصفحة التعريفية للعدة نفسها (هي اللي بتظهر على لينك Pages) |

---

## البداية السريعة

المتطلبات: Node.js 18 أو أحدث.

```bash
# 1) ولّد موقع من مثال
node generator/generate.mjs --data examples/cafe-nakhla.json
# المخرجات: dist/cafe-nakhla/index.html

# 2) افحصه
node checker/check.mjs dist/cafe-nakhla

# 3) انشره على GitHub Pages
GITHUB_TOKEN=ghp_xxx node publish/publish.mjs --site dist/cafe-nakhla
```

توليد كل الأمثلة مرة واحدة:

```bash
node build/sync-index.mjs
node generator/generate.mjs --all
node checker/check.mjs --all
```

أرقام صفحة العدّة (`index.html`) مش مكتوبة بالإيد: `node build/sync-index.mjs` بيحسبها من عدد مجلدات `templates/`، وعدد المواقع في `demo/`، وعدد أي مراجع خارجية في القوالب، وعدد خطوات البداية. ولو عايز تتأكد إنها مطابقة من غير ما تتكتب: `node build/sync-index.mjs --check` (بيرجع كود خطأ لو فيه رقم قديم).

---

## القوالب الخمسة

| القالب | لمين | أهم اللي بيعمله |
| --- | --- | --- |
| `landing` — صفحة هبوط | كافيهات، مطاعم، خدمات | هيرو + خدمات وأسعار + مواعيد عمل + تواصل + زرار واتساب عائم |
| `profile` — موقع تعريفي | شركات، استوديوهات، مكاتب | نبذة، مزايا، خدمات، معرض أعمال، آراء عملاء، بيانات تواصل |
| `store` — متجر بسيط | بقالة، متجر صغير | منتجات ومخزون، سلة بتتحفظ على الجهاز، بحث، أوردر كامل على واتساب |
| `inventory` — مخزون وفواتير | مخازن، محلات جملة | أصناف وكميات وأسعار، تنبيه نقص المخزون، فاتورة بضريبة + طباعة + CSV |
| `booking` — حجز مواعيد | عيادات، صالونات | اختيار خدمة/يوم/ميعاد، منع الحجز المكرر، تأكيد واتساب، لوحة مواعيد + CSV |

كل قالب **عربي بالكامل** (`lang="ar"` و `dir="rtl"`)، **موبايل أول** (يشتغل من 320 بكسل وطالع)، وبيشتغل من غير إنترنت (مفيش خطوط أو مكتبات خارجية).

---

## ملف بيانات العميل

ملف JSON واحد لكل عميل. الحقول الأساسية:

```json
{
  "template": "landing",
  "slug": "cafe-nakhla",
  "brand": {
    "name": "قهوة النخلة",
    "tagline": "قهوة مختصة",
    "logo": "coffee",
    "colors": { "primary": "#141008", "accent": "#ffc53d" }
  },
  "hero": { "title": "...", "subtitle": "...", "cta": "اطلب عبر واتساب" },
  "services": [{ "name": "لاتيه", "desc": "إسبريسو وحليب", "price": "55 ج.م", "icon": "cup" }],
  "hours": [{ "day": "السبت", "from": "08:00", "to": "23:00" }],
  "contact": {
    "phone": "+201000000001",
    "whatsapp": "+201000000001",
    "email": "hello@example.com",
    "address": "المعادي، القاهرة"
  }
}
```

### الحقول بالتفصيل

| الحقل | مطلوب | بيستخدم في |
| --- | --- | --- |
| `template` | مطلوب | `landing` أو `profile` أو `store` أو `inventory` أو `booking` |
| `slug` | اختياري | اسم مجلد المخرجات ولينك النشر (بيتولد من الاسم لو مش موجود) |
| `brand.name` | مطلوب | العنوان، الهيدر، الفوتر |
| `brand.tagline` | اختياري | سطر تعريفي قصير |
| `brand.logo` | اختياري | اسم أيقونة من المجموعة (`coffee`, `tooth`, `palette`…)، أو مسار صورة (`logo.png`)، أو رابط صورة، أو سيبها فاضية وتطلع أول حرف من الاسم |
| `brand.colors` | اختياري | ألوان الهوية (primary, primaryDark, accent, bg, surface, text, muted, line) |
| `meta.title` / `meta.description` | اختياري | عنوان الصفحة ووصفها (بيقع على اسم البراند لو مش موجود) |
| `hero` | اختياري | `title`, `subtitle`, `cta`, `cta2`, `badge` |
| `services[]` | حسب القالب | `name`, `desc`, `price`, `icon` (اسم أيقونة)، و`minutes` لقالب الحجز (المدة بتحجز المواعيد كلها) |
| `products[]` | مطلوب في store/inventory | `name`, `price`, `stock`, `sku`, `unit`, `desc`, `image` |
| `hours[]` | اختياري | `day`, `from`, `to` أو `closed: true` |
| `contact` | مُستحسن | `phone`, `whatsapp`, `email`, `address`, `mapUrl`, `note` |
| `social` | اختياري | `instagram`, `facebook`, `tiktok` |
| `booking` | اختياري (booking) | `slotMinutes`, `openTime`, `closeTime`, `daysAhead`, `note` |
| `invoice` | اختياري (inventory) | `taxRate`, `taxLabel`, `footer` |
| `inventory.lowStock` | اختياري (inventory) | حد التنبيه لنقص المخزون (افتراضي 3) |
| `footer.note` | اختياري | سطر في الفوتر |

**ملاحظات:**
- أرقام الواتساب بتتحوّل لأرقام فقط تلقائيًا (`+20 100 000 0001` → `201000000001`).
- لو `mapUrl` مش موجود والعنوان موجود، بيتولّد لينك بحث على خرائط جوجل تلقائيًا.
- الصور المحلية (شعار أو صور معرض) بتنسخ جوه مجلد الموقع في `assets/`.
- كل تاريخ في الموقع بيتكتب بأرقام لاتينية واسم شهر عربي (`28 ديسمبر 2026`)، وكل الأسعار كذلك.
- لو بيانات المتجر أو المخزون اتغيّرت، النسخة الجديدة بتبدأ من البيانات الجديدة — مش بتفضل عالقة على سلة أو مخزون قديم متحفظ على جهاز الزائر.

### الأيقونات

الأيقونات كلها SVG جوه الصفحة (`generator/lib/icons.mjs`)، بتاخد لونها من الـCSS، ومفيش أي طلب شبكة. الأسماء المتاحة:

`coffee` `cup` `cake` `bean` `sandwich` `laptop` `wifi` `tooth` `sparkle` `star` `layers` `calendar` `clock` `map-pin` `phone` `mail` `chat` `whatsapp` `cart` `bag` `box` `home` `truck` `check` `shield` `users` `chart` `palette` `globe` `smartphone` `tag` `store` `receipt` `printer` `download` `search` `plus` `scissors` `ruler` `drop` `leaf` `bolt` `pen` `layout` `user` `image` `dot`

اسم غير معروف بيقع على أيقونة نقطة، فمفيش صفحة بتتكسر. الإيموجي القديم في ملفات بيانات قديمة بيتحوّل تلقائيًا لأقرب أيقونة.

### ألوان الهوية

الافتراضي بيضا وأصفر: `primary` أسود حِبري للنص والأزرار الأساسية، و`accent` أصفر للتمييز والأزرار الحارة. أي عميل عايز ألوانه: غيّر `brand.colors` وخلاص — كل القوالب بتقرا الألوان من متغيرات CSS.

---

## المولّد

```bash
node generator/generate.mjs --data <ملف> [--out dist] [--template landing]
node generator/generate.mjs --all
```

| الخيار | الوظيفة |
| --- | --- |
| `--data` | ملف بيانات العميل |
| `--out` | مجلد المخرجات (افتراضي `dist`) |
| `--template` | يتجاوز `template` اللي في الملف |
| `--all` | يولّد كل ملفات `examples/*.json` |

بيتحقق من البيانات الأول (اسم، قالب، وجود منتجات أو خدمات حسب القالب)، وبيرفض يولّد لو فيه متغيرات سايبة في القالب.

---

## الفاحص

```bash
node checker/check.mjs dist/cafe-nakhla
node checker/check.mjs --all
node checker/check.mjs dist/cafe-nakhla --json
```

بيتأكد من:

1. وجود `index.html` وحجمه معقول.
2. `lang="ar"` و `dir="rtl"` على وسم `<html>`.
3. `viewport` و `charset=utf-8`.
4. عنوان الصفحة والوصف.
5. مفيش متغيرات قالب سايبة (`{{ ... }}`).
6. كل الروابط والأصول المحلية موجودة فعلًا.
7. الروابط الداخلية (`#id`) بتشاور على عناصر موجودة.
8. روابط التواصل سليمة: تليفون أرقام، إيميل فيه `@`، واتساب أرقام فقط.
9. `alt` للصور، مفيش `id` مكرر، وكل زرار جوه فورم ليه `type`.

**كود الخروج:** `0` لو كله تمام، `1` لو فيه أي مشكلة — يعني ينفع يدخل في CI مباشرة.

---

## النشر على GitHub Pages

### مرة واحدة: إعداد الريبو

1. الريبو يكون **Public** (GitHub Pages مجاني على الريبو العام).
2. من `Settings → Pages`: اختار **Source: Deploy from a branch**، والبرانش `main`، والمجلد `/ (root)`.
3. تأكد إن ملف `.nojekyll` موجود في الجذر (موجود بالفعل) عشان الصفحات تتقدم من غير معالجة Jekyll.

اللينك بيبقى: `https://<owner>.github.io/<repo>/` والأمثلة تحت `demo/<slug>/`.

### كل مرة: نشر موقع

```bash
GITHUB_TOKEN=ghp_xxx node publish/publish.mjs --site dist/cafe-nakhla --slug cafe-nakhla
```

السكربت بيعمل بالترتيب:

1. يشغّل الفاحص (ومش بينشر لو فيه مشكلة — تقدر تتخطاه بـ`--skip-check`).
2. ينسخ الموقع لمجلد `demo/<slug>/`.
3. يحدّث `demo/sites.json` (فهرس الأمثلة).
4. يعمل `git add` + `commit` + `push`.
5. يطبع اللينك النهائي.

خيارات مفيدة: `--dry-run` (فحص وطباعة اللينك بس، من غير أي كتابة على الريبو)، `--no-push` (نسخ و commit محلي بس)، `--repo-dir`، `--branch`، `--message`.

> التوكن لازم يكون فيه صلاحية كتابة على الريبو. متحطّهوش في الكود ولا في أي ملف متتبَّع في git — استخدم متغير بيئة.

---

## إضافة قالب جديد

1. اعمل مجلد `templates/<اسم-القالب>/index.html`.
2. استخدم نفس صيغة المتغيرات: `{{ brand.name }}`، `{{#each services}}…{{/each}}`، `{{#if links.wa}}…{{/if}}`، و`{{{ cssVars }}}` للألوان.
3. ضيف اسم القالب في `TEMPLATES` و`TEMPLATE_NAMES` جوه `generator/generate.mjs`.
4. اعمل ملف مثال في `examples/` وشغّل `node generator/generate.mjs --all` و`node checker/check.mjs --all`.
5. شغّل `node build/sync-index.mjs` عشان أرقام صفحة العدّة تتحدّث، وبعدها ضيف كارت القالب الجديد في `index.html`.

محرك القوالب في `generator/lib/render.mjs` (~130 سطر) بيدعم: متغيرات، حلقات (`#each` مع `@index` و`@first` و`@last`)، وشروط (`#if` / `#unless` / `else`)، وتهريب HTML تلقائي.

---

## أسئلة شائعة

**إزاي أشوف الفحص بسرعة في CI؟**
`node checker/check.mjs --all --json` بيطبع JSON نضيف لوحده (من غير تقرير نصي قبله)، وكود الخروج 1 لو فيه أي مشكلة.

**المواقع بتخزّن البيانات فين؟**
في المتجر والحجز والمخزون، البيانات بتتحفظ في `localStorage` على جهاز الزائر — مفيش سيرفر ولا قاعدة بيانات، وده مناسب للعرض والتجربة وأول نسخة. لو محتاج حجوزات تيجي لكل الفريق أو أوردرات تتحفظ في مكان مركزي، اربطها بأي API خارجي.

**إزاي أستقبل الأوردرات؟**
كل الأزرار بتبعت رسالة واتساب جاهزة فيها تفاصيل الأوردر/الحجز على رقم العميل. مفيش بوابة دفع — الدفع عند الاستلام أو بالاتفاق.

**الموقع بيشتغل من غير إنترنت؟**
أيوه. مفيش خطوط أو مكتبات من CDN؛ الخطوط خطوط النظام.

**ممكن أستخدمه لعميل بفلوس؟**
أيوه، ده الغرض. غيّر الألوان والاسم وخلاص.

---

## الترخيص

MIT — استخدمه وعدّله من غير قيود، مع الإشارة للمصدر إن أمكن.
