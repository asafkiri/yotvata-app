// v426: הבאנר הכתום של זיכוי מבצע שמחכה. בעל העסק ביקש ללחוץ על הבאנר עצמו ולומר
// שהזיכוי הגיע, ולמחוק את "אימות מרכזת ספק" לגמרי. הבדיקות מקבעות: כל זיכוי בבאנר הוא
// כפתור "הגיע" עם אותו חלון סכום כמו בכרטיס התעודה; אחרי השמירה הזיכוי יוצא מהבאנר
// (זיכוי חלקי נשאר עם מה שנשאר); אותו כפתור בבאנר הכחול של זיכוי שהועבר לחודש; ובדוח
// לתשלום אין יותר שדה מרכזת, כפתור "השווה" או הפניה אליהם.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runtime } from './receipt-scan-harness.mjs';

const at = s => new Date(s).getTime();
const receipt = (id, day, claim) => ({ id, date: day, timestamp: at(day + 'T09:00:00'),
  noteTotalInc: 100, totalExVat: 100, items: [], supplierCreditClaim: claim });
const banana = () => receipt('rc-banana', '2026-11-10', { status: 'open', amount: 7.97,
  items: [{ name: 'משקה ליטר בננה' }], createdAt: at('2026-11-10T09:00:00') });
const choco = () => receipt('rc-choco', '2026-11-12', { status: 'open', amount: 4.5,
  items: [{ name: 'שוקו יטבתה', expectedDiscount: 4.5 }], createdAt: at('2026-11-12T09:00:00') });
const deferred = () => receipt('rc-october', '2026-10-20', { status: 'deferred', amount: 3.2, dueMonth: '2026-11',
  items: [{ name: 'יוגורט' }], deferredAt: at('2026-10-31T09:00:00'), deferCount: 1 });

function setup(recs) {
  const c = runtime('yotvata', { handoff: false });
  c.context.testRecs = recs;
  c.run('receipts = testRecs; returns = []; promos = []; promoArchive = []; VAT = 0.18;');
  return c;
}
const banner = c => c.run('supplierCreditWarningHtml(receipts)');
const buttons = html => [...html.matchAll(/data-role="rc-credit-verify" data-id="([^"]+)"/g)].map(m => m[1]);
const settle = async () => { for (let i = 0; i < 10; i++) await new Promise(r => setImmediate(r)); };
// "הגיע" בבאנר → חלון הסכום → שמירה; הכתיבה מוחלת כמו שהמאזין של הענן מחיל אותה.
async function arrived(c, id, amount) {
  c.click('rc-credit-verify', id);
  const modal = c.node('new-div').innerHTML;
  c.node('inpMField').value = amount;
  c.node('inpMOk').onclick();
  await settle();
  const write = c.writes.at(-1);
  c.context.lastWrite = write;
  c.run(`Object.assign(receipts.find(r => r.id === '${id}'), lastWrite.data)`);
  return { modal, write };
}

test('הבאנר הכתום: כותרת קצרה, הסכום, ושורה עם "הגיע" לכל זיכוי שמחכה', () => {
  const c = setup([banana(), choco()]);
  const html = banner(c);
  assert.match(html, /ממתין לזיכוי מבצע<\/div>/);
  assert.match(html, /text-2xl mt-1">₪12\.47</);
  assert.match(html, /כבר הורד מהתשלום/);
  assert.deepEqual(buttons(html), ['rc-banana', 'rc-choco']);
  assert.match(html, /משקה ליטר בננה<\/span><span class="block text-xs font-bold text-white\/90">10\.11 · ₪7\.97</);
  assert.match(html, /שוקו יטבתה<\/span><span class="block text-xs font-bold text-white\/90">12\.11 · ₪4\.50</);
  assert.equal((html.match(/> הגיע<\/span>/g) || []).length, 2);
  // המלל הארוך ירד
  assert.doesNotMatch(html, /הופחת מחישוב התשלום|לא אומת מול|יש פער לטיפול|מרכזת/);
  // בלי זיכוי שמחכה — אין באנר
  assert.equal(setup([deferred()]).run('supplierCreditWarningHtml(receipts)'), '');
});

test('לחיצה על "הגיע" בבאנר: חלון סכום אחד עם הסכום שמחכה, ואחרי שמירה הזיכוי יוצא מהבאנר', async () => {
  const c = setup([banana(), choco()]);
  c.run("currentView = 'receiptsHistory'; renderReceiptsHistory();");
  // הבאנר עם שני הכפתורים מוצג בראש מסך התעודות
  assert.deepEqual(buttons(banner(c)), ['rc-banana', 'rc-choco']);
  assert.ok(c.node('app').innerHTML.includes(banner(c)));
  const { modal, write } = await arrived(c, 'rc-banana', '7.97');
  assert.match(modal, />כמה זיכוי הגיע\?</);
  assert.match(modal, />ללא מע״מ</);
  assert.match(modal, /value="7\.97"/);
  assert.match(modal, />שמור</);
  assert.equal(c.writes.length, 1);
  assert.deepEqual(write.path.slice(-2), ['receipts', 'rc-banana']);
  assert.equal(write.data.supplierCreditClaim.status, 'verified');
  assert.equal(write.data.supplierCreditClaim.receivedAmount, 7.97);
  assert.equal(write.data.supplierCreditClaim.remainingAmount, 0);
  assert.deepEqual(buttons(banner(c)), ['rc-choco']);
  assert.match(banner(c), /text-2xl mt-1">₪4\.50</);
  await arrived(c, 'rc-choco', '4.50');
  assert.equal(banner(c), '');
  c.run('renderReceiptsHistory()');
  assert.doesNotMatch(c.node('app').innerHTML, /ממתין לזיכוי מבצע/);
});

test('זיכוי חלקי נשאר בבאנר עם מה שנשאר, וביטול בחלון לא כותב דבר', async () => {
  const c = setup([banana()]);
  c.click('rc-credit-verify', 'rc-banana');
  c.node('inpMCancel').onclick();
  await settle();
  assert.equal(c.writes.length, 0);
  const { write } = await arrived(c, 'rc-banana', '5');
  assert.equal(write.data.supplierCreditClaim.status, 'partial');
  assert.equal(write.data.supplierCreditClaim.remainingAmount, 2.97);
  const html = banner(c);
  assert.deepEqual(buttons(html), ['rc-banana']);
  assert.match(html, /text-2xl mt-1">₪2\.97</);
  assert.match(html, /10\.11 · ₪2\.97</);
});

test('הדוח לתשלום: בלי אימות מרכזת ספק; הבאנרים הכתום והכחול עם "הגיע"', () => {
  const c = setup([banana(), choco(), deferred()]);
  c.run("promoHistoryReady = true; promoHistoryLoaded.archive = true; promoHistoryError = '';");
  c.node('rcFrom').value = '2026-11-01'; c.node('rcTo').value = '2026-11-30';
  c.run('calcReceiptRange()');
  const html = c.node('rcRangeResult').innerHTML;
  assert.doesNotMatch(html, /אימות מרכזת|rcSupplierInc|rcSupplierCompareResult|rc-supplier-|>השווה</);
  assert.match(html, /ממתין לזיכוי מבצע/);
  assert.match(html, /ממתין לזיכוי מחודש קודם<\/div><div class="font-black text-2xl mt-1">₪3\.20</);
  assert.deepEqual(buttons(html), ['rc-banana', 'rc-choco', 'rc-october']);
  // הסכום לתשלום לא השתנה: שלושת הזיכויים שמחכים עדיין מופחתים
  assert.match(html, /פחות זיכויי מבצע שמחכים<\/span><span class="shrink-0">− ₪15\.67</);
  for (const gone of ['supplierStatementVerifyHtml', 'compareSupplierStatement', 'bulkVerifySupplierCredits', 'bulkDeferSupplierCredits', 'supplierCreditMiniList'])
    assert.equal(c.run('typeof ' + gone), 'undefined', gone);
});

test('"הגיע" בבאנר הכחול סוגר זיכוי שהועבר לחודש, והוא יוצא מהדוח', async () => {
  const c = setup([deferred()]);
  c.run("promoHistoryReady = true; promoHistoryLoaded.archive = true; promoHistoryError = '';");
  c.node('rcFrom').value = '2026-11-01'; c.node('rcTo').value = '2026-11-30';
  c.run('calcReceiptRange()');
  assert.deepEqual(buttons(c.node('rcRangeResult').innerHTML), ['rc-october']);
  assert.match(c.node('rcRangeResult').innerHTML, /יוגורט<\/span><span class="block text-xs font-bold text-white\/90">20\.10 · ₪3\.20</);
  const { modal, write } = await arrived(c, 'rc-october', '3.20');
  assert.match(modal, /value="3\.20"/);
  assert.equal(write.data.supplierCreditClaim.status, 'verified');
  c.run('calcReceiptRange()');
  assert.doesNotMatch(c.node('rcRangeResult').innerHTML, /ממתין לזיכוי|rc-credit-verify/);
});

test('בלי הפניות לאימות המרכזת שנמחק: כרטיס הזיכוי שהועבר ושאלת "חודש הבא"', () => {
  const c = setup([deferred(), banana()]);
  assert.match(c.run('supplierCreditClaimCardHtml(receipts[0])'), /יופיע בדוח לתשלום של חודש היעד\.</);
  c.run('showConfirm = (title, msg) => { lastConfirm = msg; }; var lastConfirm = "";');
  c.click('rc-credit-defer', 'rc-banana');
  assert.equal(c.run('lastConfirm'), 'הזיכוי יגיע בחודש הבא? הוא יופיע בדוח לתשלום של החודש הבא.');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /באימות מרכזת|id="rcSupplierInc"|data-role="rc-supplier-/);
});

test('הגרסה עלתה ל-434, כולל הכותרת וה-service worker', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /const APP_VERSION = '434'/);
  assert.match(html, /<title>הזמנות יטבתה - v434 מוצרים בשלט מאוחד<\/title>/);
  assert.match(html, /id="verBadge"[^>]*>v434 מוצרים בשלט מאוחד</);
  assert.match(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /yotvata-v434/);
});
