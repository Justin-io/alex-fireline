#!/usr/bin/env python3
"""Generates exact AST-verified function-by-function and line-by-line markdown atlas for all Python scripts."""

from __future__ import annotations

import ast
import pathlib
from typing import List

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "documentation" / "24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS"


def format_arg(a: ast.arg, default: ast.expr | None = None) -> str:
    ann = f": {ast.unparse(a.annotation)}" if a.annotation else ""
    dfl = f" = {ast.unparse(default)}" if default is not None else ""
    return f"{a.arg}{ann}{dfl}"


def format_signature(node: ast.FunctionDef | ast.AsyncFunctionDef) -> str:
    args = node.args
    parts: List[str] = []
    n_pos = len(args.args)
    n_def = len(args.defaults)
    for i, a in enumerate(args.args):
        di = i - (n_pos - n_def)
        parts.append(format_arg(a, args.defaults[di] if di >= 0 else None))
    if args.vararg:
        parts.append(f"*{format_arg(args.vararg)}")
    for a, d in zip(args.kwonlyargs, args.kw_defaults):
        parts.append(format_arg(a, d))
    if args.kwarg:
        parts.append(f"**{format_arg(args.kwarg)}")
    ret = f" -> {ast.unparse(node.returns)}" if node.returns else ""
    prefix = "async def " if isinstance(node, ast.AsyncFunctionDef) else "def "
    return f"{prefix}{node.name}({', '.join(parts)}){ret}"


def summarize_calls(node: ast.AST) -> List[str]:
    names = set()
    for sub in ast.walk(node):
        if isinstance(sub, ast.Call):
            if isinstance(sub.func, ast.Name):
                names.add(sub.func.id)
            elif isinstance(sub.func, ast.Attribute):
                names.add(sub.func.attr)
    return sorted(names)[:25]


def generate_file_doc(src_path: pathlib.Path) -> tuple[str, int, int]:
    rel = src_path.relative_to(ROOT).as_posix()
    text = src_path.read_text(encoding="utf-8")
    lines = text.splitlines()
    tree = ast.parse(text, filename=rel)

    imports: List[str] = []
    constants: List[tuple[int, int, str]] = []
    symbols: List[str] = []
    sym_count = 0

    for node in tree.body:
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            imports.append(f"- `L{node.lineno}`: `{ast.unparse(node)}`")
        elif isinstance(node, (ast.Assign, ast.AnnAssign)):
            if isinstance(node, ast.Assign):
                names = [ast.unparse(t) for t in node.targets]
                val_s = ast.unparse(node.value)
                if len(val_s) > 100:
                    val_s = val_s[:97] + "..."
                constants.append((node.lineno, node.end_lineno or node.lineno, f"{', '.join(names)} = {val_s}"))
            else:
                tgt = ast.unparse(node.target)
                ann = ast.unparse(node.annotation)
                val_s = ast.unparse(node.value) if node.value else ""
                if len(val_s) > 90:
                    val_s = val_s[:87] + "..."
                constants.append((node.lineno, node.end_lineno or node.lineno, f"{tgt}: {ann}" + (f" = {val_s}" if val_s else "")))
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            sym_count += 1
            sig = format_signature(node)
            doc = ast.get_docstring(node) or "*(no docstring)*"
            doc_first = doc.replace("\n", " ").strip()[:280]
            callees = summarize_calls(node)
            end_ln = node.end_lineno or node.lineno
            nested = [n.name for n in ast.walk(node) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) and n is not node]
            # Collect top-level statements inside function body
            stmts = []
            for st in node.body:
                if isinstance(st, ast.Expr) and isinstance(st.value, ast.Constant) and isinstance(st.value.value, str):
                    continue
                s_end = st.end_lineno or st.lineno
                kind = type(st).__name__
                preview = lines[st.lineno - 1].strip().replace("|", "\\|")
                if len(preview) > 110:
                    preview = preview[:107] + "..."
                stmts.append(f"| `L{st.lineno}–L{s_end}` | `{kind}` | `{preview}` |")
            block = [
                f"### `{node.name}` (`L{node.lineno}–L{end_ln}`, {end_ln - node.lineno + 1} lines)",
                f"```python\n{sig}\n```",
                f"- **Purpose**: {doc_first}",
                f"- **Calls**: {', '.join(f'`{c}`' for c in callees) if callees else '*(none)*'}",
            ]
            if nested:
                block.append(f"- **Nested functions**: {', '.join(f'`{n}`' for n in sorted(set(nested)))}")
            if stmts:
                block.append("\n| Lines | AST Node | Opening Code |\n|---|---|---|")
                block.extend(stmts)
            symbols.append("\n".join(block))
        elif isinstance(node, ast.ClassDef):
            sym_count += 1
            end_ln = node.end_lineno or node.lineno
            bases = ", ".join(ast.unparse(b) for b in node.bases)
            doc = (ast.get_docstring(node) or "").replace("\n", " ").strip()[:240]
            methods = []
            for m in node.body:
                if isinstance(m, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    methods.append(f"- `{format_signature(m)}` (`L{m.lineno}–L{m.end_lineno or m.lineno}`)")
            symbols.append(
                f"### Class `{node.name}({bases})` (`L{node.lineno}–L{end_ln}`)\n"
                + (f"- **Doc**: {doc}\n" if doc else "")
                + ("\n".join(methods) if methods else "*(no methods)*")
            )

    # Full numbered line-by-line code index (exact source reference)
    numbered = "\n".join(f"{i:4d} | {ln}" for i, ln in enumerate(lines, 1))
    mod_doc = (ast.get_docstring(tree) or "*(no module docstring)*").strip()

    md = [
        f"# Line-by-Line Atlas: `{rel}`",
        "",
        f"- **File**: [`{rel}`](../../{rel})",
        f"- **Total Lines**: `{len(lines)}`",
        f"- **Top-Level Functions / Classes**: `{sym_count}`",
        f"- **Imports**: `{len(imports)}`",
        f"- **Top-Level Constants / Assignments**: `{len(constants)}`",
        "",
        "## Module Purpose",
        mod_doc,
        "",
        "## Imports",
        "\n".join(imports) if imports else "*(none)*",
        "",
        "## Top-Level Constants & Assignments",
    ]
    if constants:
        md.append("| Lines | Binding |\n|---|---|")
        for s_ln, e_ln, desc in constants:
            md.append(f"| `L{s_ln}–L{e_ln}` | `{desc.replace('|', '\\|')}` |")
    else:
        md.append("*(none)*")
    md.extend([
        "",
        "## Function-by-Function AST Breakdown",
        "\n\n".join(symbols) if symbols else "*(no top-level functions or classes)*",
        "",
        "## Complete Numbered Source Reference (Line-by-Line)",
        "```python",
        numbered,
        "```",
        "",
    ])

    safe_name = rel.replace("/", "__") + ".md"
    out_file = OUT_DIR / safe_name
    out_file.write_text("\n".join(md), encoding="utf-8")
    return safe_name, len(lines), sym_count


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    py_files = sorted(p for p in (ROOT / "scripts").glob("*.py") if p.name not in ("generate_py_atlas.py",))
    for p in py_files:
        out_name, loc, syms = generate_file_doc(p)
        print(f"PY ATLAS: {out_name} ({loc} LOC, {syms} symbols)")


if __name__ == "__main__":
    main()
