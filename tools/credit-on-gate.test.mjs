import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './receipt-scan-harness.mjs';

const scanControls = /delivery-credit-(add|file|camera|gallery|retake|read|page|collect)|credit(Cam|File|Retake)_|צלם.*זיכוי|זיכוי.*צלם כאן/;

test('receiving has only delivery-note capture, including manual, counting and no-document screens', async () => {
  const c = runtime('yotvata');
  c.run('yotvataResetPhotoReceipt(); renderReceiving()');
  const gate = c.node('app').innerHTML;
  for (const role of ['ai-add-photo', 'ai-add-photo-gallery', 'rc-photo-add-doc', 'rc-photo-manual', 'rc-photo-lines']) {
    assert.ok(gate.includes('data-role="' + role + '"'), role);
  }
  assert.doesNotMatch(gate, scanControls);
  await c.click('rc-photo-add-doc');
  assert.equal(c.run('aiScanDocuments.length'), 2);
  for (const state of [
    "receiptEntryMode='manual'",
    "receiptOpened=true;receiptNotes=[{amount:10,units:2}];recomputeNoteTotal()",
    "receiptCountingMode='manual'",
    "receiptNotes=[];receiptNoDoc=true",
    "receiptPhotoCaptureOpen=true;receiptEntryMode='photo'",
    "receiptAttachTarget={id:'old'}"
  ]) {
    c.run(state + ';renderReceiving()');
    assert.doesNotMatch(c.node('app').innerHTML, scanControls);
  }
  assert.equal(c.requests.filter(r => r.url.endsWith('/scan')).length, 0);
});

test('stale photo, file and retry actions are inert', async () => {
  const c = runtime('yotvata');
  c.run('renderReceiving()');
  for (const action of ['add','read','collect','camera','gallery','retake','page']) {
    await c.click('delivery-credit-' + action, 'old');
  }
  c.events.get('app:change')({ target: { dataset: { role: 'delivery-credit-file', id: 'old' }, files: [{}] } });
  assert.equal(c.run('receiptDeliveryCredits.length'), 0);
  assert.equal(c.run('aiOrientationSession'), null);
  assert.equal(c.requests.length, 0);
});

test('an interrupted v430 draft can be finished without a retry or losing the count', async () => {
  const c = runtime('yotvata');
  c.run(`receiptOpened=true;receiptList=structuredClone(testData.items);
    const old = receiptDraftPayload(true);
    old.deliveryCredits = [{id:'blank',status:'capture',pageCount:0},
      {id:'old',status:'reading',pageCount:1,resume:{scanKey:'old_key_1234',at:Date.now()}}];
    old.paperProblems = ['תעודה 1 נראית כמו תעודת זיכוי — הסר אותה מהתעודות (בדוק צילומים) וצלם אותה בכפתור הירוק'];
    localStorage.setItem(RECEIPT_DRAFT_KEY, JSON.stringify(old)); restoreReceiptDraft(); renderReceiving();`);
  assert.equal(c.run('receiptDeliveryCredits.length'), 1);
  assert.equal(c.run('receiptDeliveryCredits[0].status'), 'interrupted');
  assert.equal(c.run('handoffDraft("receiving").scanRunning'), false);
  assert.doesNotMatch(c.run('JSON.stringify(receiptDraftPayload(true))'), /old_key_1234|כפתור הירוק/);
  assert.doesNotMatch(c.run('deliveryCreditsHtml()'), scanControls);
  assert.match(c.node('app').innerHTML, /delivery-credit-remove/);
  await c.click('delivery-credit-remove', 'old');
  assert.equal(c.run('deliveryCreditReady()'), true);
  assert.equal(c.run('JSON.stringify(receiptList) === JSON.stringify(testData.items)'), true);
  assert.equal(c.requests.length, 0);
});

test('a short delivery can still be credited by amount with no scan', async () => {
  const c = runtime('yotvata');
  c.run(`receipts=[{id:'r', timestamp:Date.now(), items:[{productId:'milk',name:'חלב',qty:8,noteQty:10,unitPrice:5}], noteParts:[{amount:50,units:10}]}]`);
  await c.click('rc-short-credit','r');
  assert.equal(Number(c.node('shortCreditAmount').value), 10);
  await c.run('confirmShortCredit()');
  assert.equal(c.run('receipts[0].shortCreditNotes[0].amount'), 10);
  assert.equal(c.run('receiptDiscrepancyInfo(receipts[0]).shortFullyCredited'), true);
  assert.equal(c.requests.length, 0);
});

test('approving an invoice photo waits for start and sends exactly one ordinary request', async () => {
  const c = runtime('yotvata');
  c.run(`yotvataResetPhotoReceipt();
    aiScanDocuments=[{noteIndex:0,amount:null,units:null,
      pages:[{dataUrl:'data:image/jpeg;base64,SU5W',orientationConfirmed:false}]}];
    aiOpenOrientationReview(0,0,true)`);
  assert.match(c.node('aiOrientationConfirm').innerHTML, /אשר תמונה מלאה/);
  assert.doesNotMatch(c.node('aiOrientationConfirm').innerHTML, /זיכוי/);
  await c.run('aiConfirmOrientationReview()');
  assert.equal(c.run('aiScanDocuments[0].pages[0].orientationConfirmed'), true);
  assert.equal(c.requests.filter(r => r.url.endsWith('/scan')).length, 0);
  await c.run('yotvataStartPaperScan()');
  const uploads = c.requests.filter(r => r.url.endsWith('/scan'));
  assert.equal(uploads.length, 1);
  const body = JSON.parse(uploads[0].body);
  assert.equal('documentKind' in body, false);
  assert.equal(body.detectDocumentType, true);
  assert.deepEqual(body.documents[0].pages, ['data:image/jpeg;base64,SU5W']);
  assert.equal(c.run('receiptPaperScanState'), 'ok');
});
