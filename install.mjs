#!/usr/bin/env node
// Setup for the PrestaShop connector. Copies the files, saves the settings and adds the connector to Codex.
//   node install.mjs               set up or change settings
//   node install.mjs --uninstall   remove it (settings, history and exports stay)
// For scripted use: --url https://shop --mode read|write|full, with the key in PRESTASHOP_KEY.
// A second shop with its own address: another --url, with its key in PRESTASHOP_KEY_2.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const say = (s = "") => console.log(s);
if (Number(process.versions.node.split(".")[0]) < 18) {
  say(
    `Node.js je prestar (${process.version}). Potrebujes 18 ali novejsega: https://nodejs.org`,
  );
  process.exit(1);
}

const { Shop, normaliseUrl, shopName, HOME_DIR } = await import("./server.mjs");
const HERE = dirname(fileURLToPath(import.meta.url));
const APP = join(HOME_DIR, "app");
const CONFIG = join(HOME_DIR, "config.json");
const SKILL = join(homedir(), ".agents", "skills", "prestashop-connector");
const CODEX = join(
  process.env.CODEX_HOME || join(homedir(), ".codex"),
  "config.toml",
);
const BEGIN = "# >>> prestashop-connector (doda in odstrani install.mjs)";
const END = "# <<< prestashop-connector";
const BLOCK = new RegExp(
  `\\r?\\n?${BEGIN.replace(/[()]/g, "\\$&")}[\\s\\S]*?${END}\\r?\\n?`,
);

const argv = process.argv.slice(2);
const options = (n) =>
  argv.flatMap((a, i) => (a === "--" + n && argv[i + 1] ? [argv[i + 1]] : []));
const option = (n) => options(n)[0];

// Not cpSync and rmSync: some Node versions get folder names with č, š or ž wrong there on Windows.
function removeFolder(folder) {
  if (!existsSync(folder)) return;
  for (const f of readdirSync(folder)) unlinkSync(join(folder, f));
  rmdirSync(folder);
}
function readCodex() {
  return existsSync(CODEX) ? readFileSync(CODEX, "utf8") : "";
}
function writeCodex(text) {
  mkdirSync(dirname(CODEX), { recursive: true });
  // The file can be a link (dotfiles), and keeps its permissions.
  const real = existsSync(CODEX) ? realpathSync(CODEX) : CODEX;
  const mode = existsSync(CODEX) ? statSync(real).mode & 0o777 : 0o600;
  if (existsSync(CODEX)) copyFileSync(CODEX, CODEX + ".pred-prestashop.bak");
  writeFileSync(real + ".tmp", text, { mode });
  renameSync(real + ".tmp", real);
}

if (argv.includes("--uninstall")) {
  const text = readCodex();
  if (BLOCK.test(text)) writeCodex(text.replace(BLOCK, "\n").trimEnd() + "\n");
  removeFolder(APP);
  removeFolder(SKILL);
  say("Odstranjeno iz Codexa. Znova zaženi Codex.");
  say(
    `Nastavitve s ključem so še v ${CONFIG}. Če jih ne rabiš več, jih izbriši, ključ pa izklopi v PrestaShopu.`,
  );
  process.exit(0);
}

// One line of input. Secret input shows * instead of the characters.
function ask(question, { secret = false } = {}) {
  return new Promise((ok) => {
    const { stdin } = process;
    let value = "";
    const raw = stdin.isTTY;
    if (raw) stdin.setRawMode(true); // before the question, so that a fast paste is never shown
    process.stdout.write(question);
    stdin.setEncoding("utf8");
    const finish = () => {
      stdin.off("data", onData);
      stdin.off("end", finish);
      if (raw) stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write("\n");
      ok(value.trim());
    };
    const onData = (chunk) => {
      const text = chunk.replace(/\x1b\[[0-9;?]*[A-Za-z~]/g, "");
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === "\r" || ch === "\n") {
          const rest = text.slice(i + 1).replace(/^\n/, "");
          finish();
          if (rest) stdin.unshift(rest);
          return;
        }
        if (ch === "\x03") {
          if (raw) stdin.setRawMode(false);
          process.stdout.write("\n");
          process.exit(130);
        }
        if (ch === "\x7f" || ch === "\b") {
          if (value) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (ch < " ") continue;
        value += ch;
        if (raw) process.stdout.write(secret ? "*" : ch);
      }
    };
    stdin.on("data", onData);
    stdin.on("end", finish);
    stdin.resume();
  });
}

let old = {};
try {
  old = JSON.parse(readFileSync(CONFIG, "utf8"));
} catch {
  /* first run */
}

const tty = process.stdin.isTTY;
const yes = async (question) => /^d/i.test(await ask(question));
const oldShops = Array.isArray(old.shops)
  ? old.shops
  : old.url
    ? [{ url: old.url, key: old.key }]
    : [];

// Tries one address and key. Returns the shops that the key covers, or null when the user wants to type again.
async function connect(url, key) {
  say(`\nPreverjam ${shopName(url)} ...`);
  const make = (shopId) =>
    new Shop({
      url,
      key,
      mode: "read",
      name: shopName(url),
      shopId,
      siblings: [],
      blocked: [],
    });
  const plain = { name: shopName(url), url, key };
  try {
    const shop = make(null);
    const perms = await shop.permissions();
    say(
      `Povezava dela: ${shop.shopName || url}, PrestaShop ${shop.version || "(različica ni znana)"}`,
    );
    say(`Ključ vidi: ${Object.keys(perms).join(", ")}`);
    if (perms.customers || perms.addresses || perms.employees)
      say(
        "POZOR: ključ vidi osebne podatke. Če jih ne rabiš, mu v PrestaShopu odvzemi customers, addresses in employees.",
      );
    if (Object.values(perms).some((m) => m.some((x) => x !== "get")))
      say(
        "Ključ sme tudi pisati. Če hočeš samo branje, mu v PrestaShopu pusti le GET.",
      );
    const all = await shop.allShops();
    if (!all) {
      say(
        "Če imaš v tem PrestaShopu več trgovin, dodaj ključu GET za shops in shop_urls ter znova zaženi namestitev.",
      );
      return [plain];
    }
    if (all.length < 2) return [plain];
    say("\nV tem PrestaShopu je več trgovin:");
    const names = all.map((x) =>
      all.filter((y) => y.name === x.name).length > 1
        ? `${x.name} (${x.id})`
        : x.name,
    );
    const found = [];
    for (const [i, x] of all.entries()) {
      const covered = await make(x.id)
        .permissions()
        .then(
          () => true,
          (e) => {
            if (e.status === 403) return false;
            throw e;
          },
        );
      say(
        `  ${covered ? "+" : "-"} ${names[i]}${covered ? "" : "   ključ ne velja zanjo. V PrestaShopu odpri ključ, obkljukaj še to trgovino in znova zaženi namestitev."}`,
      );
      if (covered)
        found.push({
          name: names[i],
          url,
          key,
          shop_id: x.id,
          same_prestashop: names.filter((n) => n !== names[i]),
        });
    }
    return found;
  } catch (e) {
    say(`Povezava še ne dela: ${e.message}`);
    return !tty || (await yes("Vseeno shranim to trgovino? (d/n) "))
      ? [plain]
      : null;
  }
}

async function typeShop() {
  for (;;) {
    let url = "";
    while (!url) {
      try {
        url = normaliseUrl(
          await ask("\nNaslov trgovine (npr. https://www.trgovina.si): "),
        );
        if (!url) say("Naslov je obvezen.");
      } catch (e) {
        say(`Naslov ni v redu: ${e.message}`);
      }
      if (!url && !tty) process.exit(1);
    }
    const key = await ask("API ključ: ", { secret: true });
    if (!key) {
      say(
        "Brez ključa ne gre. Ustvariš ga v PrestaShopu: Napredni parametri > Spletna storitev.",
      );
      if (!tty) process.exit(1);
      continue;
    }
    const found = await connect(url, key);
    if (found) return found;
  }
}

say("\nPrestaShop za Codex\n===================");
const shops = [];
const add = (list) => {
  for (const x of list) {
    const i = shops.findIndex((y) => y.name === x.name);
    if (i >= 0) shops[i] = x;
    else shops.push(x);
  }
};
let sources = options("url").map((url, i) => ({
  url,
  key: (
    process.env[i ? `PRESTASHOP_KEY_${i + 1}` : "PRESTASHOP_KEY"] || ""
  ).trim(),
}));
if (!sources.length && oldShops.length) {
  say(
    `Shranjeno: ${oldShops.map((x) => x.name || shopName(x.url)).join(", ")}`,
  );
  if (!tty || !/^n/i.test(await ask("Enter = obdržim, n = vpišem na novo: ")))
    sources = oldShops;
}
const tried = new Set();
for (const { url, key } of sources) {
  let clean;
  try {
    clean = normaliseUrl(url);
  } catch (e) {
    say(`Naslov ni v redu: ${e.message}`);
    process.exit(1);
  }
  if (!key) {
    say(`Manjka ključ za ${clean}.`);
    process.exit(1);
  }
  if (tried.has(clean + " " + key)) continue; // several shops with one address and key
  tried.add(clean + " " + key);
  add((await connect(clean, key)) || []);
}
if (!shops.length) add(await typeShop());
while (
  tty &&
  !options("url").length &&
  (await yes("\nDodam še eno trgovino z drugim naslovom ali ključem? (d/N) "))
)
  add(await typeShop());
if (!shops.length) {
  say("Ni nobene trgovine. Ničesar nisem spremenil.");
  process.exit(1);
}

let mode = option("mode");
if (!mode && tty) {
  say(
    "\nKaj sme Codex?\n  1  samo brati (priporočeno za začetek)\n  2  brati in po potrditvi spreminjati\n  3  isto kot 2 in po potrditvi tudi brisati",
  );
  const current = { read: "1", write: "2", full: "3" }[old.mode] || "1";
  mode = { 1: "read", 2: "write", 3: "full" }[
    (await ask(`Izbira [${current}]: `)) || current
  ];
}
mode ||= old.mode || "read";
if (!["read", "write", "full"].includes(mode)) {
  say("Neznana izbira.");
  process.exit(1);
}

const existing = readCodex();
const rest = existing.replace(BLOCK, "\n");
if (
  /^\s*\[mcp_servers\.["']?prestashop["']?[\].]/m.test(rest) ||
  /^\s*mcp_servers\s*=/m.test(rest)
) {
  say(
    `\nV ${CODEX} je že drugačen vnos za prestashop ali mcp_servers. Ničesar nisem spremenil. Odstrani ga in poskusi znova.`,
  );
  process.exit(1);
}

mkdirSync(APP, { recursive: true });
copyFileSync(join(HERE, "server.mjs"), join(APP, "server.mjs"));
copyFileSync(join(HERE, "install.mjs"), join(APP, "install.mjs"));
mkdirSync(SKILL, { recursive: true });
copyFileSync(
  join(HERE, "skill", "prestashop-connector", "SKILL.md"),
  join(SKILL, "SKILL.md"),
);
const {
  url: _url,
  key: _key,
  shop_id: _id,
  name: _name,
  same_prestashop: _same,
  ...rest_of_settings
} = old; // older settings had one shop at the top
writeFileSync(
  CONFIG,
  JSON.stringify({ ...rest_of_settings, mode, shops }, null, 2) + "\n",
  { mode: 0o600 },
);

// JSON strings are valid TOML basic strings, so Windows backslashes are escaped correctly.
const block = `${BEGIN}
[mcp_servers.prestashop]
command = ${JSON.stringify(process.execPath)}
args = [${JSON.stringify(join(APP, "server.mjs"))}]
startup_timeout_sec = 30
tool_timeout_sec = 600

[mcp_servers.prestashop.tools.prestashop_apply_changes]
approval_mode = "prompt"
${END}
`;
writeCodex(`${rest.trimEnd()}${rest.trim() ? "\n\n" : ""}${block}`);

say(`\nTrgovine: ${shops.map((x) => x.name).join(", ")}`);
say("Končano. Zapri in znova odpri Codex, potem ga vprašaj:");
say('  "Preveri povezavo s trgovino in povej, kaj lahko delaš."');
say(`\nNastavitve: ${CONFIG}`);
say(`Spremembe:  ${join(HOME_DIR, "history.jsonl")}`);
