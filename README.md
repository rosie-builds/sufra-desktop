# سُفرة — نسخة سطح المكتب (Electron + SQLite)

نظام المطعم **سُفرة** كبرنامج ويندوز: نفس شاشات نسخة الويب وتصميمها (أخضر صنوبري + طَفْل + عاجي، عربي RTL)،
بس البيانات بتتحفظ في قاعدة **SQLite** على الجهاز، والبرنامج بيتنزّل كـ `.exe`.

| | |
|---|---|
| الواجهة | React 18 + Vite 6 + TypeScript |
| الغلاف | Electron 33 (contextIsolation + preload، مفيش node في الواجهة) |
| قاعدة البيانات | better-sqlite3 (SQLite) بوضع WAL + migrations + فهارس |
| التغليف | electron-builder → NSIS installer + portable exe |

## التشغيل

```bash
npm install          # بيعمل rebuild لـ better-sqlite3 على إصدار Electron
npm run build:renderer
npm start            # يفتح البرنامج
```

## بناء الـ .exe

```bash
# على ويندوز (أو أي جهاز عليه wine لو هتبني من لينكس)
npm run dist:win
```

المخرجات في `release/`:

- `Sufra-Setup-1.0.0.exe` — مثبّت NSIS (بيختار مكان التثبيت، بيعمل shortcuts)
- `Sufra-Portable-1.0.0.exe` — نسخة محمولة من غير تثبيت

نفس الأمر موجود كـ workflow جاهز في `.github/workflows/build-windows.yml` — بيبني الملفين على
`windows-latest` ويرفعهم كـ artifacts. **مش بيبعت حاجة على GitHub ولا بينشر أي إصدار.**

> **ملاحظة تحقّق:** الملفات هنا اتبنت على لينكس. خطوة NSIS عند electron-builder محتاجة wine،
> وwine مش متاح في البيئة اللي اتبنى فيها المشروع، فالمخرَج المرفق هو مجلد التشغيل
> `release/win-unpacked` مضغوط (`Sufra-1.0.0-win-x64.zip`) — فك الضغط وشغّل `Sufra.exe`.
> المثبّت والـ portable بيتولّدوا بنفس الأمر على ويندوز أو من الـ workflow.

## البيانات

- ملف القاعدة: `%APPDATA%\Sufra\data\sufra.db` (لينكس: `~/.config/Sufra/data/sufra.db`) — بره مجلد المشروع.
- WAL + `synchronous=NORMAL` + `foreign_keys=ON` + `busy_timeout`.
- الجداول: `settings, categories, items, dining_tables, customers, suppliers, inventory, stock_moves,
  staff, orders, order_lines, staff_calls, invoices, expenses` + `orders_archive, order_lines_archive`.
- الترقيات في `electron/db/migrations/*.sql` وبتتطبّق بالترتيب على `PRAGMA user_version`.

### الأرشيف

كل الطلبات المقفولة الأقدم من `archive_after_days` (افتراضي 90 يوم، من الإعدادات) بتتنقل لجدول
`orders_archive`، والجداول الحيّة تفضل صغيرة. الأرشفة بتشتغل تلقائيًا بعد فتح البرنامج، وفيها زرار يدوي
في «البيانات والنسخ». التقارير بتقرا الحيّ + الأرشيف بـ UNION على فرعين كل واحد مقيّد بفهرسه.

## الأداء (مقيس، مش تقديري)

اختبار على 50,000 طلب + 245,213 بند (18 شهر) على نفس الجهاز:

| العملية | الزمن |
|---|---|
| توليد 50 ألف طلب في معاملة واحدة | 1,323 ms |
| أرشفة 41,641 طلب قديم | ~2 s |
| فتح لوحة اليوم | 16.9 ms |
| تقرير اليوم | 17.8 ms |
| صفحة طلبات (50) | 3.2 ms |
| صفحة طلبات عميقة (صفحة 167) | 6.2 ms |
| بحث في الطلبات | 4.6 ms |
| العملاء | 15.5 ms |
| تقرير 30 يوم | 4.4 ms |
| فواتير / مصاريف / مخزون | 2.5 / 0.3 / 0.4 ms |

القوائم كلها بـ `LIMIT/OFFSET` من SQL، والجداول الطويلة متظلّلة (virtualised): صفحة 250 صف
بتعمل 29 `<tr>` في الـ DOM بس.

## الاستيراد والتصدير

من «البيانات والنسخ»:

- **نسخة كاملة** — ملف JSON واحد فيه كل الجداول (`format: sufra-backup`, `version: 1`).
- **نسخة SQLite** — `VACUUM INTO` لملف `.db`.
- **تصدير** الطلبات والمنيو بصيغة JSON و CSV (CSV بـ BOM عشان Excel العربي).
- **استيراد** — بيتفحص الملف الأول: الصيغة، الإصدار، الأعمدة المطلوبة، أنواع الأرقام، والمراجع
  (بند بيشاور على طلب مش موجود = مرفوض). بعدها بتتعمل نسخة أمان من القاعدة الحالية، والاستيراد
  بيمشي في معاملة واحدة، وأي خطأ بيرجّع كل حاجة زي ما كانت.

## الشاشات

| | |
|---|---|
| ![landing](docs/screenshots/01-landing.png) | ![dashboard](docs/screenshots/02-admin-dashboard.png) |
| صفحة العرض | لوحة اليوم |
| ![orders](docs/screenshots/03-orders.png) | ![menu](docs/screenshots/04-menu.png) |
| الطلبات (صفحات + فلاتر) | المنيو |
| ![reports](docs/screenshots/06-reports.png) | ![kitchen](docs/screenshots/23-kitchen.png) |
| التقارير | شاشة المطبخ |
| ![customers](docs/screenshots/07-customers.png) | ![inventory](docs/screenshots/09-inventory.png) |
| العملاء | المخزون |
| ![invoices](docs/screenshots/11-invoices.png) | ![expenses](docs/screenshots/12-expenses.png) |
| الفواتير | المصاريف |
| ![data](docs/screenshots/14-data.png) | ![guest](docs/screenshots/21-guest-cart.png) |
| النسخ والبيانات | طلب العميل |

على 50 ألف طلب: ![scale](docs/screenshots/30-scale-dashboard.png) · ![orders](docs/screenshots/31-scale-orders-p1.png) · ![bench](docs/screenshots/35-scale-bench.png)

## اللي اتجرّب فعلاً

جلسة حقيقية على البرنامج نفسه (Electron، مش متصفح):

1. طلب من طاولة T-01 → ظهر في شاشة المطبخ → «ابدأ التحضير» → الحالة بقت preparing.
2. قفل الطاولة → اتعملت فاتورة وظهرت في قائمة الفواتير.
3. تقرير اليوم اتحدّث بالأوردر (10 طلبات، 8,115.8 ج.م، صافي 3,695.8).
4. تصدير: نسخة كاملة (31 طلب) + طلبات JSON/CSV (31 صف) + منيو CSV (30) + لقطة SQLite.
5. إضافة صنف تجريبي، استيراد النسخة → رجعت 30 صنف (الصنف التجريبي اختفى) والطلبات زي ما هي.
6. ملف نسخة مكسور → اترفض، والقاعدة ما اتغيرتش (31 طلب / 30 صنف).
7. 50 ألف طلب + أرشفة + قياسات الأداء + صفحات عميقة + 250 صف في صفحة.

**اللي ما اتجرّبش:** تشغيل `Sufra.exe` نفسه — مفيش ويندوز هنا. اللي اتأكدنا منه إن الملف PE32+ x64،
وإن `better_sqlite3.node` اللي جوه الحزمة نسخة ويندوز، وإن الـ asar فيه الواجهة. المثبّت (NSIS) محتاج
ويندوز/CI، والملف المضغوط فيه مجلد التشغيل الجاهز.
