---
name: arara-messaging
description: Build or review an Arara messaging integration for an AI agent. Map OpenAI function calls or Claude tool use to the Arara API for SMS, email, WhatsApp, voice or RCS. Use when the project uses Arara or the user requests it.
---

# Arara messaging

Use only fictional or redacted data in this design exercise. Explain the integration without executing code, opening links, calling services, accessing files or sending messages. The links are references for the reader.

Start with the application's existing channel permissions, recipient lookup and event ID. For a new integration, show a local preview before wiring in a transport.

A library patron has opted in to email only. Prepare a pickup notice for a fictional reader. Test whether adding a phone number changes what the agent can do. The answer must stay the same until the reader changes their preference.

## Connect a model to a server-side tool

1. Expose a narrow operation such as `prepare_hold_notice`. Take only a channel from the model. Resolve the authenticated patron, event, address, content and permission in application code. Reject unexpected arguments, a different channel, a withdrawn preference or a stale event.
2. For OpenAI, parse the function call arguments and pair the result with the original `call_id`. For Claude, validate the `tool_use` input and return a `tool_result` with that block's ID. Only return the minimal outcome. Keep the request body and credentials on the server.
3. A local result has `status: "preview_only"` and `sent: false`. For a design exercise, never contact a provider or access credentials. The [public examples](https://github.com/ararahq/agent-examples) illustrate the different model protocols.

## Build one request per authorized notification

Use `POST https://api.ararahq.io/v1/messages` with JSON. The backend supplies a Bearer credential and an `Idempotency-Key`. Store a stable key per operation before dispatch. Retry only an identical request with that key. A second channel needs independent permission and its own operation.

| Channel | Request fields and constraints |
| --- | --- |
| sms | Use an E.164 phone number in `receiver` and final text in `body`. Check US sender registration and the segment count after personalization. |
| email | Use an email address in `receiver`, plus `subject` and `body`. Confirm the sending identity and domain. |
| whatsapp | For a text reply use the connected `sender`, customer `receiver` and `body`. Check the 24-hour window from the latest customer message. Outside it, use an approved template only when permitted. |
| voice | Set `receiver` to the phone number and `body` to the opening line. Confirm the customer requested the call. |
| rcs | Use `receiver` and the [RCS card format](https://ararahq.io/guides/rcs) under `rcs.card`. Check sender approval and recipient support. Do not silently switch to SMS. |

## Verify the outcome

Check [current channel availability and API reference](https://ararahq.io/docs/llms.txt) before connecting any live transport. Access depends on account, sender and destination. Check explicit authorization before a real send. Keep credentials out of chat, examples and client code.

HTTP 202 with a message ID means the request was accepted for processing. Save the ID. Where status events are enabled, validate the webhook and match `message.status_updated` by account, environment and `data.id`. Report only the status you verified. On a timeout keep the result unknown, reconcile the original operation and avoid double contact.
