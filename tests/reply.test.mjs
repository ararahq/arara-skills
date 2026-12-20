import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { conversation, createReplyPreview, incoming } from "../skills/arara-whatsapp/scripts/reply.mjs";

const start = Date.parse(incoming.data.timestamp);
const day = 86_400_000;
const receipt = { channel: "whatsapp", status: "preview_only", sent: false };
const change = fields => ({ ...incoming, data: { ...incoming.data, ...fields } });

test("routes the draft back to the customer and keeps contact data on the server", () => {
  const draft = createReplyPreview()(incoming, conversation, start);
  assert.deepEqual(draft.result, receipt);
  assert.equal(draft.message.channel, "whatsapp");
  assert.equal(draft.message.sender, incoming.data.to);
  assert.equal(draft.message.receiver, incoming.data.from);
  assert.match(draft.message.body, /book return/);
});

test("blocks missing permission, wrong conversations and unrecognized requests", () => {
  const preview = createReplyPreview();
  for (const context of [null, { ...conversation, mayReply: false }, { ...conversation, mayReply: "true" }]) {
    assert.equal(preview(incoming, context, start), null);
  }
  for (const event of [null, {}, { ...incoming, data: null }, { ...incoming, accountId: "other" },
    { ...incoming, event: "message.status_updated" }, change({ live: true }), change({ id: "old" }),
    change({ channel: "sms" }), change({ type: "image" }), change({ body: "STOP" }),
    change({ to: "+12025550112" }), change({ from: "+12025550113" })]) {
    assert.equal(preview(event, conversation, start), null);
  }
  assert.equal(preview(change({ from: "bad" }), { ...conversation, contact: "bad" }, start), null);
  assert.equal(preview(change({ to: "bad" }), { ...conversation, number: "bad" }, start), null);
  assert.ok(preview(incoming, conversation, start));
});

test("rejects invalid times, future events and replies at or beyond 24 hours", () => {
  const preview = createReplyPreview();
  for (const now of [null, NaN, start - 1, start + day, start + day + 1]) {
    assert.equal(preview(incoming, conversation, now), null);
  }
  for (const timestamp of [null, "invalid"]) {
    assert.equal(preview(change({ timestamp }), conversation, start), null);
  }
  assert.ok(preview(incoming, conversation, start + day - 1));
});

test("deduplicates the incoming message within its account", () => {
  const preview = createReplyPreview();
  assert.ok(preview(incoming, conversation, start));
  assert.equal(preview(structuredClone(incoming), conversation, start + 1), null);
  const accountId = "another-library";
  assert.ok(preview({ ...incoming, accountId }, { ...conversation, accountId }, start));
});

test("the command prints only the model receipt", () => {
  const script = fileURLToPath(new URL("../skills/arara-whatsapp/scripts/reply.mjs", import.meta.url));
  const stdout = execFileSync(process.execPath, [script], { encoding: "utf8", timeout: 5_000 });
  assert.deepEqual(JSON.parse(stdout), receipt);
});
