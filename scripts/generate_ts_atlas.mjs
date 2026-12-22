#!/usr/bin/env node
// Generates exact structural function-by-function & line-by-line markdown atlas
// for every .ts / .tsx file in server.ts, server/, and src/ (TS 7 compatible, zero deps).

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "documentation", "24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS");
fs.mkdirSync(OUT_DIR, { recursive: true });

function walk(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx)$/.test(ent.name)) acc.push(full);
  }
  return acc;
}

const files = [
  path.join(ROOT, "server.ts"),
  ...walk(path.join(ROOT, "server")),
  ...walk(path.join(ROOT, "src")),
].sort();

function findBlockEnd(lines, startIdx) {
  let depth = 0;
  let seenOpen = false;
  let inSingle = false;
  let inDouble = false;
  let inTick = false;
  let inBlock = false;
  for (let i = startIdx; i < lines.length; i++) {
    const ln = lines[i];
    for (let j = 0; j < ln.length; j++) {
      const ch = ln[j];
      const nx = ln[j + 1];
      if (inBlock) {
        if (ch === "*" && nx === "/") { inBlock = false; j++; }
        continue;
      }
      if (!inSingle && !inDouble && !inTick) {
        if (ch === "/" && nx === "/") break;
        if (ch === "/" && nx === "*") { inBlock = true; j++; continue; }
      }
      if (ch === "\\" && (inSingle || inDouble || inTick)) { j++; continue; }
      if (!inDouble && !inTick && ch === "'") { inSingle = !inSingle; continue; }
      if (!inSingle && !inTick && ch === '"') { inDouble = !inDouble; continue; }
      if (!inSingle && !inDouble && ch === "`") { inTick = !inTick; continue; }
      if (inSingle || inDouble || inTick) continue;
      if (ch === "{") { depth++; seenOpen = true; }
      else if (ch === "}") {
        depth--;
        if (seenOpen && depth <= 0) return i + 1;
      }
    }
    if (!seenOpen && ln.trimEnd().endsWith(";")) return i + 1;
  }
  return Math.min(lines.length, startIdx + 1);
}

function leadingComment(lines, idx) {
  const out = [];
  for (let i = idx - 1; i >= Math.max(0, idx - 6); i--) {
    const t = lines[i].trim();
    if (t.startsWith("//")) out.unshift(t.replace(/^\/\/\s?/, ""));
    else if (t.startsWith("*") || t.startsWith("/*") || t.endsWith("*/")) {
      out.unshift(t.replace(/^\/?\*+\/?\s?/, "").replace(/\*\/$/, "").trim());
    } else if (t === "") continue;
    else break;
  }
  return out.filter(Boolean).join(" ").slice(0, 260);
}

function extractCalls(snippet) {
  const stop = new Set(["if", "for", "while", "switch", "catch", "function", "return", "typeof", "import", "from", "const", "let", "var", "new", "Array", "Object", "Math", "Number", "String", "Boolean", "JSON", "Set", "Map"]);
  const s = new Set();
  for (const m of snippet.matchAll(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g)) {
    if (!stop.has(m[1])) s.add(m[1]);
  }
  return [...s].sort().slice(0, 24);
}

function esc(s) {
  return s.replace(/\|/g, "\\|").trim();
}

const indexRows = [];
let totalLoc = 0;

for (const file of files) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const text = fs.readFileSync(file, "utf-8");
  const lines = text.split(/\r?\n/);
  totalLoc += lines.length;

  const imports = [];
  const types = [];
  const funcs = [];
  const constants = [];
  const routes = [];
  const tests = [];

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const t = ln.trim();
    const lnNum = i + 1;

    // Only inspect top-level (col 0) declarations for clean hierarchy
    if (/^import\b/.test(ln)) {
      const end = t.includes(";") ? lnNum : findBlockEnd(lines, i);
      imports.push(`- \`L${lnNum}–L${end}\`: \`${esc(lines.slice(i, end).join(" ")).slice(0, 145)}\``);
      continue;
    }

    const rMatch = ln.match(/^app\.(get|post|put|patch|delete)\("([^"]+)"/);
    if (rMatch) {
      const end = findBlockEnd(lines, i);
      routes.push(`| \`L${lnNum}–L${end}\` | \`${rMatch[1].toUpperCase()}\` | \`${rMatch[2]}\` |`);
      continue;
    }

    const testMatch = ln.match(/^test\("([^"]+)"/);
    if (testMatch) {
      const end = findBlockEnd(lines, i);
      tests.push(`| \`L${lnNum}–L${end}\` | ${esc(testMatch[1])} |`);
      continue;
    }

    const ifaceMatch = ln.match(/^(export\s+)?(interface|enum)\s+(\w+)/);
    if (ifaceMatch) {
      const end = findBlockEnd(lines, i);
      const doc = leadingComment(lines, i);
      const body = lines.slice(i + 1, end - 1).map((x) => x.trim()).filter((x) => x && !x.startsWith("//")).slice(0, 18);
      types.push(
        `### ${ifaceMatch[1] ? "export " : ""}${ifaceMatch[2]} \`${ifaceMatch[3]}\` (\`L${lnNum}–L${end}\`)\n` +
          (doc ? `- **Comment**: ${doc}\n` : "") +
          (body.length ? `- **Body (${end - lnNum - 1} lines)**: ${body.map((b) => `\`${esc(b).slice(0, 60)}\``).join(", ")}` : ""),
      );
      continue;
    }

    const typeMatch = ln.match(/^(export\s+)?type\s+(\w+)/);
    if (typeMatch) {
      const end = ln.includes(";") ? lnNum : findBlockEnd(lines, i);
      const doc = leadingComment(lines, i);
      types.push(
        `### ${typeMatch[1] ? "export " : ""}type \`${typeMatch[2]}\` (\`L${lnNum}–L${end}\`)\n` +
          (doc ? `- **Comment**: ${doc}\n` : "") +
          `\`\`\`ts\n${lines.slice(i, Math.min(end, i + 6)).join("\n")}\n\`\`\``,
      );
      continue;
    }

    const classMatch = ln.match(/^(export\s+)?(default\s+)?class\s+(\w+)/);
    if (classMatch) {
      const end = findBlockEnd(lines, i);
      const doc = leadingComment(lines, i);
      funcs.push(`### ${classMatch[1] ? "export " : ""}class \`${classMatch[3]}\` (\`L${lnNum}–L${end}\`, ${end - lnNum + 1} lines)\n${doc ? `- **Comment**: ${doc}\n` : ""}`);
      continue;
    }

    const fnMatch = ln.match(/^(export\s+)?(default\s+)?(async\s+)?function\s+(\w+)\s*(<[^>]*>)?\s*\(/);
    if (fnMatch) {
      const end = findBlockEnd(lines, i);
      const doc = leadingComment(lines, i);
      const sigLines = [];
      for (let k = i; k < Math.min(lines.length, i + 10); k++) {
        sigLines.push(lines[k]);
        if (lines[k].includes(") {") || lines[k].includes("): ") || lines[k].trimEnd().endsWith("{")) break;
      }
      const callees = extractCalls(lines.slice(i + 1, end).join("\n"));
      funcs.push(
        `### ${fnMatch[1] ? "export " : ""}${fnMatch[3] ? "async " : ""}function \`${fnMatch[4]}\` (\`L${lnNum}–L${end}\`, ${end - lnNum + 1} lines)\n` +
          `\`\`\`ts\n${sigLines.join("\n").replace(/\{\s*$/, "").trim()}\n\`\`\`\n` +
          (doc ? `- **Comment**: ${doc}\n` : "") +
          `- **Calls**: ${callees.length ? callees.map((c) => `\`${c}\``).join(", ") : "*(none)*"}`,
      );
      continue;
    }

    const varMatch = ln.match(/^(export\s+)?const\s+(\w+)\s*(=|:)/);
    if (varMatch) {
      const end = t.includes(";") && !t.includes("=> {") ? lnNum : findBlockEnd(lines, i);
      const doc = leadingComment(lines, i);
      if (lines.slice(i, Math.min(i + 3, lines.length)).join(" ").includes("=>")) {
        const callees = extractCalls(lines.slice(i + 1, end).join("\n"));
        funcs.push(
          `### ${varMatch[1] ? "export " : ""}const fn \`${varMatch[2]}\` (\`L${lnNum}–L${end}\`, ${end - lnNum + 1} lines)\n` +
            (doc ? `- **Comment**: ${doc}\n` : "") +
            `- **Calls**: ${callees.length ? callees.map((c) => `\`${c}\``).join(", ") : "*(none)*"}`,
        );
      } else {
        constants.push(`| \`L${lnNum}–L${end}\` | \`${varMatch[1] ? "export " : ""}${varMatch[2]}\` | \`${esc(t).slice(0, 100)}\` |`);
      }
    }
  }

  const numbered = lines.map((ln, idx) => `${String(idx + 1).padStart(4, " ")} | ${ln}`).join("\n");
  const lang = file.endsWith(".tsx") ? "tsx" : "ts";
  const safeName = rel.replace(/\//g, "__") + ".md";

  const md = [
    `# Line-by-Line Atlas: \`${rel}\``,
    "",
    `- **File**: [\`${rel}\`](../../${rel})`,
    `- **Total Lines**: \`${lines.length}\``,
    `- **Imports**: \`${imports.length}\` · **Types/Interfaces/Enums**: \`${types.length}\` · **Functions/Classes/Components**: \`${funcs.length}\` · **Constants**: \`${constants.length}\``,
    routes.length ? `- **Express Routes**: \`${routes.length}\`` : "",
    tests.length ? `- **Tests**: \`${tests.length}\`` : "",
    "",
    "## Imports",
    imports.length ? imports.join("\n") : "*(none)*",
    "",
    ...(routes.length ? ["## Express Route Handlers", "| Lines | Method | Path |", "|---|---|---|", ...routes, ""] : []),
    ...(tests.length ? ["## Registered Tests", "| Lines | Test Case |", "|---|---|", ...tests, ""] : []),
    ...(constants.length ? ["## Top-Level Constants & Bindings", "| Lines | Binding | Preview |", "|---|---|---|", ...constants, ""] : []),
    ...(types.length ? ["## Types, Interfaces & Enums", types.join("\n\n"), ""] : []),
    "## Function, Class & Component Breakdown",
    funcs.length ? funcs.join("\n\n") : "*(no top-level functions/classes)*",
    "",
    "## Complete Numbered Source Reference (Line-by-Line)",
    `\`\`\`${lang}`,
    numbered,
    "```",
    "",
  ]
    .filter((x) => x !== undefined)
    .join("\n");

  fs.writeFileSync(path.join(OUT_DIR, safeName), md, "utf-8");
  indexRows.push(`| [\`${rel}\`](./${safeName}) | ${lines.length} | ${types.length} | ${funcs.length} | ${routes.length} | ${tests.length} |`);
}

// Include Python atlas files in index too!
const pyFiles = fs.readdirSync(OUT_DIR).filter((f) => f.startsWith("scripts__") && f.endsWith(".py.md")).sort();
const pyRows = pyFiles.map((f) => {
  const rel = f.replace(/__/g, "/").replace(/\.md$/, "");
  const loc = fs.readFileSync(path.join(ROOT, rel), "utf-8").split(/\r?\n/).length;
  return `| [\`${rel}\`](./${f}) | ${loc} | — | *(Python AST)* | 0 | 0 |`;
});

fs.writeFileSync(
  path.join(OUT_DIR, "README.md"),
  [
    "# 24. Exhaustive Symbol & Line-by-Line Code Atlas",
    "",
    `Complete exact symbol index and numbered line-by-line source reference covering **${files.length} TS/TSX files (${totalLoc.toLocaleString()} LOC)** + **${pyFiles.length} Python scripts**.`,
    "",
    "## Python Trainers (Python `ast` module)",
    "| Source File | LOC | Types | Functions/Classes | Routes | Tests |",
    "|---|---|---|---|---|---|",
    ...pyRows,
    "",
    "## TypeScript / TSX Source, Server & Tests",
    "| Source File | LOC | Types | Functions/Classes | Routes | Tests |",
    "|---|---|---|---|---|---|",
    ...indexRows,
    "",
  ].join("\n"),
  "utf-8",
);

console.log(`TS ATLAS COMPLETE: ${files.length} files, ${totalLoc} LOC (+ ${pyFiles.length} Python files indexed)`);
