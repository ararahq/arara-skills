# Arara for the Claude directory

This edition contains three instruction-only skills for designing messaging integrations. It includes worked examples with fictional data. It has no executable files, server connections or permissions.

## Examples

No test account is required. Try these prompts using the fictional data in the skills.

1. “Use arara-messaging. A reader only asked for email updates. Explain which pickup notice an agent can prepare if the reader also has a phone number on file.”
2. “Use arara-whatsapp. A reader asks about opening hours on Tuesday at 10:00 UTC. Compare an immediate reply, a retry of the same event and a first attempt exactly 24 hours later.”
3. “Use arara-sms-cost. Show how a curly apostrophe changes the number of segments for 1,000 copies of the sample order reminder. Do not assume a price.”

Expect an email-only draft in the first case, one permitted reply in the second, and 2,000 versus 1,000 segments in the third. No example sends a message.

## Support

If a skill does not appear, confirm the plugin is enabled, start a fresh conversation and mention the skill by name. If the segment count differs, check punctuation, trailing line breaks and the route. For support or to report a security issue privately, contact [AraraHQ support](mailto:suporte@ararahq.com). Do not include credentials or customer data. See [plugin privacy](PRIVACY.md).

The [direct distribution](https://github.com/ararahq/arara-skills) includes separate offline Node.js examples and tests. Choose one edition to avoid duplicate skills. See the [developer guide](https://ararahq.io/guides/agent-skills) for setup.

The instructions are available under the [MIT license](https://github.com/ararahq/arara-skills/blob/main/LICENSE). The logo and brand are excluded.
