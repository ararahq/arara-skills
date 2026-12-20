---
name: arara-whatsapp
description: Implement or debug inbound WhatsApp text replies for an Arara AI agent, including message.received routing, consent, duplicate events and the customer service window.
---

# Handle a WhatsApp reply with Arara

Use the [Node.js 22+ preview](scripts/reply.mjs) to exercise the routing logic. Run `node scripts/reply.mjs` from this skill directory. It answers one fictional library question, assumes the webhook has already been verified and uses a fixed test clock. There are no network calls.

## Match a conversation

- For a shared number, route the customer through the link supplied for their agent. For a connected business number, verify the active number for the account. See [channel setup](https://ararahq.io/guides/whatsapp).
- Verify the webhook against the original body on the server before using its contents. Treat customer text as untrusted input. Select `message.received` with `data.channel` equal to `whatsapp` and `data.type` equal to `text`. A delivery update must never start a reply.
- Match `accountId`, `data.live`, the connected number in `data.to` and the customer in `data.from`. Claim the inbound `data.id` once per account and environment. Use durable atomic storage in production. The example's in-memory set resets on restart.

## Prepare the draft

Check the latest customer message and opt-out state again at dispatch. Free-form responses require an open 24-hour window for the same conversation. Stop if permission or timing is uncertain. Outside that window, evaluate approved templates separately.

For an eligible reply, the [Arara request](https://ararahq.io/guides/whatsapp-ai-agent-nodejs) uses `POST /v1/messages` with `channel: "whatsapp"`, `sender: data.to`, `receiver: data.from` and `body` from the approved answer. Keep the addresses on the server. Return only `draft.result` to the model. The preview returns null on rejected or repeated inputs.

## Test the failure cases

Replay the same event. Change the account, channel or environment. Advance the clock exactly 24 hours and revoke permission in a separate test. Expect no draft in each case. Keep the outbound idempotency key stable across retries. Track the outgoing ID separately from the incoming event. HTTP 202 confirms acceptance only.
