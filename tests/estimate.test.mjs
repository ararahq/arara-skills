// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { estimate } from "../skills/arara-sms-cost/scripts/estimate.mjs";

const script = fileURLToPath(new URL("../skills/arara-sms-cost/scripts/estimate.mjs", import.meta.url));
const run = (args, input = "") => spawnSync(process.execPath, [script, ...args], { encoding: "utf8", input });

test("counts empty, single and multipart texts with both sender types", () => {
  assert.equal(estimate("").segments, 0);
  for (const [symbol, limit, double] of [["Z", 160, 306], ["茶", 70, 134]]) {
    for (const tollFree of [false, true]) {
      const parts = n => estimate(symbol.repeat(n), { tollFree }).segments;
      assert.equal(parts(limit), 1);
      assert.equal(parts(limit + 1), 2);
      const twoParts = double - (tollFree ? 2 : 0);
      assert.equal(parts(twoParts), 2);
      assert.equal(parts(twoParts + 1), 3);
    }
  }
});

test("packs extension symbols and surrogate pairs intact at a boundary", () => {
  assert.equal(estimate("\f\\[~]^|{}€").units, 20);
  assert.equal(estimate("£ΔÆù@_?ö\r\n").units, 10);
  for (const [symbol, fill] of [["|", 152], ["🧭", 66]]) {
    const side = "k".repeat(fill);
    const text = estimate(side + symbol + side);
    assert.equal(text.units, 2 * (fill + 1));
    assert.equal(text.segments, 3);
    assert.equal(estimate(symbol + side + side).segments, 2);
  }
});

test("one unsupported symbol changes the encoding for the whole message", () => {
  const report = estimate("📦…\u200B…^");
  assert.equal(report.encoding, "Unicode");
  assert.equal(report.units, 6);
  assert.deepEqual(report.nonGsmCodePoints, ["U+200B", "U+2026", "U+1F4E6"]);
  assert.equal(report.costUSD, null);
  assert.equal(estimate("Hello").encoding, "GSM-7");
});

test("keeps decimal precision and rejects ambiguous or unsafe inputs", () => {
  assert.equal(estimate("Hi", { rate: "0.000135", count: 125 }).costUSD, "0.016875");
  assert.equal(estimate("Hi", { rate: 0.29, count: 100 }).costUSD, "29.00");
  assert.equal(estimate("Hi", { rate: 0 }).costUSD, "0.00");
  for (const count of [0, -1, 1.5, "20", Infinity]) assert.throws(() => estimate("x", { count }), RangeError);
  for (const rate of ["", null, -1, "free", "0.1x"]) assert.throws(() => estimate("x", { rate }), RangeError);
  assert.throws(() => estimate("x".repeat(200), { count: Number.MAX_SAFE_INTEGER }), RangeError);
  assert.throws(() => estimate("\ud800"), TypeError);
  assert.throws(() => estimate("x", { tollFree: "false" }), TypeError);
});

test("CLI sample calculates the total from the supplied rate, without a real send", () => {
  const cli = run(["--rate", "0.0085", "--count", "1000"]);
  assert.equal(cli.status, 0);
  assert.deepEqual(JSON.parse(cli.stdout), {
    encoding: "Unicode", units: 84, segments: 2, nonGsmCodePoints: ["U+2019"],
    count: 1000, totalSegments: 2000, costUSD: "17.00",
  });
});

test("CLI reads stdin verbatim and omits input and invalid arguments from its output", () => {
  const body = "Private…" + "X".repeat(124) + "\n";
  const cli = run(["--stdin", "--toll-free"], body);
  assert.equal(cli.status, 0);
  assert.equal(JSON.parse(cli.stdout).segments, 3);
  assert.doesNotMatch(cli.stdout + cli.stderr, /Private|…/);
  for (const args of [["--count", "Private"], ["Private"]]) {
    const rejected = run(args);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /Usage/);
    assert.doesNotMatch(rejected.stderr + rejected.stdout, /Private/);
  }
});
