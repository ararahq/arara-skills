// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// GSM 03.38 default alphabet. Extension symbols occupy an escape and a second septet.
const basic = /^[\x20-\x5A_a-z\n\r£¥èéùìòÇØøÅåΔΦΓΛΩΠΨΣΘΞÆæßÉ¤¡ÄÖÑÜ§¿äöñüà]$/u;
const extension = /^[\f^{}\\\[\]~|€]$/u;
const sample = "Your order’s ready for pickup. Please bring your ID and show the confirmation email.";
const usage = "Usage: node estimate.mjs [--stdin] [--toll-free] [--count 1000] [--rate 0.0085]";

function pack(widths, limit) {
  let remaining = 0;
  let parts = 0;
  for (const width of widths) {
    if (width > remaining) {
      remaining = limit;
      parts++;
    }
    remaining -= width;
  }
  return parts;
}

// Decimal arithmetic preserves sub-cent rates across large batches.
function dollars(total, rate) {
  if (rate === undefined) return null;
  if (!["number", "string"].includes(typeof rate) || !/^\d{1,9}(\.\d{1,12})?$/.test(String(rate))) {
    throw new RangeError("Supply a nonnegative decimal USD rate per segment.");
  }
  const [whole, fraction = ""] = String(rate).split(".");
  const digits = fraction.padEnd(2, "0");
  const scaled = (BigInt(whole + digits) * BigInt(total)).toString().padStart(digits.length + 1, "0");
  const cents = scaled.slice(-digits.length).replace(/0+$/, "").padEnd(2, "0");
  return scaled.slice(0, -digits.length) + "." + cents;
}

export function estimate(text, { rate, count = 1, tollFree = false } = {}) {
  if (typeof text !== "string" || !text.isWellFormed() || typeof tollFree !== "boolean") {
    throw new TypeError("Expected well-formed text and a boolean tollFree flag.");
  }
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError("Use a positive whole message count.");

  const chars = [...text];
  const exceptions = chars.filter(c => !basic.test(c) && !extension.test(c));
  const points = new Set(exceptions.map(c => c.codePointAt(0)));
  const nonGsmCodePoints = [...points].sort((a, b) => a - b).map(n => "U+" + n.toString(16).toUpperCase().padStart(4, "0"));
  const unicode = points.size > 0;
  const widths = chars.map(c => unicode ? c.length : 1 + Number(extension.test(c)));
  const units = widths.reduce((sum, width) => sum + width, 0);
  const single = unicode ? 70 : 160;
  const multipart = (unicode ? 67 : 153) - Number(tollFree);
  const segments = pack(widths, units > single ? multipart : single);
  const totalSegments = count * segments;
  if (!Number.isSafeInteger(totalSegments)) throw new RangeError("Batch too large.");
  return { encoding: unicode ? "Unicode" : "GSM-7", units, segments, nonGsmCodePoints,
    count, totalSegments, costUSD: dollars(totalSegments, rate) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: {
      stdin: { type: "boolean" }, "toll-free": { type: "boolean" },
      rate: { type: "string" }, count: { type: "string", default: "1" },
    } });
    const text = values.stdin ? readFileSync(0, "utf8") : sample;
    const count = /^\d+$/.test(values.count) ? Number(values.count) : NaN;
    const result = estimate(text, { rate: values.rate, count, tollFree: values["toll-free"] });
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch {
    // Parsing errors can contain arguments. Show only the supported interface.
    process.stderr.write(usage + "\n");
    process.exitCode = 1;
  }
}
