#!/usr/bin/env node
/* Set or change the visitor-stats passphrase for Computer Science By Grace.CS.

   Usage (from the site folder):
     node scripts/set-admin-passphrase.mjs

   The passphrase is read from the terminal and is not saved, printed, or
   committed. Only its SHA-256 hash is written to assets/admin-config.js.
   Commit that file and push so GitHub Pages picks it up.

   Run the same command again to change the passphrase. Already-open admin
   tabs stay unlocked until they are closed.

   A client-side hash is not real security. It only stops a casual visitor
   who opens the address. Anyone can read the hash in the published JavaScript.
*/
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { stdin, stderr } from "node:process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "assets", "admin-config.js");
const MIN = 10;

let pipedLines = null;
function readPiped() {
  if (!pipedLines) {
    pipedLines = (async () => {
      const lines = [];
      const rl = createInterface({ input: stdin });
      for await (const line of rl) lines.push(line);
      return lines;
    })();
  }
  return pipedLines;
}

function ask(prompt, hidden) {
  return new Promise((resolve, reject) => {
    stderr.write(prompt);
    if (!hidden || !stdin.isTTY) {
      readPiped().then((lines) => {
        stderr.write("\n");
        resolve(lines.shift() || "");
      }, reject);
      return;
    }
    const buf = [];
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (ch) => {
      if (ch === "\u0003") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stderr.write("\n");
        reject(new Error("cancelled"));
        return;
      }
      if (ch === "\r" || ch === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stderr.write("\n");
        resolve(buf.join(""));
        return;
      }
      if (ch === "\u007f" || ch === "\b") {
        buf.pop();
        return;
      }
      if (ch < " " ) return;
      buf.push(ch);
    };
    stdin.on("data", onData);
  });
}

function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

let pass;
let again;
try {
  pass = await ask("New admin passphrase (at least " + MIN + " characters): ", true);
  again = await ask("Repeat passphrase: ", true);
} catch (e) {
  process.exit(1);
}

if (pass !== again) {
  stderr.write("The two entries did not match. Nothing was changed.\n");
  process.exit(1);
}
if (pass.trim().length < MIN) {
  stderr.write("Use at least " + MIN + " characters. Nothing was changed.\n");
  process.exit(1);
}

const hash = sha256(pass);
let src;
try {
  src = readFileSync(file, "utf8");
} catch (e) {
  stderr.write("Could not read " + file + "\n");
  process.exit(1);
}
if (!/window\.GCS_ADMIN_HASH\s*=\s*"[a-fA-F0-9]*"/.test(src)) {
  stderr.write("Could not find the hash line in assets/admin-config.js. Nothing was changed.\n");
  process.exit(1);
}
const hashLine = 'window.GCS_ADMIN_HASH = "' + hash + '"';
if (hashLine.includes(pass)) {
  stderr.write("Refusing to write the passphrase into the file.\n");
  process.exit(1);
}
src = src.replace(/window\.GCS_ADMIN_HASH\s*=\s*"[a-fA-F0-9]*"/, hashLine);
writeFileSync(file, src);
stderr.write("Updated the hash in assets/admin-config.js.\n");
stderr.write("Next: git add assets/admin-config.js, commit, and push. The passphrase was not saved.\n");
