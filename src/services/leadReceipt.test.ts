import assert from 'node:assert/strict';
import test from 'node:test';
import { waitForLeadReceipt } from './leadReceipt.ts';

const pending = <T>() => new Promise<T>(() => {});
const failed = () => Promise.reject(new Error('Connection failed'));
const response = (data: unknown, status = 200) => Promise.resolve(Response.json(data, { status }));

test('A server receipt completes the form even if Firestore is offline', async () => {
  await waitForLeadReceipt(pending(), response({ ok: true }), 500);
});

test('A confirmed Firestore write is sufficient even when the backup is still pending', async () => {
  await waitForLeadReceipt(Promise.resolve(), pending(), 500);
});

test('One failure cannot reject a lead that the other destination confirms', async () => {
  await waitForLeadReceipt(failed(), response({ ok: true }));
  await waitForLeadReceipt(Promise.resolve(), failed());
});

test('An HTML fallback and a negative response are not confirmations', async () => {
  for (const backup of [
    Promise.resolve(new Response('<!doctype html><title>Page</title>')),
    response({ ok: false }),
    response({ ok: true }, 503),
  ]) {
    await assert.rejects(waitForLeadReceipt(failed(), backup), /Không thể gửi yêu cầu/);
  }
});

test('A rejected request retains the public validation or rate-limit message', async () => {
  for (const status of [400, 429]) {
    await assert.rejects(waitForLeadReceipt(failed(), response({ error: 'Kiểm tra thông tin' }, status)), /Kiểm tra thông tin/);
  }
});

test('No confirmation leaves the form retryable without implying the write was lost', async () => {
  await assert.rejects(waitForLeadReceipt(pending(), pending(), 10), /Chưa nhận được xác nhận/);
});
