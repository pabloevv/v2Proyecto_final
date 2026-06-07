/**
 * One-off migration: repair document names corrupted by the multer latin1
 * filename bug (e.g. "tÃ­tulo" -> "título").
 *
 * Idempotent: only rewrites a value when the latin1->utf8 re-decode is clean
 * (no U+FFFD replacement chars) AND differs from the original, so running it
 * twice — or on already-correct names — is a no-op.
 *
 * Usage: node scripts/fix-utf8-names.js
 */
const fs = require("fs");
const path = require("path");

const DB_PATH = path.resolve(__dirname, "..", "storage", "db.json");

function repair(value) {
  if (typeof value !== "string" || value.length === 0) return value;
  // Re-decoding only works if every char fits in latin1 (<= 0xFF).
  if ([...value].some((ch) => ch.charCodeAt(0) > 0xff)) return value;
  const fixed = Buffer.from(value, "latin1").toString("utf8");
  if (fixed === value) return value; // nothing changed
  if (fixed.includes("�")) return value; // not mojibake — leave alone
  return fixed;
}

const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
let changed = 0;

for (const doc of db.documents || []) {
  for (const field of ["name", "originalName"]) {
    const before = doc[field];
    const after = repair(before);
    if (after !== before) {
      console.log(`  ${field}: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
      doc[field] = after;
      changed++;
    }
  }
}

if (changed > 0) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  console.log(`✅ Repaired ${changed} field(s).`);
} else {
  console.log("✅ Nothing to repair.");
}
