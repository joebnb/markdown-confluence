# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A TypeScript library that converts Markdown to Confluence Storage Format (XHTML) and vice versa. The library parses Markdown into an AST, then converts the AST to Confluence's XML format. It also supports reverse conversion (Confluence → Markdown).

## Development Commands

```bash
npm install          # Install dependencies
npm run build        # Compile TypeScript to dist/
npm run dev          # Watch mode compilation
npm test             # Run all tests with vitest
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage
npm run clean        # Remove dist/ directory
```

To run a single test file:
```bash
npx vitest run test/index.test.ts
```

To run a specific test by name:
```bash
npx vitest run -t "should convert heading"
```

## Architecture

The codebase uses an AST-based conversion pipeline:

```
Markdown → Parser → AST (MarkdownNode) → Converter → Confluence XHTML
                    ↓
              Markdown Generator ← Parser ← Confluence XHTML
```

### Key Files

- `src/index.ts` - Main entry point, exports `convert()` and `confluenceToMarkdown()`
- `src/parser.ts` - Markdown parser, produces AST from Markdown string
- `src/types.ts` - TypeScript interfaces for all AST node types
- `src/converters/index.ts` - Converter registry, converts AST nodes to Confluence XML
- `src/reverse/` - Reverse conversion (Confluence → Markdown)
  - `confluenceParser.ts` - Parses Confluence XHTML to AST
  - `markdownGenerator.ts` - Generates Markdown from AST
- `src/utils.ts` - XML utilities: `escapeXml()`, `cdata()`, `element()`, `macro()`

### AST Node Types

All nodes extend `BaseNode` with a `type` field. Nodes are either:
- **Parent nodes** - have `children: MarkdownNode[]` (heading, paragraph, list, etc.)
- **Literal nodes** - have `value: string` (text, code, codeBlock)

## Important Conventions

### ES Modules
This project uses ES modules (`"type": "module"` in package.json). All imports must use `.js` extensions:
```typescript
import { parse } from './parser.js';  // Correct
import { parse } from './parser';     // Will fail at runtime
```

### Converter Pattern
Converters are pure functions registered in `src/converters/index.ts`:
```typescript
const converters: Record<string, Converter> = {
  heading: (node, convertChildren) => {
    const h = node as { depth: number; children: MarkdownNode[] };
    return `<h${h.depth}>${convertChildren(h.children)}</h${h.depth}>`;
  },
  // ...
};
```

### XML Safety
- Always use `escapeXml()` for text content to escape `<`, `>`, `&`, `"`, `'`
- Use `cdata()` for code block content to preserve formatting
- Use `element()` and `macro()` helpers from `src/utils.ts` for consistent XML generation

## Confluence Storage Format Reference

Confluence uses XHTML with special namespaces:
- `ac:` - Confluence macros (`<ac:structured-macro ac:name="code">`)
- `ri:` - Resource identifiers (`<ri:page ri:content-title="Page Title"/>`)

### Common Element Mappings

| Markdown | Confluence Format |
|----------|------------------|
| `**bold**` | `<strong>bold</strong>` |
| `*italic*` | `<em>italic</em>` |
| `` `code` `` | `<code>code</code>` |
| ` ```lang ` | `<ac:structured-macro ac:name="code">` with CDATA body |
| `[text](url)` | `<a href="url">` (external) or `<ac:link><ri:page>` (internal) |
| `![alt](url)` | `<ac:image>` with `<url>` or `<ri:attachment>` |

### Code Block Structure
```xml
<ac:structured-macro ac:name="code">
  <ac:parameter ac:name="language">javascript</ac:parameter>
  <ac:plain-text-body><![CDATA[code here]]></ac:plain-text-body>
</ac:structured-macro>
```

## References

- [Confluence Storage Format](https://confluence.atlassian.com/doc/confluence-storage-format-790796544.html)
- [Confluence Macros](https://confluence.atlassian.com/doc/macros-139386.html)
- [CommonMark Spec](https://spec.commonmark.org/)
- [GitHub Flavored Markdown](https://github.github.com/gfm/)
