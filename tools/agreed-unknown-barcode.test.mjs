// v423 — ברקוד שכל הקריאות קראו ואינו במאגר הוא מוצר חדש. בעל העסק, 3.12.2026, עם הנייר והטלפון זה ליד זה (תעודה 407300217891,
// שורה 3: "גמדים פאוץ בטע…", 7290110576660, 12 × ₪3.90): "זלא מבין מה הוא אומר לי בכלל זה לא הגיוני". שלוש הקריאות קראו את אותו
// ברקוד מלא ותקין, והוא אינו במאגר; את השם כל אחת קראה אחרת, ואחת מהן צירפה רמז למוצר מהמאגר — "דנונה פרו 20 גרםללא סוכר בטעם
// פיסטוק" (₪4.40). הכרטיס שאל "זה המוצר שמופיע בשורה? דנונה פרו … פיסטוק", בלי הברקוד שבנייר. השורה כאן בנויה בדיוק כמו בשטח
// (שלוש הקריאות, הרמז, התמיכה בשדות), בתוך תעודה שמתאזנת; שאר המוצרים מומצאים.
// מה שנבדק:
//  1. המקרה מהשטח: "מוצר חדש — עוד לא קיים במאגר" עם הברקוד שנקרא; לא "זה המוצר?", לא דנונה.
//  2. "הוסף את המוצר למאגר": חלון "מוצר חדש" — הברקוד נעול, המחיר מהשורה, השם ריק (הקריאות לא הסכימו עליו); בשמירה המוצר
//     נוצר, השורה משויכת והמחיר נבדק; נשמר בטיוטה ושורד פתיחה מחדש.
//  3. מוצר אחר במאגר באותו מחיר ועם שם דומה אינו נבחר בשקט (ב-422 נבחר); כשהקריאות הסכימו על השם — הוא בכרטיס ובחלון.
//  4. "המוצר כבר במאגר — בחר אותו" משייך מוצר קיים; הקלדת ברקוד אחר מהנייר — מוצר חדש עם הברקוד שהוקלד, בלי שם שלא נקרא.
//  5. מה שלא השתנה: קריאות שלא הסכימו על הברקוד, פחות משתי קריאות, סיומת, ספרת ביקורת שגויה, סתירה בקריאה החוזרת, שורה שנפתרה לספרות אחרות, ברקוד
//     שכבר במאגר (משויך לבד), ושורה שכבר אושרה.
//  6. השער (419) וקליטה פתוחה מהטלפון: "בשורה הזאת יש מוצר שעוד לא קיים במאגר"; נפתחת מחדש מהקריאה השמורה, בלי סריקה חוזרת.
//  7. הגרסה.
// הרצה: node --test tools/agreed-unknown-barcode.test.mjs
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime, fakeCloud } from './receipt-scan-harness.mjs';

const r2 = n => Math.round(n * 100) / 100;
const ean13 = s => s + (10 - [...s].reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0) % 10) % 10;
const GAMADIM = '7290110576660'; // הברקוד שבשורה, כמו בשטח — אינו במאגר
const DANONE = { id: 'barcode_7290110558314', name: 'דנונה פרו 20 גרםללא סוכר בטעם פיסטוק', barcode: '7290110558314', price: 4.4, hidden: true, sku: '361852' };
const products = [
  { id: 'milk-bottle', name: 'חלב בבקבוק נטו 1 ליטר', barcode: ean13('729000000101'), price: 7.02 },
  { id: 'banana', name: 'משקה בננה 1 ליטר', barcode: ean13('729000000102'), price: 8.86 },
  { id: 'milky-top', name: 'מילקי טופ מגולגלת', barcode: ean13('729000000104'), price: 3.37 },
  { id: 'hummus', name: 'חומוס 750 חלק', barcode: ean13('729000000105'), price: 8.87 },
  { id: 'guacamole', name: 'אבוקדו גוואקמולי (220 גרם)', barcode: ean13('729000000106'), price: 11.89 },
  DANONE,
  // המוצרים שבמאגר במחיר של השורה (₪3.90), כמו בשטח — אף אחד מהם אינו המוצר שבשורה
  { id: 'barcode_7290110558741', name: 'גמדים לדרך תפוח בננה', barcode: '7290110558741', price: 3.9, hidden: true },
  { id: 'prod_40', name: 'גמדים סקוואיז אדום', barcode: '7290112339867', price: 3.9 },
  { id: 'prod_39', name: 'גמדים סקוואיז צהוב', barcode: '7290112339874', price: 3.9 }
];
const VALUE_KEYS = ['quantity', 'unitPriceExVat', 'grossLineTotalExVat', 'lineDiscountExVat', 'lineTotalExVat'];
// השורה מהשטח, כפי שהשירות החזיר אותה: קריאה 2 (ההכרעה) בלי רמז, קריאה 0 עם רמז הקטלוג לדנונה, קריאה 1 עם הברקוד כזהות; שלושתן
// קראו את אותו ברקוד מלא, וכל אחת שם אחר. השירות סימן suggested_name_multiple, והזהות נשארה פתוחה (issues: identity).
function fieldRow({ barcode = GAMADIM, names = ['מעדן פאוץ ונ', 'מעדן פרו פיסטוק בטעם', 'מעדן פסק זמן'] } = {}) {
  const base = { sourcePage: 1, lineNumber: null, quantity: 12, unitPriceExVat: 3.9, grossLineTotalExVat: 46.8, lineDiscountExVat: null, lineTotalExVat: 46.8 };
  const read = (name, extra = {}) => ({ barcode, barcodeReadType: 'full', catalogHintId: null, catalogCandidateHintIds: [], description: name, ...base, ...extra });
  const evidence = { barcode: null, barcodeReadType: 'full', catalogHintId: null, catalogCandidateHintIds: [DANONE.id, null], description: names[0], ...base };
  return { ...evidence, rowRegion: { x: 75, y: 854, width: 830, height: 30 }, supplierItemCode: null, promotionText: null, confidence: .73,
    barcodeObserved: barcode, barcodeMatchMethod: 'suggested_name_multiple', barcodeSuggested: null, barcodeSuggestedProductId: null, barcodeSuggestedProductName: null,
    barcodeSuggestedCandidates: [{ productId: DANONE.id, barcode: DANONE.barcode }, { productId: null, barcode }], barcodeResolvedProductId: null, barcodeRetryConflict: false,
    barcodeUnknownProductCandidate: false, barcodeResolutionScope: null,
    modelVerification: { version: 1, status: 'needs_review', selectedRead: 2, strongSelected: true, issues: ['identity'], identity: null, identitySupport: [],
      candidates: [{ productId: DANONE.id, barcode: DANONE.barcode }, { productId: null, barcode }], fieldSupport: Object.fromEntries(VALUE_KEYS.map(k => [k, [0, 1]])),
      readings: [{ read: 2, identity: null, values: read(names[0]) },
        { read: 0, identity: { productId: DANONE.id, barcode: DANONE.barcode }, values: read(names[1], { catalogHintId: DANONE.id, lineNumber: 3, lineDiscountExVat: 0 }) },
        { read: 1, identity: { productId: null, barcode }, values: read(names[2]) }], evidence } };
}
function knownRow(line, id, quantity) {
  const p = products.find(x => x.id === id), total = r2(quantity * p.price);
  return { sourcePage: 1, lineNumber: line, barcode: p.barcode, barcodeObserved: p.barcode, barcodeReadType: 'full', barcodeMatchMethod: 'exact_full',
    description: p.name, quantity, unitPriceExVat: p.price, grossLineTotalExVat: total, lineDiscountExVat: null, lineTotalExVat: total, confidence: .9 };
}
// התעודה הקטנה מהשטח: 6 שורות, 64 יח׳, ₪399.94 לפני מע״מ
function slip(row = fieldRow()) {
  const rows = [knownRow(1, 'milk-bottle', 12), knownRow(2, 'banana', 6), row, knownRow(4, 'milky-top', 20), knownRow(5, 'hummus', 6), knownRow(6, 'guacamole', 8)];
  const subtotal = r2(rows.reduce((n, r) => n + r.lineTotalExVat, 0)), units = rows.reduce((n, r) => n + r.quantity, 0);
  return { noteIndex: 0, invoiceNumber: '407300217891', documentType: 'delivery', printedTitle: 'ת.משלוח', pageCount: 1, rows, confidence: .86,
    subtotalExVat: subtotal, vatAmount: r2(subtotal * .18), totalInclVat: r2(subtotal * 1.18), printedUnits: units, printedLines: rows.length, documentDiscountExVat: null,
    warnings: ['תיאור הפריט בשורה 3 קריא חלקית לאחר המילה "פאוץ".', 'עמוד 1: הספרות ' + GAMADIM + ' אינן מתאימות לברקוד יחיד במאגר.'] };
}
const withRow = change => { const row = fieldRow(); change(row); return slip(row); };

const json = (c, e) => JSON.parse(c.run('JSON.stringify(' + e + ')'));
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const settle = () => new Promise(r => setTimeout(r, 30));
const PAPER_DATA = { ok: true, scan: { warnings: [], documents: [] } };

async function scanned({ catalog = products, paper = slip() } = {}) {
  const cloud = fakeCloud();
  const c = runtime('yotvata', { cloud, data: { products: structuredClone(catalog), promos: [], items: [], paper: PAPER_DATA } });
  await cloud.tick();
  const original = c.context.fetch;
  c.context.fetch = async (url, options) => {
    if (!String(url).endsWith('/scan')) return original(url, options);
    const body = JSON.stringify({ ok: true, serviceVersion: 160, model: 'fixture', requestId: 'field-407300217891', scan: { warnings: [], documents: [structuredClone(paper)] } });
    return { ok: true, status: 200, text: async () => body, json: async () => JSON.parse(body) };
  };
  // גבול הענן: בדיקת הברקוד מול המאגר בענן קוראת את המוצרים שבענן המדומה
  c.context.getDocs = async ref => ({ docs: cloud.documents.entries().filter(([k]) => k.startsWith(ref.path + '/') && k.split('/').length === ref.path.split('/').length + 1)
    .map(([k, v]) => ({ id: k.split('/').at(-1), data: () => structuredClone(v) })) });
  // ההרנס מזייף צמתים בלי API של תקינות טופס ובלי ערך-מחרוזת של input — כרטיס המוצר משתמש בשניהם (כמו ב-new-product-row.test)
  Object.assign(c.node('prod_barcode'), { setCustomValidity() {}, reportValidity() { return true; }, checkValidity() { return true; } });
  for (const id of ['prod_name', 'prod_barcode', 'prod_sku', 'prod_price', 'prod_posPrice', 'prod_creditPrice', 'prod_deposit', 'prod_average', 'prod_billingPackSize', 'prod_boxSize', 'prod_cartonPrice', 'prod_cartonUnits']) {
    const n = c.node(id); let v = '';
    Object.defineProperty(n, 'value', { configurable: true, get: () => v, set: x => { v = x == null ? '' : String(x); } });
  }
  c.run(`todayStr = () => '2026-12-03'; currentView = 'receiving'; mainMode = 'receiving'; receiptDupConfirmed = true; pricingCatsLoaded = true;
    testConfirms = []; showConfirm = (title, message, label, cb) => { testConfirms.push({ title, message, label }); confirmCb = cb; };`);
  c.run(`aiScanDocuments = [{ noteIndex: 0, amount: null, units: null, lines: null, pages: [{ dataUrl: 'data:image/jpeg;base64,UEFQRVI=', orientationConfirmed: true }] }];`);
  await c.run('yotvataStartPaperScan()');
  assert.equal(c.run('receiptPaperScanState'), 'ok', 'התעודה נקראה ואומתה: ' + JSON.stringify(c.run('receiptPaperScanProblems')));
  return { c, cloud };
}
const ROW = 'aiScanResponse.scan.documents[0].rows[2]';
const resolution = c => json(c, `aiResolveInvoiceBarcode(${ROW})`);
const pending = c => json(c, 'priceAuditPendingRows(receiptPriceAudit()).map(r => ({ row: r.rowIndex, kind: priceAuditPendingKind(r), barcode: r.newProduct ? r.newProduct.barcode : null }))');
const auditRow = (c, rowIndex = 2) => json(c, `receiptPriceAudit().rows.find(r => r.documentIndex === 0 && r.rowIndex === ${rowIndex})`);
const cardOf = (c, rowIndex = 2) => c.run(`(() => { const a = receiptPriceAudit(), row = a.rows.find(x => x.documentIndex === 0 && x.rowIndex === ${rowIndex}); return priceAuditActionCardHtml(row, receiptPaperPromoMap(a)); })()`);
const modal = c => ({ target: c.run('prodAfterSaveTarget'), barcode: c.run("$('prod_barcode').value"), locked: c.run("$('prod_barcode').readOnly"),
  name: c.run("$('prod_name').value"), price: c.run("$('prod_price').value") });
async function save(c) { await c.run('saveProd(false)'); await settle(); }
const created = c => c.writes.filter(w => w.op === 'create-if-absent' && String(w.path).includes('products')).map(w => ({ id: w.path.at(-1), name: w.data.name, barcode: w.data.barcode, price: w.data.price }));
function runQueued(r) { let n = 0; while (r.callbacks.length && n++ < 20) r.callbacks.splice(0).forEach(fn => { try { fn(); } catch (e) {} }); }

test('1. המקרה מהשטח: כל הקריאות קראו 7290110576660, שאינו במאגר — "מוצר חדש" עם הברקוד, לא "זה המוצר?" עם דנונה פיסטוק', async () => {
  const { c } = await scanned();
  const res = resolution(c);
  assert.equal(res.product, undefined, 'שום מוצר מהמאגר אינו משויך לשורה');
  assert.equal(res.suggestion.unknownProduct, true);
  assert.equal(res.suggestion.method, 'agreed_unknown_full');
  assert.equal(res.suggestion.barcode, GAMADIM);
  assert.equal(res.suggestion.nameAgreed, false, 'שלוש הקריאות קראו שלושה שמות');
  assert.equal(c.run(`JSON.stringify(priceAuditIdentityCandidate(${ROW}))`), 'null', 'אין "זה המוצר?"');
  assert.deepEqual(pending(c), [{ row: 2, kind: 'new', barcode: GAMADIM }]);
  assert.ok([0, 1, 3, 4, 5].every(i => auditRow(c, i).result === 'match'), 'שאר השורות בתעודה נבדקות כמו קודם');
  const card = strip(cardOf(c));
  // v430: רק הברקוד והשורה — בלי השם שנקרא ובלי הצעות
  assert.match(card, /^מוצר חדש — לא במאגר ברקוד בשורה 7290110576660 בדוק שזה הברקוד שבנייר\. /);
  assert.match(card, /תעודה מס׳ 407300217891/);
  assert.match(card, /הברקוד נכון בנייר כתוב ברקוד אחר$/);
  assert.doesNotMatch(card, /נקרא:|מעדן פאוץ|זה המוצר|דנונה|פיסטוק|4\.40/);
  const html = cardOf(c);
  assert.match(html, /data-role="price-row-barcode-ok" data-doc="0" data-row="2" data-barcode="7290110576660"/);
  assert.doesNotMatch(html, /data-role="price-pick-search"/);
  assert.match(html, /data-role="ai-manual-paper-barcode"/);
  assert.match(html, /dir="ltr">7290110576660</, 'הברקוד מוצג משמאל לימין, כמו בנייר');
  assert.match(strip(c.run('receiptPriceAuditHtml()')), /^נשארה שורה אחת להוספת מוצר חדש /);
});

test('2. "הוסף את המוצר למאגר": הברקוד נעול, המחיר מהשורה, השם ריק; השמירה יוצרת את המוצר ומשייכת את השורה, וזה שורד פתיחה מחדש', async () => {
  const { c } = await scanned();
  c.click('ai-add-unknown-product', '', { doc: '0', row: '2' });
  assert.deepEqual(modal(c), { target: 'ai_manual_new', barcode: GAMADIM, locked: true, name: '', price: '3.9' },
    'אף אחד משלושת השמות שנקראו אינו השם שבנייר — השדה ריק');
  assert.deepEqual(created(c), [], 'שום דבר לא נשמר לפני השמירה');
  c.run("$('prod_name').value = 'גמדים פאוץ בטעם בננה'");
  await save(c);
  assert.deepEqual(created(c), [{ id: 'barcode_' + GAMADIM, name: 'גמדים פאוץ בטעם בננה', barcode: GAMADIM, price: 3.9 }]);
  const res = resolution(c);
  assert.equal(res.product.id, 'barcode_' + GAMADIM);
  assert.equal(res.method, 'user_confirmed');
  const row = json(c, ROW);
  assert.equal(row.barcodeUserConfirmedFromMethod, 'manual_paper_barcode');
  assert.equal(row.barcodeUserEntered, GAMADIM);
  assert.equal(row.barcodeUserConfirmedFromObserved, GAMADIM, 'מה שהקריאות קראו נשמר');
  assert.equal(auditRow(c).productId, 'barcode_' + GAMADIM);
  assert.equal(auditRow(c).result, 'match', 'המחיר נבדק מול המוצר החדש: ₪3.90 בנייר, ₪3.90 במאגר');
  assert.deepEqual(pending(c), [], 'השורה יצאה מהרשימה');
  assert.equal(c.toasts.at(-1), 'המוצר נוסף למאגר ושויך לשורה. בדיקת המחיר עודכנה.');
  assert.equal(c.run('aiManualNewProductContext'), null);
  // הטיוטה שומרת את השיוך: טלפון שפותח את הקליטה מחדש רואה אותו דבר
  const again = runtime('yotvata', { storage: c.storage, handoff: false, data: { products: [...structuredClone(products), { id: 'barcode_' + GAMADIM, name: 'גמדים פאוץ בטעם בננה', barcode: GAMADIM, price: 3.9 }], promos: [], items: [], paper: PAPER_DATA } });
  again.run("todayStr = () => '2026-12-03'");
  assert.equal(auditRow(again).result, 'match');
  assert.deepEqual(pending(again), []);
});

test('3. מוצר אחר במאגר באותו מחיר ועם שם דומה אינו נבחר בשקט — הברקוד שכל הקריאות קראו גובר; כשהקריאות הסכימו על השם, הוא ממולא', async () => {
  // (א) מוצר במאגר שהשם שלו דומה לשם שאחת הקריאות קראה ("מעדן פסק זמן"), באותו מחיר. ב-422 הוא שויך לבד (verified_price_name)
  // והשורה נעלמה מהרשימה כ"תואם" — על מוצר אחר.
  const similar = { id: 'pause-390', name: 'מעדן פסק זמן וניל', barcode: ean13('729000000107'), price: 3.9 };
  const a = (await scanned({ catalog: [...products, similar] })).c;
  assert.equal(resolution(a).product, undefined);
  assert.equal(resolution(a).suggestion.method, 'agreed_unknown_full');
  assert.deepEqual(pending(a), [{ row: 2, kind: 'new', barcode: GAMADIM }]);
  // (ב) הקריאות הסכימו על השם — "גמדים פאוץ בטעם בננה". ב-422 נבחר לבד "גמדים לדרך תפוח בננה" (אותו מחיר, "גמדים" ו"בננה"),
  // מוצר אחר עם ברקוד אחר. עכשיו: מוצר חדש, והשם שנקרא בכרטיס ובחלון.
  const named = 'גמדים פאוץ בטעם בננה';
  const b = (await scanned({ paper: slip(fieldRow({ names: [named, named, named] })) })).c;
  assert.equal(resolution(b).product, undefined);
  assert.equal(resolution(b).suggestion.nameAgreed, true);
  assert.deepEqual(pending(b), [{ row: 2, kind: 'new', barcode: GAMADIM }]);
  const card = strip(cardOf(b));
  assert.match(card, /^מוצר חדש — לא במאגר ברקוד בשורה 7290110576660 /);
  await b.click('price-row-barcode-ok', '', { doc: '0', row: '2', barcode: GAMADIM }); await Promise.resolve();
  assert.deepEqual(modal(b), { target: 'ai_manual_new', barcode: GAMADIM, locked: true, name: named, price: '3.9' });
});

test('4. "המוצר כבר במאגר — בחר אותו" משייך מוצר קיים; הקלדת ברקוד אחר מהנייר — מוצר חדש עם הברקוד שהוקלד, בלי שם שלא נקרא', async () => {
  const { c } = await scanned();
  const results = () => strip(c.node('pricePickResults').innerHTML);
  const search = q => { c.node('pricePickSearch').value = q; c.node('pricePickSearch').oninput(); return results(); };
  const choose = id => c.node('pricePickResults').onclick({ target: { closest: () => ({ dataset: { pickId: id } }) } });
  c.click('price-pick-search', undefined, { doc: '0', row: '2' });
  assert.equal(json(c, 'pricePickState && [pricePickState.documentIndex, pricePickState.rowIndex].join()'), '0,2');
  assert.match(search('גמדים לדרך'), /^גמדים לדרך תפוח בננה /);
  choose('barcode_7290110558741');
  assert.match(strip(c.node('pricePickBody').innerHTML), / זה המוצר שמופיע בשורה\? גמדים לדרך תפוח בננה 7290110558741 · במאגר ₪3\.90 /, 'אישור לפני השיוך');
  assert.equal(c.run(`${ROW}.barcodeMatchMethod`), 'suggested_name_multiple', 'עוד לא שויך');
  c.node('pricePickConfirm').onclick(); runQueued(c);
  assert.equal(c.run('pricePickState'), null);
  assert.equal(resolution(c).product.id, 'barcode_7290110558741');
  assert.equal(json(c, ROW).barcodeUserConfirmedFromMethod, 'manual_catalog_pick');
  assert.equal(auditRow(c).result, 'match');
  assert.deepEqual(pending(c), []);
  assert.deepEqual(created(c), [], 'שום מוצר לא נוסף');
  // הקלדת ברקוד אחר מהנייר (הכפתור השלישי) — שאלה אחת, ואז חלון "מוצר חדש" עם הברקוד שהוקלד; השם אינו ממולא, כי הקריאות לא הסכימו עליו
  const d = (await scanned()).c;
  const typed = ean13('729011057667');
  d.run(`showInputModal = async () => '${typed}'`);
  assert.equal(await d.run('aiEnterPrintedBarcode(0, 2)'), true);
  assert.equal(json(d, 'testConfirms.at(-1)').title, 'מוצר חדש?');
  assert.match(json(d, 'testConfirms.at(-1)').message, /טעית בספרה\? בטל והקלד שוב/);
  d.run('confirmCb()');
  assert.deepEqual(modal(d), { target: 'ai_manual_new', barcode: typed, locked: true, name: '', price: '3.9' });
  d.run("$('prod_name').value = 'גמדים פאוץ בטעם תות'");
  await save(d);
  assert.equal(resolution(d).product.id, 'barcode_' + typed);
  assert.equal(json(d, ROW).barcodeUserEntered, typed);
});

// כל המקרים כאן מתנהגים בדיוק כמו ב-422 (הבדיקה עוברת גם עליה).
test('5. מה שלא השתנה: קריאות שלא הסכימו, פחות משתי קריאות, סיומת, ספרת ביקורת, סתירה בקריאה החוזרת, ברקוד שכבר במאגר, שורה שאושרה', async () => {
  const other = ean13('729011057667');
  const cases = {
    'קריאה אחת קראה ברקוד אחר': row => { row.modelVerification.readings[2].values.barcode = other; },
    'רק קריאת ההכרעה': row => { row.modelVerification.readings = row.modelVerification.readings.filter(r => r.read === 2); },
    'קריאה 4 (read 3) אינה מכריעה זהות': row => { row.modelVerification.readings = [row.modelVerification.readings[0], { ...row.modelVerification.readings[2], read: 3 }]; },
    'אותה קריאה פעמיים': row => { row.modelVerification.readings[2].read = 0; },
    'אחת הקריאות קראה סיומת': row => { row.modelVerification.readings[1].values.barcodeReadType = 'suffix'; },
    'בשורה נקראה סיומת': row => { row.barcodeReadType = 'suffix'; row.modelVerification.evidence.barcodeReadType = 'suffix'; },
    'ספרת ביקורת שגויה': row => { const bad = GAMADIM.slice(0, 12) + '1'; row.barcodeObserved = bad; row.modelVerification.readings.forEach(r => { r.values.barcode = bad; }); },
    'סתירה בקריאה החוזרת': row => { row.barcodeRetryConflict = true; },
    'הקריאה הראשונה של השירות קראה ברקוד אחר': row => { row.barcodeInitialObserved = other; },
    'הברקוד של השורה שונה ממה שהקריאות קראו': row => { row.barcodeObserved = other; },
    'השירות פתר את השורה לספרות אחרות': row => { row.barcode = DANONE.barcode; row.modelVerification.evidence.barcode = DANONE.barcode; }
  };
  for (const [label, change] of Object.entries(cases)) {
    const { c } = await scanned({ paper: withRow(change) });
    const res = resolution(c);
    assert.notEqual(res.suggestion && res.suggestion.method, 'agreed_unknown_full', label);
    assert.equal(res.suggestion && res.suggestion.product && res.suggestion.product.id, DANONE.id, label + ': כמו ב-422, "זה המוצר?"');
    assert.deepEqual(pending(c), [{ row: 2, kind: 'choose', barcode: null }], label);
  }
  // הברקוד כבר במאגר — השורה משויכת לבד למוצר שלו, כמו קודם
  const known = { id: 'gamadim-pouch', name: 'גמדים פאוץ בננה', barcode: GAMADIM, price: 3.9 };
  const k = (await scanned({ catalog: [...products, known] })).c;
  assert.equal(resolution(k).product.id, 'gamadim-pouch');
  assert.equal(auditRow(k).result, 'match');
  assert.deepEqual(pending(k), []);
  // שורה שכבר אושרה (המשתמש בחר מוצר) — הבחירה שלו נשארת
  const u = (await scanned()).c;
  u.run(`aiApplyCatalogPick(${ROW}, '7290110558741', 'barcode_7290110558741')`);
  assert.equal(resolution(u).product.id, 'barcode_7290110558741');
  assert.deepEqual(pending(u), []);
});

// ===== השער (419) וקליטה פתוחה מהטלפון =====
const flush = async () => { for (let i = 0; i < 40; i++) await new Promise(res => setImmediate(res)); };
async function reading(paper) {
  const cloud = fakeCloud();
  const c = runtime('yotvata', { cloud, data: { products: structuredClone(products), promos: [], items: [], paper: PAPER_DATA } });
  await cloud.tick();
  const original = c.context.fetch;
  c.scanCalls = 0;
  c.context.fetch = async (url, options) => {
    if (!String(url).endsWith('/scan')) return original(url, options);
    c.scanCalls++;
    const body = JSON.stringify({ ok: true, serviceVersion: 160, model: 'fixture', requestId: 'gate', scan: { warnings: [], documents: [structuredClone(paper)] } });
    return { ok: true, status: 200, text: async () => body, json: async () => JSON.parse(body) };
  };
  c.run(`todayStr = () => '2026-12-03'; currentView = 'receiving'; mainMode = 'receiving'; receiptDupConfirmed = true;
    testConfirms = []; showConfirm = (title, message, label, cb) => testConfirms.push({ title, message, label, cb });
    window.BarcodeDetector = class { detect() { return Promise.resolve([]); } };
    navigator.mediaDevices = { getUserMedia: async () => ({ getTracks: () => [], getVideoTracks: () => [] }) };
    $('scanVideo').play = async () => {};
    aiScanDocuments = [{ noteIndex: 0, amount: null, units: null, lines: null, pages: [{ dataUrl: 'data:image/jpeg;base64,UEFQRVI0UA0', orientationConfirmed: true }] }]; renderReceiving();`);
  await c.run(`yotvataStartPaperScan({ manualQuantities: true, intent: 'lines' })`);
  await flush(); runQueued(c);
  return c;
}
const gateRows = c => json(c, '(() => { const g = receiptPaperGate(); return g && g.rows.map(r => r.documentIndex + ":" + r.rowIndex + ":" + (r.newProduct ? "new" : r.capability)); })()');

test('6. השער (419): "בשורה הזאת יש מוצר שעוד לא קיים במאגר"; קליטה פתוחה נפתחת מחדש מהקריאה השמורה, בלי סריקה חוזרת', async () => {
  const c = await reading(slip());
  assert.equal(c.run('receiptPaperScanState'), 'ok');
  assert.deepEqual(gateRows(c), ['0:2:new']);
  const text = strip(c.node('app').innerHTML);
  assert.match(text, /התעודה נקראה · 6 שורות · 64 יח׳ צריך רק לאשר שורה אחת — ואז ממשיכים לקלוט בשורה הזאת יש מוצר שעוד לא קיים במאגר\. הוא כאן למטה: מוסיפים אותו פעם אחת, והשורה תשויך אליו לבד\. מיד אחרי זה הבדיקה שורה-שורה נפתחת לבד/);
  assert.doesNotMatch(text, /לא הייתה בטוחה במה שכתוב בתעודה/);
  // שורה שבאמת לא ודאית (הקריאות לא הסכימו על הברקוד) — ההסבר כמו קודם
  const doubt = await reading(withRow(row => { row.modelVerification.readings[2].values.barcode = ean13('729011057667'); }));
  assert.match(strip(doubt.node('app').innerHTML), /בשורה הזאת האפליקציה לא הייתה בטוחה במה שכתוב בתעודה\. היא כאן למטה: בוחרים את המוצר, או מאשרים שהמספרים נכונים\./);
  // הטלפון נסגר ונפתח: הקליטה חוזרת מהטיוטה, עם הקריאה השמורה — והשורה היא "מוצר חדש" גם שם
  const again = runtime('yotvata', { storage: c.storage, handoff: false, data: { products: structuredClone(products), promos: [], items: [], paper: PAPER_DATA } });
  again.run(`todayStr = () => '2026-12-03'; currentView = 'receiving'; mainMode = 'receiving'; restoreReceiptDraft();`);
  assert.equal(again.run('aiScanFromDraft'), true);
  assert.deepEqual(gateRows(again), ['0:2:new']);
  assert.deepEqual(pending(again), [{ row: 2, kind: 'new', barcode: GAMADIM }]);
  assert.equal(again.requests.filter(r => r.url.endsWith('/scan')).length, 0, 'בלי סריקה חוזרת');
  assert.equal(c.scanCalls, 1);
});

test('7. הגרסה עלתה ל-434, כולל הכותרת וה-service worker', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /const APP_VERSION = '434'/);
  assert.match(html, /<title>הזמנות יטבתה - v434 מוצרים בשלט מאוחד<\/title>/);
  assert.match(html, /id="verBadge"[^>]*>v434 מוצרים בשלט מאוחד</);
  assert.match(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /yotvata-v434/);
});
