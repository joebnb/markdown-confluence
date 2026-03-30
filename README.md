# markdown-to-confluence

Convert Markdown to Confluence Storage Format (XHTML).

## Installation

```bash
npm install markdown-to-confluence
```

## Usage

```typescript
import { convert, parse } from 'markdown-to-confluence';

const markdown = `
# Heading

This is a **bold** text with *italic* and ~~strikethrough~~.

- List item 1
- List item 2

\`\`\`javascript
console.log('Hello, World!');
\`\`\`
`;

const confluenceStorageFormat = convert(markdown);
console.log(confluenceStorageFormat);
```

## API

### `convert(markdown: string, options?: ConvertOptions): string`

Convert Markdown string to Confluence Storage Format XHTML.

#### Options

| Option | Type | Description |
|--------|------|-------------|
| `pageTitle` | `string` | Page title for internal links resolution |
| `spaceKey` | `string` | Space key for internal links |
| `baseUrl` | `string` | Base URL for relative links |

### `parse(markdown: string): DocumentNode`

Parse Markdown string to AST. Useful for advanced use cases.

### Types

```typescript
import type { MarkdownNode, ConvertOptions } from 'markdown-to-confluence';
```

## Supported Markdown Features

- **Headings** (h1 - h6)
- **Paragraphs**
- **Bold** (`**text**`)
- **Italic** (`*text*`)
- **Strikethrough** (`~~text~~`)
- **Inline code** (`` `code` ``)
- **Code blocks** with language (``` ```javascript )
- **Links** (`[text](url)`)
- **Images** (`![alt](url)`)
- **Ordered lists** (`1. item`)
- **Unordered lists** (`- item`)
- **Task lists** (`- [ ] task`, `- [x] done`)
- **Blockquotes** (`> quote`)
- **Thematic breaks** (`---`)
- **Tables** with alignment

## Example Output

Input:

```markdown
# Hello World

This is **bold** text.
```

Output:

```xml
<h1>Hello World</h1>
<p>This is <strong>bold</strong> text.</p>
```

## License

MIT
