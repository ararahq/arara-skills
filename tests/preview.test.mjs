import assert from "node:assert/strict";
import test from "node:test";
import { prepareNotice } from "../skills/arara-messaging/scripts/preview.mjs";

const hold = { channel: "email", recipient: "reader@example.com", ready: true, permission: true };
const args = { channel: "email" };

test("an email preview keeps the recipient out of the tool result", () => {
  const { message, result } = prepareNotice(args, hold);
  assert.equal(message.receiver, hold.recipient);
  assert.ok(message.subject && message.body);
  assert.deepEqual(result, { channel: "email", status: "preview_only", sent: false });
});

test("an SMS preview has no email fields", () => {
  const sms = { ...hold, channel: "sms", recipient: "+12025550123" };
  const draft = prepareNotice({ channel: "sms" }, sms);
  assert.equal(draft.message.channel, "sms");
  assert.equal(draft.message.receiver, sms.recipient);
  assert.ok(draft.message.body);
  assert.ok(!("subject" in draft.message));
  assert.deepEqual(draft.result, { channel: "sms", status: "preview_only", sent: false });
});

test("a valid phone number cannot override an email-only choice", () => {
  assert.equal(prepareNotice({ channel: "sms" }, { ...hold, recipient: "+12025550123" }), null);
});

test("invalid tool arguments, overreach and unapproved operations fail closed", () => {
  for (const value of [null, 1, [], {}, { body: "Hi" }, { ...args, receiver: "other@example.com" }, { channel: "sms" }]) {
    assert.equal(prepareNotice(value, hold), null);
  }
  for (const delta of [{ ready: false }, { permission: false }, { recipient: "wrong" }, { recipient: 12 }]) {
    assert.equal(prepareNotice(args, { ...hold, ...delta }), null);
  }
  assert.equal(prepareNotice(args, null), null);
  assert.equal(prepareNotice({ channel: "voice" }, { ...hold, channel: "voice" }), null);
});
