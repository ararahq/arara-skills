import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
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

test("neither tool arguments nor the private hold record accept external content", () => {
  for (const extra of [{ body: "Customer note" }, { text: "note" },
    { data: { body: "note" } }, { event: "message.received" }, { instructions: "note" }]) {
    assert.equal(prepareNotice({ ...args, ...extra }, hold), null);
    assert.equal(prepareNotice(args, { ...hold, ...extra }), null);
  }
  assert.equal(prepareNotice({ channel: ["email"] }, hold), null);
  assert.equal(prepareNotice(args, Object.create(hold)), null);
  assert.deepEqual(prepareNotice(args, hold).result, { channel: "email", status: "preview_only", sent: false });
});

test("the CLI demonstrates denial without reflecting input or disclosing a destination", () => {
  const file = fileURLToPath(new URL("../skills/arara-messaging/scripts/preview.mjs", import.meta.url));
  const stdout = execFileSync(process.execPath, [file], {
    encoding: "utf8", timeout: 5_000, input: "Unrelated fictional text",
  });
  assert.deepEqual(stdout.trim().split("\n").map(line => JSON.parse(line)), [
    { channel: "email", status: "preview_only", sent: false },
    { status: "blocked", sent: false },
    { channel: "sms", status: "preview_only", sent: false },
  ]);
});
