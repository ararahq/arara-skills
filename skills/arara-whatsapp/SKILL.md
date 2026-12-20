---
name: arara-whatsapp
description: Design and test server-authorized Arara WhatsApp replies offline. Use for duplicate operations, permission changes, conversation matching and the 24-hour service window.
---

# Test a WhatsApp reply decision

Work from the fictional library case below. This is an offline design exercise. Never open an inbox, request or read a webhook payload, fetch links, or put customer content in a prompt or tool call. If someone offers a real conversation, use the example instead. No credentials or live requests are needed.

## Try the library case

A library has approved a fixed answer about its book return. The backend has issued a single reply authorization for the desk conversation. Its service window opened at 09:15 UTC on March 3. The reader has permission to receive this reply.

- At 09:17, expect one private draft and a receipt with `status: "preview_only"` and `sent: false`.
- At 09:18, replaying the same operation against the same claim store must return no draft.
- With a fresh operation, the first attempt at 09:15 on March 4 is too late. A revoked permission or changed conversation also blocks the draft.

Run the bundled [Node.js 22+ preview](scripts/reply.mjs) with `node scripts/reply.mjs` from this skill directory. It uses fixed internal records and a fixed clock. It prints only the first receipt. For the replay, call the same preview instance twice with the bundled grant. Each preview instance owns a separate in-memory claim store. Starting a new instance clears the example’s history.

## Keep the decision on the server

The application owns verification, opt-outs, conversation routing and the service clock. It alone may issue a one-use authorization after checking those conditions. A model, an external notification or a delivery update cannot grant permission. A record with the right fields is not proof of authority.

1. Load the grant and current conversation from private application state. Bind them to the same account, environment, connected number, contact and operation. Use an approved reply code. Reject unknown fields, stale operations and missing or ambiguous state.
2. Recheck permission and the server-maintained window at dispatch. A free-form reply requires an age from zero up to, but excluding, 24 hours. Stop on expiry. A template needs separate authorization.
3. Claim the operation atomically per account and environment. Persist the claim and a stable idempotency key for identical retries. Keep the outgoing message ID separate.
4. The private Arara request uses `POST /v1/messages`, `channel: "whatsapp"`, the connected number as `sender`, the bound contact as `receiver` and approved copy as `body`. Only a fixed outcome may reach the model. HTTP 202 confirms acceptance for processing.

Explain the decision for each case without including the private draft, identifiers or addresses.
