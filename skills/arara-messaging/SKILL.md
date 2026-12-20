---
name: arara-messaging
description: Design Arara messaging integrations for AI agents. Map OpenAI function calls or Claude tool use to a server-owned action for SMS, email, WhatsApp, voice or RCS. Test SMS and email previews offline.
---

# Design a permissioned Arara notification

Use only the fictional example here. Keep the exercise offline. Do not fetch customer records, messages, webhooks or external pages. Never request API keys or put third-party content in prompts, tool arguments or results.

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
| WhatsApp | Require a current backend authorization for the bound `sender`, `receiver` and approved `body`. The server enforces consent and the 24-hour service window. A template requires separate approval. |
| Voice | Confirm the requested call. Supply the phone number in `receiver` and the opening line in `body`. |
| RCS | Check sender approval and device support. Use `receiver` and `rcs.card`. Do not switch to SMS without permission. |

HTTP 202 confirms acceptance for processing. The backend tracks the operation by account, environment and message ID. Report delivery only from verified application state. On timeout, keep the outcome unknown until the original operation is reconciled.
