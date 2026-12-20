import { pathToFileURL } from "node:url";

const windowMs = 24 * 60 * 60 * 1000;
const phone = /^\+[1-9]\d{1,14}$/;
const identifier = /^[a-zA-Z0-9_-]{1,64}$/;

// Fictional internal records, loaded by the application. These are not webhook fields
// or tool arguments. Only a trusted backend can issue a grant for an approved reply.
export const grant = Object.freeze({
  accountId: "sample-library",
  conversationId: "desk",
  operationId: "return-1",
  approvedNumber: "+12025550192",
  approvedContact: "+12025550131",
  live: false,
  kind: "whatsapp_text_reply",
  replyCode: "book_return",
});

export const conversation = Object.freeze({
  accountId: "sample-library",
  conversationId: "desk",
  latestOperationId: "return-1",
  number: "+12025550192",
  contact: "+12025550131",
  windowOpenedAtMs: Date.parse("2026-03-03T09:15:00Z"),
  mayReply: true,
});

function exactFields(record, sample) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return false;
  const fields = Object.keys(sample);
  return Object.keys(record).length === fields.length && fields.every(key => Object.hasOwn(record, key));
}

function matches(approval, context) {
  if (!exactFields(approval, grant) || !exactFields(context, conversation)) return false;
  return context.mayReply === true && approval.live === false &&
    approval.kind === "whatsapp_text_reply" && approval.replyCode === "book_return" &&
    [approval.accountId, approval.operationId, approval.conversationId].every(
      id => typeof id === "string" && identifier.test(id)
    ) &&
    approval.accountId === context.accountId && approval.conversationId === context.conversationId &&
    approval.operationId === context.latestOperationId &&
    approval.approvedNumber === context.number && approval.approvedContact === context.contact &&
    typeof context.number === "string" && phone.test(context.number) &&
    typeof context.contact === "string" && phone.test(context.contact) && context.contact !== context.number;
}

// This server-side example has no transport. Use a durable atomic claim in production.
export function createReplyPreview() {
  const claimed = new Set();
  return function preview(approval, context, nowMs) {
    if (!matches(approval, context)) return null;
    if (!Number.isSafeInteger(nowMs) || !Number.isSafeInteger(context.windowOpenedAtMs)) return null;
    const age = nowMs - context.windowOpenedAtMs;
    if (age < 0 || age >= windowMs) return null;

    const key = JSON.stringify([approval.accountId, approval.live, approval.operationId]);
    if (claimed.has(key)) return null;
    claimed.add(key);

    // Keep the approved draft private. Only the fixed receipt crosses the tool boundary.
    const message = {
      channel: "whatsapp",
      sender: context.number,
      receiver: context.contact,
      body: "The book return is next to the library’s front door.",
    };
    return { message, result: { channel: "whatsapp", status: "preview_only", sent: false } };
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const preview = createReplyPreview();
  const draft = preview(grant, conversation, Date.parse("2026-03-03T09:17:00Z"));
  process.stdout.write(JSON.stringify(draft.result) + "\n");
}
