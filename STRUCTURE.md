# فائلوں کا نقشہ — کیا بدلنا ہو تو کہاں جائیں

`index.html` میں اب صرف صفحے کا HTML ہے، باقی سب `css/` اور `js/` میں۔

## CSS
| فائل | کام |
|---|---|
| css/base.css | بنیادی سٹائل، سپلیش، ہیڈر، ٹیبز |
| css/editor.css | ایڈیٹر، اسٹیٹس بار |
| css/console.css | کنسول |
| css/preview.css | پریویو |
| css/panels.css | سرچ، ماڈل، سیٹنگز، نوٹیفکیشن، انسٹال |
| css/selection.css | سلیکشن ٹول بار، ڈیلیٹ کنفرم |
| css/security.css | سیکیورٹی اسکینر |

## JavaScript
| فائل | کام |
|---|---|
| 01-pwa-splash | سروس ورکر رجسٹر، سپلیش |
| 02-default-code | شروع کا نمونہ کوڈ |
| 03-storage | محفوظ کوڈ اور عام متغیرات |
| 04-editor-init | CodeMirror کی ترتیب، شارٹ کٹس |
| 05-files | فائلیں اور ٹیبز |
| 06-error-checker | لائیو ایرر چیک |
| 06b-project-compiler | براؤزر میں multi-file project snapshot، entry detection، worker lifecycle اور bundle insertion |
| project-compiler.worker | esbuild-wasm virtual filesystem: TS/TSX/JS/JSON/CSS اور local media imports |
| 07-run-code | Run بٹن |
| 08-virtual-preview | سروس ورکر والا پریویو |
| 09-console | کنسول |
| 10-preview | پریویو ونڈو، سائز، گھمانا |
| 11-search-replace | تلاش اور تبدیلی |
| 12-edit-actions | فارمیٹ، کاپی، ڈیلیٹ |
| 13-touch-selection | ڈبل ٹیپ، ڈریگ ہینڈل |
| 14-toolbar | ٹول بار، سیو، ڈپلیکیٹ، کمنٹ |
| 15-snippets | اسنیپٹس |
| 16-settings | سیٹنگز |
| 17-menu-keys | مینو اور کی بورڈ قطار |
| 18-import | فائل امپورٹ |
| 19-projects | پروجیکٹ اسٹوریج (IndexedDB) |
| 20-project-actions | ڈائیلاگ، نیا پروجیکٹ / فائل |
| 21-media-viewer | تصویر، ویڈیو، 3D ماڈل دیکھنا |
| 22-file-tree | فائل ٹری |
| 23-zip | ZIP امپورٹ / ایکسپورٹ |
| 24-notifications | نوٹیفکیشن |
| 25-pwa-install | ایپ انسٹال |
| 26-welcome-shortcuts | خوش آمدید پیغام، شارٹ کٹس |
| 27-security-scanner | سیکیورٹی اسکینر |
| 28-boot | محفوظ پروجیکٹ لوڈ کرنا |

## Browser compiler assets
| فائل | کام |
|---|---|
| vendor/esbuild/browser.min.js | self-hosted esbuild-wasm 0.25.5 browser API (MIT) |
| vendor/esbuild/esbuild.wasm | WebAssembly compiler binary |
| vendor/esbuild/LICENSE.md | esbuild license |

## یاد رکھنے کی باتیں
1. **ترتیب نہ بدلیں۔** فائلیں اسی ترتیب میں چلتی ہیں اور ایک دوسرے کے متغیرات استعمال کرتی ہیں۔ `28-boot.js` ہمیشہ آخر میں رہے۔
2. **کوئی بھی فائل بدلنے کے بعد** `sw.js` میں `CACHE_NAME` کا نمبر بڑھائیں (v40 → v41)، ورنہ براؤزر پرانی فائل دکھاتا رہے گا۔
3. **نئی فائل بنائیں** تو اسے `index.html` اور `sw.js` کی `ASSETS` فہرست، دونوں میں لکھیں۔
