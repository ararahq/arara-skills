import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";

const guide = readFileSync(new URL("../skills/arara-messaging/SKILL.md", import.meta.url), "utf8");
const examples = JSON.parse(guide.match(/```json\n([\s\S]*?)\n```/)[1]);

test("the Cursor command pins the direct plugin version", () => {
  const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const { version } = JSON.parse(read("plugin.json"));
  assert.ok(read("README.md").includes("--branch v" + version + " https://github.com/ararahq/arara-skills.git"));
});

test("the documentation uses separate single-channel message objects", () => {
  assert.deepEqual(examples.map(x => x.channel), ["whatsapp", "sms", "email"]);
  for (const item of examples) {
    const email = item.channel === "email";
    const fields = ["body", "channel", "receiver"];
    if (email) fields.push("subject");
    assert.deepEqual(Object.keys(item).sort(), fields);
    assert.match(item.receiver, email ? /@example\.com$/ : /^\+120255501\d\d$/);
    assert.ok(item.body.trim());
  }
  assert.match(examples[2].subject, /Receipt/);
});

test("one destination API with distinct operations, consent and status checks", () => {
  for (const term of ["POST https://api.ararahq.io/v1/messages", "Idempotency-Key",
    "one object per request", "24 hours", "confirmed payment", "live: false",
    "message.status_updated", "Retry-After", "examples/whatsapp-sms-email", "Access is by request"]) {
    assert.ok(guide.includes(term), term);
  }
});

test("all three example payloads fit the bundled send schema", () => {
  const path = "references/openapi.json";
  assert.ok(guide.includes("(" + path + ")"));
  const spec = JSON.parse(readFileSync(new URL("../skills/arara-messaging/" + path, import.meta.url), "utf8"));
  assert.equal(spec.openapi, "3.1.0");
  assert.equal(spec.servers[0].url, "https://api.ararahq.io");
  const send = spec.paths["/v1/messages"].post;
  assert.ok(send.responses[202]);
  assert.equal(spec.components.securitySchemes.bearerAuth.scheme, "bearer");
  assert.ok(send.parameters.some(p => p.in === "header" && p.name === "Idempotency-Key"));
  for (const item of examples) {
    const shapes = send.requestBody.content["application/json"].schema.oneOf;
    const shape = shapes.find(s => s.properties.channel.const === item.channel);
    assert.deepEqual(Object.keys(item).sort(), [...shape.required].sort());
    for (const [key, value] of Object.entries(item)) {
      const field = shape.properties[key];
      assert.equal(typeof value, field.type);
      if (field.pattern) assert.match(value, new RegExp(field.pattern));
      if (field.maxLength) assert.ok(value.length <= field.maxLength);
      if (field.minLength) assert.ok(value.length >= field.minLength);
    }
  }
});
