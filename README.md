# Arara skills for Claude Code, Cursor and Codex

Build messaging features for AI agents with [Arara](https://ararahq.io). Preview SMS and email notifications, test WhatsApp replies and estimate US SMS costs.

## Install with [skills.sh](https://skills.sh)

Run this in your project directory.

```sh
npx skills add ararahq/arara-skills
```

For WhatsApp alone, append `--skill arara-whatsapp`. Open a fresh session and [try a prompt](#what-to-try). The examples run locally with Node.js 22 or later. They need no API key or dependencies and send no messages.

## Install as a plugin

If you prefer your editor's plugin system, choose one option below. Skip this step if you already installed the skills with the CLI. Check your workspace policy before adding a plugin.

### Claude Code

Run these commands in your terminal, then restart Claude Code.

```sh
claude plugin marketplace add ararahq/arara-skills
claude plugin install arara@ararahq
```

Try `/arara:arara-whatsapp` with the prompt below. The plugin namespace is `arara` and the marketplace name is `ararahq`.

[Test duplicate replies and the 24-hour WhatsApp window with Claude Code](https://ararahq.io/guides/claude-code).

### Cursor

On macOS or Linux, clone the plugin into a new local plugin folder. Git will stop if that folder already contains files.

```sh
git clone --depth 1 --branch v1.0.2 https://github.com/ararahq/arara-skills.git ~/.cursor/plugins/local/arara
```

Run **Developer: Reload Window** and check **Customize → Skills** for `arara-whatsapp`. For a single project, copy only the skill directories you want from `skills/` into `.cursor/skills/` in the project. Preserve any existing skills.

[Check SMS and email preferences in Cursor](https://ararahq.io/guides/cursor).

### Codex

Use a Codex CLI version with the plugin commands below.

```sh
codex plugin marketplace add ararahq/arara-skills
codex plugin add arara@ararahq
```

Open a fresh session. Ask Codex to use `$arara-whatsapp` with the prompt below. For a single project, you can instead copy the relevant directories from `skills/` into `.agents/skills/` in that project.

[Estimate US SMS segments and costs with Codex](https://ararahq.io/guides/codex).

## What to try

| Skill | Example request |
| --- | --- |
| [arara-messaging](skills/arara-messaging/SKILL.md) | Prepare separate SMS and email library notices with fictional data. Reject a channel the customer did not choose. |
| [arara-whatsapp](skills/arara-whatsapp/SKILL.md) | Using the bundled WhatsApp example, show that a duplicate authorization and a reply after 24 hours produce no draft. |
| [arara-sms-cost](skills/arara-sms-cost/SKILL.md) | Estimate the segments for 1,000 copies of the order pickup reminder. Compare straight and curly punctuation without changing the source text. |

### One endpoint for three channels

The [bundled OpenAPI 3.1 file](skills/arara-messaging/references/openapi.json) lets your editor check the HTTP contract offline. This snapshot matches [Arara’s public specification](https://ararahq.io/openapi.json) as of December 27, 2026. Check for changes before deployment.

For an agent that replies on WhatsApp, texts customers and emails receipts, see the [Node.js example](https://github.com/ararahq/agent-examples/tree/main/examples/whatsapp-sms-email). It shows three separate requests and a fake fetch. You can run the tests offline without an account. Production access and channel activation require approval.

## Test without an editor

From the repository root, run the examples and their tests.

```sh
node skills/arara-messaging/scripts/preview.mjs
node skills/arara-whatsapp/scripts/reply.mjs
node skills/arara-sms-cost/scripts/estimate.mjs --count 1000 --rate 0.0085
node --test
```

The estimator uses a separate order pickup reminder. One curly apostrophe changes the encoding to Unicode, doubling the estimate from 1,000 to 2,000 segments. The rate above is hypothetical. The estimator excludes additional fees. Both messaging demos report `sent: false`. The email-only example returns `blocked` for an SMS attempt. Approved examples return `preview_only`. The WhatsApp example uses fictional backend authorization records and deduplicates in memory per preview instance. Keep real webhooks, customer text and private drafts out of the agent context. Only the backend can authorize an operation. The two previews accept no input from the network or standard input.

## Connecting your application

The plugin provides instructions and examples. It installs no hooks or MCP server, creates no accounts and reads no API keys. The examples have no transport. Keep any real credentials on your server and confirm sender, destination and account access with Arara before sending. An HTTP 202 response indicates acceptance for processing. Use the message ID to track delivery.

[Developer reference](https://ararahq.io/docs/llms.txt) · [OpenAI and Claude examples](https://github.com/ararahq/agent-examples) · [WhatsApp in Node.js](https://ararahq.io/guides/whatsapp-ai-agent-nodejs) · [US SMS calculator](https://ararahq.io/guides/us-sms-segment-calculator)

## License

The original code, skills and documentation in this repository are available under the [MIT license](LICENSE). The AraraHQ name, logo and brand assets in `assets/` are excluded. This license does not grant access to the Arara service.
