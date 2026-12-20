---
name: arara-sms-cost
description: Estimate US SMS segments and cost for Arara agent messages before sending. Check Unicode, GSM-7, toll-free multipart limits and the effect of AI-generated punctuation on a batch.
---

# Estimate US SMS segments locally

Use the [offline estimator](scripts/estimate.mjs) with Node.js 22+ from this skill directory. Use synthetic text in examples and keep private customer data out of the conversation. For authorized local text, prefer standard input to putting it in shell history. Do not add a trailing newline unless it belongs to the message.

```sh
node scripts/estimate.mjs
node scripts/estimate.mjs --count 1000 --rate 0.0085
printf '%s' 'Your library hold is ready.' | node scripts/estimate.mjs --stdin --toll-free
```

The default sample is an order pickup reminder with one curly apostrophe. It takes two segments. The shorter library reminder passed over stdin takes one. The example rate is hypothetical. Leave it out unless the user supplied a USD rate per segment or requested a worked example. Multiply by a count only for identical messages. When text varies, estimate each rendered message after personalization and sum the segments.

## Explain the result

- GSM-7 allows 160 units in a single segment. Extension characters such as braces use two units. Unicode uses a 70-unit single-segment limit and a supplementary character may consume two units.
- Multipart limits are typically 153 GSM-7 or 67 Unicode units. The US toll-free estimate uses 152 or 66. The estimator keeps each character intact when packing segments.
- If Unicode increases the count, identify the relevant code points. Compare a punctuation-only edit where appropriate. Preserve names, meaning and opt-out language. Show both estimates before making any edit.
- Clearly separate message segments from additional carrier charges, registration and other fees. The result is an estimate. It does not establish route availability or provider pricing.

Check the [interactive calculator](https://ararahq.io/guides/us-sms-segment-calculator) and [US sender guide](https://ararahq.io/guides/us-sms-senders-a2p-10dlc) for the assumptions behind the estimate.
