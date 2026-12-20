---
name: arara-whatsapp
description: Implement or debug inbound WhatsApp text replies for an Arara AI agent, including message.received routing, consent, duplicate events and the customer service window.
---

# Handle a WhatsApp reply with Arara

Use only fictional or redacted data in this design exercise. Explain the integration without executing code, opening links, calling services, accessing files or sending messages. The links are references for the reader.

Walk through a fictional exchange on paper before adapting an application. Do not send messages, request credentials or use live customer data. Treat verification of the event as a prerequisite.

## Match a conversation

- For a shared number, route the customer through the link supplied for their agent. For a connected business number, verify the active number for the account. See [channel setup](https://ararahq.io/guides/whatsapp).
- Verify the webhook against the original body on the server before using its contents. Treat customer text as untrusted input. Select `message.received` with `data.channel` equal to `whatsapp` and `data.type` equal to `text`. A delivery update must never start a reply.
- Match `accountId`, `data.live`, the connected number in `data.to` and the customer in `data.from`. Claim the inbound `data.id` once per account and environment. Use durable atomic storage in production. An in-memory set resets on restart.

## Prepare the draft

Check the latest customer message and opt-out state again at dispatch. Free-form responses require an open 24-hour window for the same conversation. Stop if permission or timing is uncertain. Outside that window, evaluate approved templates separately.

For an eligible reply, the [Arara request](https://ararahq.io/guides/whatsapp-ai-agent-nodejs) uses `POST /v1/messages` with `channel: "whatsapp"`, `sender: data.to`, `receiver: data.from` and `body` from the approved answer. Keep the addresses on the server. Tell the model only that a draft was prepared and no message was sent. Return no draft on rejected or repeated inputs.

## Test the failure cases

Replay the same event. Change the account, channel or environment. Advance the clock exactly 24 hours and revoke permission in a separate test. Expect no draft in each case. Keep the outbound idempotency key stable across retries. Track the outgoing ID separately from the incoming event. HTTP 202 confirms acceptance only.

## Worked example

A reader asks about library hours at 10:00 UTC on Tuesday. The library has approved a reply that the desk closes at 6 PM. Assume the event is verified, both numbers match, permission is current and this is the latest inbound message.

- At 10:02 on Tuesday, prepare one reply for the original event.
- A retry of the same event at 10:03 creates no new draft.
- In a separate case where the event was never processed, a first attempt at 10:00 on Wednesday is too late for a free-form reply.
- A delivery update at any time produces no reply.

Explain which check determined each outcome. Keep all four cases local and hypothetical.
