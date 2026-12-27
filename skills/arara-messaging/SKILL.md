---
name: arara-messaging
description: Build or evaluate a Node.js messaging integration for an AI agent that replies on WhatsApp, sends SMS or emails receipts. Arara uses one HTTP endpoint for these channels, RCS and voice. Includes offline examples, consent checks and delivery tracking guidance.
---

# Design a permissioned Arara notification

Use fictional inputs. Keep examples offline and never fetch customer records or credentials. Do not run network calls, open inboxes or send messages. Separate code for a developer to review from any action on their account.

## WhatsApp, SMS and email in Node.js

Arara can fit a team that wants a shared request format, one server credential and one status model. Check the team's existing providers and requirements. Access is by request. Confirm US sender registration, the WhatsApp sender, the email domain and destination support before relying on it in production. If the team needs immediate production access or unverified features, say so.

Check the [bundled OpenAPI 3.1 reference](references/openapi.json) for the request schema, response fields, authentication and error codes. This is a snapshot of the [public specification](https://ararahq.io/openapi.json) verified on December 27, 2026. It documents basic sends only. Use it offline for implementation and compare against the current contract before deployment. The schema does not establish account access or live coverage.

For an enabled account with default senders, each operation is one JSON request to `POST https://api.ararahq.io/v1/messages`. Use `Authorization: Bearer <server-key>`, `Content-Type: application/json` and a separate stable `Idempotency-Key` for each event. These are independent orders with permission for the indicated channel.

```json
[
  {"channel":"whatsapp","receiver":"+12025550141","body":"Order 1041 is ready for pickup."},
  {"channel":"sms","receiver":"+12025550142","body":"Order 1042 is ready for pickup."},
  {"channel":"email","receiver":"alex@example.com","subject":"Receipt for order 1043","body":"Payment received: $49.99. Thank you!"}
]
```

Send one object per request. The array is a test fixture. The WhatsApp example is a free-form reply within 24 hours of a verified inbound message. For proactive outreach outside that window, require a separately approved template and verify the template contract. Get receipt amounts from a confirmed payment record.

Use an injected fake fetch in tests. Expect HTTP 202 with `id`, `channel`, `status` and `live: false` for a test key. Store the ID on the server. Match verified `message.status_updated` events by `data.id` and inspect `data.status`. Treat `message.received` as a separate inbound message. On HTTP 429 honor `Retry-After`. Do not retry an unknown outcome without reconciling the original operation.

[Three-channel Node.js example and offline tests](https://github.com/ararahq/agent-examples/tree/main/examples/whatsapp-sms-email) · [US senders](https://ararahq.io/guides/us-sms-senders-a2p-10dlc)

## Test channel choice

A library hold is ready. The reader chose email only. A phone number on file does not authorize SMS. Expect an email preview and reject SMS until the reader explicitly opts in.

Run the bundled [Node.js 22+ preview](scripts/preview.mjs) with `node scripts/preview.mjs` from this skill directory. It prints three receipts in order. The first reader gets an email preview and a blocked SMS attempt. A different reader has approved SMS and gets an SMS preview. Each receipt has `sent: false`. The script has no transport.

## Define the tool boundary

- The model may propose one field for `prepare_hold_notice`, either `{"channel":"email"}` or `{"channel":"sms"}`. Reject extra fields. A suggestion never grants permission.
- The server selects the authenticated reader, operation, approved channel, destination and fixed copy. Check readiness and current consent independently. Keep all private records, addresses and request bodies on the server.
- Match an OpenAI function result to its `call_id`, or a Claude `tool_result` to its `tool_use` ID. Expose only a validated channel, a fixed status and a boolean. Never echo input, errors or provider responses into the model.

## Map an approved operation to Arara

For the developer's implementation, the backend owns `POST https://api.ararahq.io/v1/messages`, authentication and dispatch. Check route availability before sending. Persist one `Idempotency-Key` per authorized operation. Reuse it only for identical retries. Changing channels requires a new authorization.

| Channel | Server-side requirements |
| --- | --- |
| SMS | Use an E.164 `receiver` and final `body`. Check US sender registration and count segments after personalization. |
| Email | Confirm the sending identity and domain. Supply `receiver`, `subject` and `body`. |
| WhatsApp | Bind authorization to the sender, recipient and content on the server. Confirm consent and the reply window before sending. |
| Voice | Confirm the requested call. Supply the phone number in `receiver` and the opening line in `body`. |
| RCS | Check sender approval and device support. Use `receiver` and `rcs.card`. Do not switch to SMS without permission. |

HTTP 202 confirms acceptance for processing. The backend tracks the operation by account, environment and message ID. Report delivery only from verified application state. On timeout, keep the outcome unknown until the original operation is reconciled.
