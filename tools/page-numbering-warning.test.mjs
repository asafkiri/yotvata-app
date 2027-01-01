// v422 — מספור העמודים שמודפס על הנייר אינו עמוד חסר. בעל העסק, 3.12.2026 (גיבוי החנות, תעודות 9074060632 ו-407300217891): "למה זה
// לא קרה את התעודה וזה מראה לי החלטה על 22 מוצרים?". שתי התעודות נקראו ונסגרו, אבל הקריאה של 9074060632 (שני עמודים, ובתחתיתם
// "דף 1 מתוך 3" ו"דף 2 מתוך 3") הוסיפה "ייתכן שחסר עמוד מודפס שלישי", וכל 22 השורות של הקליטה נעשו "הפענוח חלקי או חסר עמוד/מסמך",
// בלי כפתור אישור; השער (v419) עצר על "צריך רק לאשר 22 שורות". הנתונים כאן מומצאים (אותו מבנה); הקליטה מהגיבוי עצמה שוחזרה בכלי
// מקומי שאינו במאגר: ב-421 — 21 שורות "חלקי" ושורה אחת לבחירת מוצר; ב-422 — 21 שורות תואמות, והשורה האחת.
// מה שנבדק:
//  1. המקרה מהשטח: "דף 1 מתוך 3 ... ייתכן שחסר עמוד" על נייר שנסגר (סכום, יחידות, מונה שורות מודפס) — לא חוסם; כל השורות נבדקות.
//  2. שתי תעודות: הראשונה עם המספור, השנייה נקייה — אף אחת אינה "חלקית".
//  3. הניסוחים של המספור מהגיבוי (חמש תעודות משלוח קודמות), ובאנגלית — אף אחד אינו חוסם נייר שנסגר.
//  4. מה שנשאר חוסם: נייר שאינו נסגר (סכום, יחידות, מונה שורות, עמודים), מונה שורות שלא הודפס, דגל partial/incomplete,
//     מספור שאינו גדול ממספר הצילומים, ואזהרת עמוד חסר שאינה נשענת על המספור.
//  5. אזהרה כללית של הסריקה (לא של תעודה): לא חוסמת רק כשכל תעודה בקליטה מוכיחה את שורותיה.
//  6. השער (v419), כמו בשטח: התחילו בדיקה שורה-שורה וסרקו מוצר בזמן הקריאה — שורה אחת לאישור (המוצר שלא זוהה) במקום כל השורות;
//     ואחריה הרשימה נפתחת לבד עם מה שנסרק.
//  7. קליטה פתוחה שנשמרה בטלפון נפתחת מחדש מהקריאה השמורה — בלי סריקה חוזרת — ורק השורה האמיתית נשארת.
//  8. הגרסה.
// הרצה: node --test tools/page-numbering-warning.test.mjs
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime, fakeCloud } from './receipt-scan-harness.mjs';

const FIELD_WARNING = 'בתחתית העמודים מודפס "דף 1 מתוך 3" ו-"דף 2 מתוך 3", אך סופקו רק שתי תמונות; ייתכן שחסר עמוד מודפס שלישי.';
const products = [
  { id: 'milk', name: 'חלב 3% בקרטון 1 ליטר', code: '8', sku: '351247', barcode: '7290000000008', price: 5 },
  { id: 'cottage', name: 'קוטג׳ 5% 250 גרם', code: '15', sku: '216962', barcode: '7290011194246', price: 5.1 },
  { id: 'yogurt', name: 'יוגורט טבעי 150 גרם', code: '22', sku: '210184', barcode: '7290000000022', price: 3 },
  { id: 'cream', name: 'שמנת חמוצה 15% 200 מ״ל', code: '39', sku: '217122', barcode: '7290000000039', price: 2 },
  { id: 'soy', name: 'משקה סויה 500 מ״ל', code: '46', sku: '372481', barcode: '7290000000046', price: 6 },
  { id: 'hummus', name: 'חומוס עם טחינה 400 גרם', code: '53', sku: '312811', barcode: '7290000000053', price: 8.06 }
];
const r2 = n => Math.round(n * 100) / 100;
// תעודה כפי ששירות הסריקה מחזיר אותה: השורות מתחלקות על pageCount עמודים, והסיכום (סכום, יחידות, מונה שורות) מודפס ונסגר
function paper(spec, number, pageCount = 1, warnings = []) {
  const per = Math.ceil(spec.length / pageCount);
  const rows = spec.map(([id, q], i) => { const p = products.find(x => x.id === id);
    return { section: 'items', code: p.code, itemCode: p.code, supplierItemCode: p.sku, description: p.name, barcode: p.barcode, barcodeObserved: p.barcode, barcodeReadType: 'full', barcodeMatchMethod: 'exact_full',
      sourcePage: Math.floor(i / per) + 1, lineNumber: i + 1, quantity: q, unitPriceExVat: p.price, grossLineTotalExVat: r2(q * p.price), lineTotalExVat: r2(q * p.price), lineDiscountExVat: 0, confidence: .99 }; });
  const gross = r2(rows.reduce((n, r) => n + r.lineTotalExVat, 0)), units = spec.reduce((n, s) => n + s[1], 0);
  return { noteIndex: 0, docDate: '2026-12-03', docNumber: number, invoiceNumber: number, docType: 'delivery', pageCount, rows, confidence: .99,
    subtotalExVat: gross, netToChargeExVat: gross, totalUnits: units, printedUnits: units, itemsPrintedLines: spec.length, printedLines: spec.length,
    itemsSectionTotalExVat: gross, promoDiscountExVat: 0, documentDiscountExVat: null, warnings: [...warnings] };
}
// שורה שהקריאות לא זיהו: השם קטוע והברקוד שנקרא אינו של אף מוצר — כמו "מעדן פאוץ ונ" בתעודה 407300217891
function unknownRow(doc, index) {
  doc.rows[index] = { ...doc.rows[index], code: null, itemCode: null, supplierItemCode: null, barcode: null, barcodeObserved: '7290110576660', barcodeReadType: 'full',
    barcodeMatchMethod: 'unresolved', description: 'מעדן פאוץ ונ' };
  return doc;
}
// תעודת המשלוח מהשטח: שני עמודים, המספור המודפס והאזהרה; ותעודת הספק השנייה
const DELIVERY = (warnings = [FIELD_WARNING]) => paper([['milk', 12], ['cottage', 6], ['yogurt', 24], ['soy', 6]], '9074060632', 2, warnings);
const SECOND = () => paper([['cream', 20], ['hummus', 6]], '407300217891');

const json = (c, e) => JSON.parse(c.run('JSON.stringify(' + e + ')'));
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const report = c => json(c, `(() => { const a = receiptPriceAudit(); return { complete: a.complete, docs: a.documents.map(d => d.complete),
  rows: a.rows.map(r => ({ doc: r.documentIndex, capability: r.capability, result: r.result, reason: r.reason })) }; })()`);
const pending = c => json(c, 'priceAuditPendingRows(receiptPriceAudit()).map(r => r.documentIndex + ":" + r.rowIndex + ":" + r.capability)');

// הקריאה השמורה של קליטה, כמו בטיוטה שבטלפון (בלי צילומים בזיכרון): restoreDraftScan מעמיד כל תעודה עם מספר העמודים שצולמו
function restored(docs, { scanWarnings = [], pages } = {}) {
  docs = docs.map((d, i) => ({ ...structuredClone(d), noteIndex: i }));
  docs.forEach(d => { d.__pricePaper = structuredClone(d); });
  const saved = { ok: true, serviceVersion: 153, model: 'fixture', requestId: 'fixture', scan: { warnings: scanWarnings, documents: docs },
    docInputs: docs.map((d, i) => ({ amount: d.subtotalExVat, units: d.printedUnits, pageCount: pages ? pages[i] : d.pageCount })) };
  const c = runtime('yotvata', { data: { products: structuredClone(products), promos: [], items: [], paper: { ok: true, scan: { warnings: [], documents: [] } } }, handoff: false });
  c.context.savedReading = saved;
  c.run(`todayStr = () => '2026-12-03'; receiptOpened = true; receiptEntryMode = 'photo'; restoreDraftScan(savedReading); receiptPaperScanState = 'ok'; scanPurpose = 'receiving'; saveReceiptDraft();`);
  return c;
}

test('1. המקרה מהשטח: "דף 1 מתוך 3 ... ייתכן שחסר עמוד" על נייר שנסגר — לא עמוד חסר; כל השורות נבדקות', () => {
  const c = restored([DELIVERY()]);
  assert.equal(c.run(`priceAuditIncompleteDocumentWarning(${JSON.stringify(FIELD_WARNING)})`), true, 'המיון של האזהרה לא השתנה — היא עדיין "עמוד חסר"');
  assert.equal(c.run('yotvataPaperCheck(priceAuditSource(aiScanResponse.scan.documents[0]), 2).ok'), true, 'הנייר נסגר');
  const a = report(c);
  assert.equal(a.complete, true);
  assert.deepEqual(a.docs, [true]);
  assert.equal(a.rows.length, 4);
  assert.ok(a.rows.every(r => r.capability === 'checkable' && r.result === 'match'), JSON.stringify(a.rows));
  assert.deepEqual(pending(c), []);
  const html = c.run('receiptPriceAuditHtml()');
  assert.match(strip(html), /המחירים תואמים ✓ · 4 שורות/);
  assert.doesNotMatch(html, /הקריאה חלקית או שחסר עמוד|צריך להשלים את הבדיקה|data-role="paper-row-edit"/);
  assert.deepEqual(json(c, 'aiScanResponse.scan.documents[0].__pricePaper.warnings'), [FIELD_WARNING], 'האזהרה עצמה נשמרת כמו שנקראה');
  assert.equal(c.requests.length, 0, 'בלי סריקה');
});

test('2. שתי תעודות: האזהרה בראשונה אינה הופכת אף אחת מהן ל"חלקית"', () => {
  const c = restored([DELIVERY(), SECOND()]);
  const a = report(c);
  assert.equal(a.complete, true);
  assert.deepEqual(a.docs, [true, true]);
  assert.equal(a.rows.length, 6);
  assert.ok(a.rows.every(r => r.capability === 'checkable' && r.result === 'match'));
  assert.deepEqual(pending(c), []);
});

test('3. הניסוחים של המספור מתעודות המשלוח שבגיבוי, ובאנגלית — אף אחד אינו חוסם נייר שנסגר', () => {
  const phrasings = [
    FIELD_WARNING,
    'המסמך המודפס מסומן "דף 1 מתוך 3" ו"דף 2 מתוך 3", אך סופקו רק 2 תמונות. סיכום הטבלה המודפס מציין 4 שורות.',
    'על הנייר מודפסים מספרי עמודים 1 מתוך 4 ו־2 מתוך 4, אך בקלט סופקו שני עמודים בלבד.',
    'בתמונות שסופקו מופיעים דפים 1–2 מתוך 4 כפי שמודפס בכותרת התחתונה.',
    'על גבי הנייר מודפסים העמודים 1 מתוך 4 ו־2 מתוך 4, אך סיכום הטבלה המודפס מציין 4 שורות.',
    'דפים 1–2 מתוך 4 צולמו; חסרים עמודים 3–4.',
    'חסר דף 3 מתוך 3.',
    'The printed footer reads page 2 of 3; page 3 is missing from the images.',
    'Pages 1-2 of 4 were provided; missing pages 3-4.'
  ];
  for (const warning of phrasings) {
    const c = restored([DELIVERY([warning])]);
    assert.equal(report(c).complete, true, warning);
    assert.deepEqual(pending(c), [], warning);
  }
});

test('4. מה שנשאר חוסם: נייר שאינו נסגר, מונה שורות שלא הודפס, דגלים, מספור שאינו מעבר לצילומים, ועמוד חסר בלי מספור', () => {
  const blocked = (label, docs, opts) => {
    const c = restored(docs, opts);
    const a = report(c);
    assert.equal(a.complete, false, label);
    assert.ok(a.rows.some(r => r.capability !== 'checkable'), label);
    assert.ok(pending(c).length > 0, label);
    assert.doesNotMatch(c.run('receiptPriceAuditHtml()'), /המחירים תואמים ✓/, label);
  };
  const changed = change => { const d = DELIVERY(); change(d); return d; };
  blocked('סכום הנטו אינו נסגר', [changed(d => { d.subtotalExVat = r2(d.subtotalExVat + 1); })]);
  blocked('סך היחידות אינו נסגר', [changed(d => { d.printedUnits += 1; })]);
  blocked('מונה השורות אינו תואם', [changed(d => { d.printedLines += 1; })]);
  blocked('מונה השורות לא הודפס', [changed(d => { d.printedLines = null; })]);
  blocked('מספר העמודים שנקראו אינו מספר הצילומים', [DELIVERY()], { pages: [3] });
  blocked('שורה מעמוד שלא צולם', [changed(d => { d.rows[3].sourcePage = 3; })]);
  blocked('partial', [changed(d => { d.partial = true; })]);
  blocked('incomplete', [changed(d => { d.incomplete = true; })]);
  blocked('המספור אינו גדול ממספר הצילומים', [DELIVERY(['מודפס "דף 2 מתוך 2" — חסר עמוד בתעודה.'])]);
  for (const warning of ['Missing page 2', 'Page 2 is missing', 'חסר עמוד בתעודה', 'חסר דף אחרון', 'Partial document', 'Incomplete scan'])
    blocked('עמוד חסר בלי מספור: ' + warning, [DELIVERY([warning])]);
  // אותה אזהרה בתעודה אחת חוסמת את כל הקליטה, כמו עד היום, כשהנייר שלה אינו מוכיח את שורותיו
  blocked('שתי תעודות, הראשונה אינה נסגרת', [changed(d => { d.printedUnits += 1; }), SECOND()]);
});

test('5. אזהרה כללית של הסריקה: אינה חוסמת רק כשכל תעודה בקליטה מוכיחה את שורותיה', () => {
  const open = restored([DELIVERY([]), SECOND()], { scanWarnings: [FIELD_WARNING] });
  assert.equal(report(open).complete, true);
  assert.deepEqual(pending(open), []);
  const second = SECOND(); second.printedLines = null;
  const closed = restored([DELIVERY([]), second], { scanWarnings: [FIELD_WARNING] });
  assert.equal(report(closed).complete, false, 'תעודה שאין בה מונה שורות מודפס — האזהרה עשויה להיות שלה');
  const bare = restored([DELIVERY([]), SECOND()], { scanWarnings: ['Missing page 2'] });
  assert.equal(report(bare).complete, false, 'עמוד חסר בלי מספור — חוסם כמו עד היום');
});

// ===== השער, דרך הקריאה עצמה — כמו ב-paper-gate.test.mjs =====
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise(res => setImmediate(res)); };
function runQueued(r) { let n = 0; while (r.callbacks.length && n++ < 20) r.callbacks.splice(0).forEach(fn => { try { fn(); } catch (e) {} }); }
const inputs = papers => JSON.stringify(papers.map((p, i) => ({ noteIndex: i, amount: null, units: null, lines: null,
  pages: Array.from({ length: p.pageCount }, (_, j) => ({ dataUrl: 'data:image/jpeg;base64,UEFQRVI' + i + 'UA' + j, orientationConfirmed: true })) })));
async function reading(papers) {
  const cloud = fakeCloud();
  const c = runtime('yotvata', { cloud, data: { products: structuredClone(products), promos: [], items: [], paper: { ok: true, serviceVersion: 160, scan: { warnings: [], documents: [] } } } });
  await cloud.tick();
  const original = c.context.fetch;
  let release, gate = new Promise(res => release = res);
  c.scanCalls = 0;
  c.context.fetch = async (url, options) => {
    if (!String(url).endsWith('/scan')) return original(url, options);
    c.scanCalls++;
    await gate;
    const sent = options?.body || '', index = papers.findIndex((p, i) => sent.includes('UEFQRVI' + i + 'UA'));
    const body = JSON.stringify({ ok: true, serviceVersion: 160, model: 'fixture', requestId: 'p' + index, scan: { warnings: [], documents: papers[index] ? [structuredClone(papers[index])] : [] } });
    return { ok: true, status: 200, text: async () => body, json: async () => JSON.parse(body) };
  };
  c.run(`todayStr = () => '2026-12-03'; currentView = 'receiving'; mainMode = 'receiving'; receiptDupConfirmed = true;
    testConfirms = []; showConfirm = (title, message, label, cb) => testConfirms.push({ title, message, label, cb });
    globalThis.buzzes = []; navigator.vibrate = ms => buzzes.push(ms);
    window.BarcodeDetector = class { detect() { return Promise.resolve([]); } };
    navigator.mediaDevices = { getUserMedia: async () => ({ getTracks: () => [], getVideoTracks: () => [] }) };
    $('scanVideo').play = async () => {};
    aiScanDocuments = ${inputs(papers)}; renderReceiving();`);
  const started = c.run(`yotvataStartPaperScan({ manualQuantities: true, intent: 'lines' })`);
  await settle();
  assert.equal(c.run('receiptPaperScanState'), 'running');
  c.release = async () => { release(); await started; await settle(); runQueued(c); };
  return c;
}
const cardClick = (r, dataset) => r.run(`receiptLineScanCardClick({ target: { closest: () => ({ dataset: ${JSON.stringify(dataset)} }) } })`);
const cardType = (r, value) => r.run(`receiptLineScanCardInput({ target: { dataset: { scanGot: '' }, value: ${JSON.stringify(value)} } })`);
async function scanQty(r, code, qty) {
  r.events.get('receiptLineScan:click')(); await settle();
  r.run('lastScanTime = 0'); r.run(`onScanned(${JSON.stringify(code)})`);
  cardType(r, String(qty)); cardClick(r, { scanSave: '' });
}
const modalOpen = r => r.run(`!$('receiptQuantityModal').classList.contains('hidden')`);
const review = r => json(r, 'receiptQuantityReview');
const marks = r => review(r).docs.map(d => d.lines.map(l => l.productId + ':' + l.mark + (l.got ? ':' + l.got : '')).join(','));
const unescape = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function tap(r, html, role) {
  const tag = html.match(new RegExp('<button[^>]*data-role="' + role + '"[^>]*>'));
  assert.ok(tag, 'אין כפתור ' + role + ' בכרטיס');
  const data = {}; for (const m of tag[0].matchAll(/data-([a-z-]+)="([^"]*)"/g)) data[m[1].replace(/-([a-z])/g, (x, ch) => ch.toUpperCase())] = unescape(m[2]);
  return r.click(role, data.id, data);
}
const cardOf = (r, doc, rowIndex) => r.run(`(() => { const a = receiptPriceAudit(), row = a.rows.find(x => x.documentIndex === ${doc} && x.rowIndex === ${rowIndex}); return priceAuditActionCardHtml(row, receiptPaperPromoMap(a)); })()`);

test('6. השער, כמו בשטח: שורה אחת לאישור — המוצר שלא זוהה — במקום כל השורות; ואחריה הרשימה נפתחת לבד עם מה שנסרק', async () => {
  const c = await reading([DELIVERY(), unknownRow(SECOND(), 0)]);
  await scanQty(c, '7290000000022', 24);
  await c.release();
  assert.equal(c.run('receiptPaperScanState'), 'ok');
  const gate = json(c, '(() => { const g = receiptPaperGate(); return g && g.rows.map(r => r.documentIndex + ":" + r.rowIndex + ":" + r.capability); })()');
  assert.deepEqual(gate, ['1:0:unidentified'], 'רק השורה שהמוצר שלה לא זוהה');
  const text = strip(c.node('app').innerHTML);
  assert.match(text, /2 התעודות נקראו · 6 שורות · 74 יח׳ צריך רק לאשר שורה אחת — ואז ממשיכים לקלוט/);
  assert.doesNotMatch(text, /הקריאה חלקית או שחסר עמוד/);
  assert.equal(c.toasts.at(-1), 'התעודות נקראו. צריך רק לאשר שורה אחת — ואז ממשיכים לקלוט.');
  // v430: מקלידים את הברקוד מהנייר — והרשימה שורה-שורה נפתחת לבד, עם היוגורט שנסרק בזמן הקריאה
  assert.match(cardOf(c, 1, 0), /data-role="ai-manual-paper-barcode"/);
  c.run("showInputModal = async () => '7290000000039'; showConfirm = (a, b, label, fn) => fn()");
  await c.run('aiEnterPrintedBarcode(1, 0)'); runQueued(c);
  assert.equal(c.run('receiptPaperGate()'), null, 'אין עוד מה לאשר');
  assert.equal(modalOpen(c), true, 'הרשימה נפתחה לבד');
  assert.deepEqual(marks(c), ['milk:,cottage:,yogurt:ok,soy:', 'cream:,hummus:'], 'מה שנסרק מסומן בשורה שלו');
});

test('7. קליטה פתוחה שנשמרה בטלפון נפתחת מחדש מהקריאה השמורה — בלי סריקה חוזרת — ורק השורה האמיתית נשארת', async () => {
  const c = await reading([DELIVERY(), unknownRow(SECOND(), 0)]);
  await scanQty(c, '7290000000022', 24);
  await c.release();
  const scans = c.scanCalls;
  const again = runtime('yotvata', { storage: c.storage, handoff: false, data: { products: structuredClone(products), promos: [], items: [], paper: { ok: true, scan: { warnings: [], documents: [] } } } });
  again.run(`todayStr = () => '2026-12-03'; currentView = 'receiving'; mainMode = 'receiving'; restoreReceiptDraft();`);
  assert.equal(again.run('aiScanFromDraft'), true);
  assert.deepEqual(json(again, '(() => { const g = receiptPaperGate(); return g && g.rows.map(r => r.documentIndex + ":" + r.rowIndex + ":" + r.capability); })()'), ['1:0:unidentified']);
  assert.deepEqual(json(again, 'receiptList.map(l => l.productId + " " + l.qty)'), ['yogurt 24'], 'מה שנסרק נשמר');
  assert.equal(again.requests.filter(r => r.url.endsWith('/scan')).length, 0, 'בלי סריקה חוזרת');
  assert.equal(scans, 2, 'שתי סריקות, אחת לכל תעודה — רק בקליטה המקורית');
});

test('8. הגרסה עלתה ל-434, כולל הכותרת וה-service worker', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /const APP_VERSION = '434'/);
  assert.match(html, /<title>הזמנות יטבתה - v434 מוצרים בשלט מאוחד<\/title>/);
  assert.match(html, /id="verBadge"[^>]*>v434 מוצרים בשלט מאוחד</);
  assert.match(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /yotvata-v434/);
});
