import { pathToFileURL } from "node:url";

// Only the requested channel comes from model arguments. The example has no transport.
export function prepareNotice(args, hold) {
  if (!args || typeof args !== "object" || Array.isArray(args) ||
      Object.keys(args).length !== 1 || !Object.hasOwn(args, "channel")) return null;
  const { channel } = args;
  if (!hold || hold.ready !== true || hold.permission !== true || hold.channel !== channel) return null;
  if (channel !== "sms" && channel !== "email") return null;
  const receiver = hold.recipient;
  const shape = channel === "sms" ? /^\+[1-9]\d{1,14}$/ : /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  if (typeof receiver !== "string" || !shape.test(receiver)) return null;
  const message = { channel, receiver, body: "Your library hold is ready. Bring your library card." };
  if (channel === "email") message.subject = "Your library hold is ready";
  return { message, result: { channel, status: "preview_only", sent: false } };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const holds = [
    { channel: "sms", recipient: "+12025550123" },
    { channel: "email", recipient: "reader@example.com" },
  ];
  for (const hold of holds) {
    const draft = prepareNotice({ channel: hold.channel }, { ...hold, permission: true, ready: true });
    process.stdout.write(JSON.stringify(draft.result) + "\n");
  }
}
