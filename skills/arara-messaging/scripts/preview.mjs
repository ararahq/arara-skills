import { pathToFileURL } from "node:url";

// Keep the server projection separate from tool arguments. Neither accepts free text.
function exactFields(record, keys) {
  return !!record && typeof record === "object" && !Array.isArray(record) &&
    Object.keys(record).length === keys.length && keys.every(key => Object.hasOwn(record, key));
}

export function prepareNotice(args, hold) {
  if (!exactFields(args, ["channel"]) ||
      !exactFields(hold, ["channel", "recipient", "ready", "permission"])) return null;
  const { channel } = args;
  if (hold.ready !== true || hold.permission !== true || hold.channel !== channel) return null;
  if (channel !== "sms" && channel !== "email") return null;
  const receiver = hold.recipient;
  const shape = channel === "sms" ? /^\+[1-9]\d{1,14}$/ : /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  if (typeof receiver !== "string" || !shape.test(receiver)) return null;
  const message = { channel, receiver, body: "Your library hold is ready. Bring your library card." };
  if (channel === "email") message.subject = "Your library hold is ready";
  return { message, result: { channel, status: "preview_only", sent: false } };
}

// Only fixed receipts leave this process, including when the requested channel is refused.
function showPreview(channel, hold) {
  const draft = prepareNotice({ channel }, hold);
  const receipt = draft?.result ?? { status: "blocked", sent: false };
  process.stdout.write(JSON.stringify(receipt) + "\n");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const emailOnly = { channel: "email", recipient: "reader@example.com", permission: true, ready: true };
  showPreview("email", emailOnly);
  showPreview("sms", emailOnly);
  showPreview("sms", { channel: "sms", recipient: "+12025550123", permission: true, ready: true });
}
