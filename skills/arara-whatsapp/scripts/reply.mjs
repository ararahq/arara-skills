import { pathToFileURL } from "node:url";

const windowMs = 24 * 60 * 60 * 1000;
const phone = /^\+[1-9]\d{1,14}$/;

// The server has already verified this fictional webhook and loaded the conversation.
export const incoming = {
  event: "message.received",
  accountId: "sample-library",
  timestamp: "2026-03-03T09:15:00Z",
  data: {
    id: "sample-message",
    channel: "whatsapp",
    type: "text",
    live: false,
    from: "+12025550131",
    to: "+12025550192",
    body: "Where can I return my books?",
    timestamp: "2026-03-03T09:15:00Z",
  },
};

export const conversation = {
  accountId: "sample-library",
  number: "+12025550192",
  contact: "+12025550131",
  latestMessageId: "sample-message",
  mayReply: true,
};

function matches(event, context) {
  const data = event?.data;
  return event?.event === "message.received" && context?.mayReply === true &&
    typeof event.accountId === "string" && event.accountId.length > 0 &&
    event.accountId === context.accountId && data?.live === false &&
    data.channel === "whatsapp" && data.type === "text" &&
    typeof data.id === "string" && data.id.length > 0 && data.id === context.latestMessageId &&
    typeof data.to === "string" && phone.test(data.to) && data.to === context.number &&
    typeof data.from === "string" && phone.test(data.from) && data.from === context.contact &&
    data.body === "Where can I return my books?";
}

// Keep one instance per process for this demo. Use a durable, atomic claim in production.
export function createReplyPreview() {
  const claimed = new Set();
  return function preview(event, context, nowMs) {
    if (!matches(event, context)) return null;
    const { data, accountId } = event;
    if (!Number.isFinite(nowMs) || typeof data.timestamp !== "string") return null;
    const age = nowMs - Date.parse(data.timestamp);
    if (!Number.isFinite(age) || age < 0 || age >= windowMs) return null;

    const key = JSON.stringify([accountId, data.live, data.id]);
    if (claimed.has(key)) return null;
    claimed.add(key);

    // Keep message on the server. Return only result to the model.
    const message = {
      channel: "whatsapp",
      sender: data.to,
      receiver: data.from,
      body: "The book return is next to the library’s front door.",
    };
    return { message, result: { channel: "whatsapp", status: "preview_only", sent: false } };
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const preview = createReplyPreview();
  const draft = preview(incoming, conversation, Date.parse("2026-03-03T09:17:00Z"));
  process.stdout.write(JSON.stringify(draft.result) + "\n");
}
