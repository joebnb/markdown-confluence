# Markdown to Microsoft Word (DOCX) Support Implementation Plan

## Context

The current codebase supports converting Markdown to Confluence Storage Format (XHTML). The user wants to add support for converting Markdown to Microsoft Word (`.docx`) format.

The existing architecture uses:
- `parser.ts`: Parses Markdown into an AST
- `types.ts`: TypeScript interfaces for AST nodes
- `converters/index.ts`: Converter registry mapping node types to output format
- `index.ts`: Main entry point

## Approach

Use the `docx` npm package (most popular Word document generator for JavaScript/TypeScript) to create Word documents. This library provides a clean API for generating `.docx` files.

## Implementation Steps

### 1. Add dependency

```bash
npm install docx
```

### 2. Create new converter module

**File: `src/converters/docx.ts`**

Create a converter that transforms AST nodes to docx Paragraph/Text elements:

| Markdown Node | docx Element |
|--------------|--------------|
| heading | `Paragraph` with `HeadingLevel` |
| paragraph | `Paragraph` |
| text | `TextRun` |
| strong | `TextRun` with `bold: true` |
| emphasis | `TextRun` with `italics: true` |
| strikethrough | `TextRun` with `strike: true` |
| code | `TextRun` with `shading` style |
| codeBlock | `Paragraph` with `shading` style |
| link | `ExternalHyperlink` |
| image | `ImageRun` |
| list | `Paragraph` with `bullet/numbering` |
| blockquote | `Paragraph` with indent |
| thematicBreak | `Paragraph` with border |
| table | `Table` with `TableRow`/`TableCell` |

### 3. Update entry point

**File: `src/index.ts`**

Add new export:
```typescript
export { markdownToDocx } from './converters/docx.js';
```

### 4. Add unit tests

**File: `test/docx.test.ts`**

Test each converter function.

## Files to Modify

| File | Change |
|------|--------|
| `package.json` | Add `docx` dependency |
| `src/converters/docx.ts` | New file - DOCX converter |
| `src/index.ts` | Export `markdownToDocx` function |
| `test/docx.test.ts` | New file - unit tests |

## API Usage

```typescript
import { markdownToDocx } from 'markdown-to-confluence';
import { Packer } from 'docx';

const markdown = '# Hello World\n\nThis is **bold** text.';

// Returns a Document object from docx library
const doc = markdownToDocx(markdown);

// Generate .docx file
const buffer = await Packer.toBuffer(doc);
// or: const blob = await Packer.toBlob(doc);
```

## Verification

1. Run `npm test` to ensure all tests pass
2. Manual test: convert a sample Markdown file and open in Microsoft Word/Google Docs
3. Verify all elements render correctly:
   - Headings with proper levels
   - Bold/italic/strikethrough text
   - Code blocks with monospace font
   - Links are clickable
   - Lists render correctly
   - Tables display properly
