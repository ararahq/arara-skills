import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { conversation, createReplyPreview, grant } from "../skills/arara-whatsapp/scripts/reply.mjs";

const start = conversation.windowOpenedAtMs;
const day = 86_400_000;
const receipt = { channel: "whatsapp", status: "preview_only", sent: false };

test("uses only the server's selected route and returns a constant receipt", () => {
  const draft = createReplyPreview()(grant, conversation, start);
  assert.deepEqual(draft.result, receipt);
  assert.equal(draft.message.channel, "whatsapp");
  assert.equal(draft.message.sender, conversation.number);
  assert.equal(draft.message.receiver, conversation.contact);
  assert.match(draft.message.body, /book return/);
});

test("requires current permission, the correct tenant, route and approved operation", () => {
  const preview = createReplyPreview();
  for (const delta of [{ mayReply: false }, { mayReply: "true" }, { contact: "bad" },
    { number: "+12025550112" }, { contact: "+12025550113" }, { number: "bad" }, { number: conversation.contact }, { latestOperationId: "old" }]) {
    assert.equal(preview(grant, { ...conversation, ...delta }, start), null);
  }
  for (const delta of [{ accountId: "other" }, { conversationId: "other" }, { live: true },
    { kind: "message.status_updated" }, { kind: "sms" }, { kind: "image" },
    { operationId: "old" }, { replyCode: "unknown" }]) {
    assert.equal(preview({ ...grant, ...delta }, conversation, start), null);
  }
  assert.equal(preview({ ...grant, approvedContact: "bad" }, { ...conversation, contact: "bad" }, start), null);
  assert.equal(preview({ ...grant, approvedNumber: "bad" }, { ...conversation, number: "bad" }, start), null);
  assert.ok(preview(grant, conversation, start));
});

test("rejects raw events and extra content without claiming the operation", () => {
  const preview = createReplyPreview();
  const event = { event: "message.received", data: { body: "Fictional customer note" } };
  for (const value of [null, {}, [], event, { ...grant, ...event }, { ...grant, body: "note" },
    { ...grant, receiver: conversation.number }, { ...grant, replyCode: ["book_return"] }]) {
    assert.equal(preview(value, conversation, start), null);
  }
  assert.equal(preview(grant, null, start), null);
  assert.equal(preview(grant, { ...conversation, text: "note" }, start), null);
  assert.deepEqual(preview(grant, conversation, start).result, receipt);
});

test("rejects invalid times, future grants and replies at or beyond 24 hours", () => {
  const preview = createReplyPreview();
  for (const now of [null, NaN, start - 1, start + day, start + day + 1]) {
    assert.equal(preview(grant, conversation, now), null);
  }
  for (const windowOpenedAtMs of [null, NaN, "invalid", String(start)]) {
    assert.equal(preview(grant, { ...conversation, windowOpenedAtMs }, start), null);
  }
  assert.ok(preview(grant, conversation, start + day - 1));
});

test("deduplicates the operation within its account", () => {
  const preview = createReplyPreview();
  assert.equal(preview({ ...grant, approvedContact: "bad" }, { ...conversation, contact: "bad" }, start), null);
  assert.equal(preview({ ...grant, approvedNumber: "bad" }, { ...conversation, number: "bad" }, start), null);
  assert.ok(preview(grant, conversation, start));
  assert.equal(preview(structuredClone(grant), conversation, start + 1), null);
  const accountId = "another-library";
  assert.ok(preview({ ...grant, accountId }, { ...conversation, accountId }, start));
});

test("the command uses only bundled data and prints only the model receipt", () => {
  const script = fileURLToPath(new URL("../skills/arara-whatsapp/scripts/reply.mjs", import.meta.url));
  const stdout = execFileSync(process.execPath, [script], {
    encoding: "utf8", timeout: 5_000, input: "Unrelated fictional text",
  });
  assert.deepEqual(JSON.parse(stdout), receipt);
});
