import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const plugin = JSON.parse(read("plugin.json"));
const skills = readdirSync(new URL("../skills/", import.meta.url), { withFileTypes:true })
  .filter(e => e.isDirectory()).map(e => e.name).sort();

test("skills.sh groups every bundled skill exactly once", () => {
  const catalog = JSON.parse(read("skills.sh.json"));
  assert.equal(catalog.$schema, "https://skills.sh/schemas/skills.sh.schema.json");
  assert.ok(catalog.groupings.length > 0 && catalog.groupings.length <= 50);
  for (const group of catalog.groupings) {
    assert.ok(group.title.trim() && group.title.length <= 120);
    assert.ok(Array.isArray(group.skills) && group.skills.length > 0 && group.skills.length <= 500);
  }
  assert.deepEqual(catalog.groupings.flatMap(group => group.skills).sort(), skills);
});

test("the first README command installs the skills from AraraHQ", () => {
  const readme = read("README.md");
  const firstCommand = readme.match(/```sh\n([^\n]+)/)?.[1];
  assert.equal(firstCommand, "npx skills add ararahq/arara-skills");
  assert.ok(readme.includes("--skill arara-whatsapp"));
});

test("the three editors share a single plugin and skill tree", () => {
  for (const path of [".cursor-plugin/plugin.json", ".claude-plugin/plugin.json"]) {
    const manifest = JSON.parse(read(path));
    for (const field of ["name","version","description","homepage","repository","license"]) {
      assert.equal(manifest[field], plugin[field]);
    }
    if (manifest.logo) assert.ok(read(manifest.logo).includes("<svg"));
  }
  for (const path of [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"]) {
    const market = JSON.parse(read(path));
    assert.equal(market.name, "ararahq");
    assert.equal(market.plugins[0].name, plugin.name);
    const { source } = market.plugins[0];
    assert.equal(source.path ?? source, "./");
  }
});

test("every skill links to a real example and has an invocation prompt", () => {
  assert.deepEqual(skills, ["arara-messaging", "arara-sms-cost", "arara-whatsapp"]);
  for (const name of skills) {
    const folder = "skills/" + name + "/";
    const skill = read(folder + "SKILL.md");
    assert.ok(skill.startsWith("---\nname: " + name + "\ndescription: "));
    const [, script] = skill.match(/\((scripts\/[a-z-]+\.mjs)\)/);
    assert.ok(read(folder + script).length);
    assert.ok(read(folder + "agents/openai.yaml").includes("$" + name));
    assert.ok(read("README.md").includes(folder + "SKILL.md"));
  }
});
