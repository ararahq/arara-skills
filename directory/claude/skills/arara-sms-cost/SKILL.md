---
name: arara-sms-cost
description: Estimate US SMS segments and cost for Arara agent messages before sending. Check Unicode, GSM-7, toll-free multipart limits and the effect of AI-generated punctuation on a batch.
---

# Estimate US SMS segments locally

Use only fictional or redacted data in this design exercise. Explain the integration without executing code, opening links, calling services, accessing files or sending messages. The links are references for the reader.

Use synthetic text to explain how message length, punctuation and route change the number of billable segments. Do not send messages or request API keys. For private customer text, suggest using a local calculator with a redacted sample.

## Worked example

Consider this fictional 84-character order reminder.

> Your order’s ready for pickup. Please bring your ID and show the confirmation email.

The curly apostrophe (U+2019) requires Unicode. The text occupies 84 UTF-16 units, so it needs two segments. A straight apostrophe (U+0027) lets the same reminder fit in one GSM-7 segment. For 1,000 identical copies, compare 2,000 segments against 1,000. Preserve the original and offer the alternative for review.

Only report a dollar amount when the user provides a USD rate per segment or asks for a clearly labeled hypothetical example. Multiply the number of segments by the supplied rate. When messages vary, estimate each personalized message and sum the segments.

## Explain the result

- GSM-7 allows 160 units in a single segment. Extension characters such as braces use two units. Unicode uses a 70-unit single-segment limit and a supplementary character may consume two units.
- Multipart limits are typically 153 GSM-7 or 67 Unicode units. The US toll-free estimate uses 152 or 66. The estimator keeps each character intact when packing segments.
- If Unicode increases the count, identify the relevant code points. Compare a punctuation-only edit where appropriate. Preserve names, meaning and opt-out language. Show both estimates before making any edit.
- Clearly separate message segments from additional carrier charges, registration and other fees. The result is an estimate. It does not establish route availability or provider pricing.

Check the [interactive calculator](https://ararahq.io/guides/us-sms-segment-calculator) and [US sender guide](https://ararahq.io/guides/us-sms-senders-a2p-10dlc) for the assumptions behind the estimate.
