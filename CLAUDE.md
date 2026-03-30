# markdown-to-confluence

A TypeScript library to convert Markdown to Confluence Storage Format (XHTML).

## Project Overview

This library converts Markdown syntax to Confluence Storage Format XML, enabling seamless content migration to Atlassian Confluence.

## Confluence Storage Format Reference

Confluence Storage Format is an XHTML-based format. All content must be wrapped in proper root elements:

```xml
<ac:structured-macro ac:name="details">
  <ac:parameter ac:name="key">value</ac:parameter>
  <ac:rich-text-body>content</ac:rich-text-body>
</ac:structured-macro>
```

### Namespaces

- `ac:` - Confluence macros (https://confluence.atlassian.com/schema/ac)
- `ri:` - Resource identifiers for links/attachments

### Element Mapping

#### Text Formatting

| Markdown | Confluence Storage |
|----------|-------------------|
| `**bold**` | `<strong>bold</strong>` |
| `*italic*` or `_italic_` | `<em>italic</em>` |
| `~~strikethrough~~` | `<s>strikethrough</s>` |
| `` `code` `` | `<code>code</code>` |

#### Headings

```xml
<h1>Heading 1</h1>
<h2>Heading 2</h2>
<!-- etc through h6 -->
```

#### Paragraphs

```xml
<p>Paragraph text</p>
```

#### Lists

Unordered:
```xml
<ul>
  <li>Item 1</li>
  <li>Item 2</li>
</ul>
```

Ordered:
```xml
<ol>
  <li>Item 1</li>
  <li>Item 2</li>
</ol>
```

Task lists:
```xml
<ac:structured-macro ac:name="tasklist">
  <ac:parameter ac:name="title">Tasks</ac:parameter>
</ac:structured-macro>
```

#### Code Blocks

Standard code block:
```xml
<ac:structured-macro ac:name="code">
  <ac:parameter ac:name="language">javascript</ac:parameter>
  <ac:plain-text-body><![CDATA[code here]]></ac:plain-text-body>
</ac:structured-macro>
```

Supported languages: java, javascript, python, sql, xml, html, css, bash, etc.

#### Links

External link:
```xml
<a href="https://example.com">Link Text</a>
```

Internal page link:
```xml
<ac:link>
  <ri:page ri:content-title="Page Title"/>
  <ac:plain-text-link-body>Link Text</ac:plain-text-link-body>
</ac:link>
```

#### Images

```xml
<ac:image>
  <ri:attachment ri:filename="image.png"/>
  <ac:caption>Image Caption</ac:caption>
</ac:image>
```

Or external:
```xml
<ac:image>
  <url>https://example.com/image.png</url>
</ac:image>
```

#### Tables

```xml
<table>
  <tbody>
    <tr>
      <th>Header 1</th>
      <th>Header 2</th>
    </tr>
    <tr>
      <td>Cell 1</td>
      <td>Cell 2</td>
    </tr>
  </tbody>
</table>
```

#### Info/Warn/Tip/Note Panels

```xml
<ac:structured-macro ac:name="info">
  <ac:rich-text-body>Information content</ac:rich-text-body>
</ac:structured-macro>

<ac:structured-macro ac:name="note">
  <ac:rich-text-body>Note content</ac:rich-text-body>
</ac:structured-macro>

<ac:structured-macro ac:name="warning">
  <ac:rich-text-body>Warning content</ac:rich-text-body>
</ac:structured-macro>

<ac:structured-macro ac:name="tip">
  <ac:rich-text-body>Tip content</ac:rich-text-body>
</ac:structured-macro>
```

#### Expand/Collapse Sections

```xml
<ac:structured-macro ac:name="expand">
  <ac:parameter ac:name="title">Click to expand</ac:parameter>
  <ac:rich-text-body>Hidden content</ac:rich-text-body>
</ac:structured-macro>
```

#### Toc (Table of Contents)

```xml
<ac:structured-macro ac:name="toc">
  <ac:parameter ac:name="printable">false</ac:parameter>
  <ac:parameter ac:name="style">disc</ac:parameter>
</ac:structured-macro>
```

## Development Commands

```bash
# Install dependencies
npm install

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Build the project
npm run build

# Build in watch mode
npm run dev

# Run linter
npm run lint

# Fix lint issues
npm run lint:fix
```

## Architecture

```
src/
├── index.ts              # Main entry point, exports convert()
├── parser.ts             # Markdown parser, produces AST
├── types.ts              # TypeScript interfaces for AST nodes
├── converters/           # Convert AST nodes to Confluence format
│   ├── index.ts          # Converter registry
│   ├── text.ts           # Text formatting converters
│   ├── blocks.ts         # Block elements (headings, paragraphs, lists)
│   ├── code.ts           # Code blocks
│   ├── links.ts          # Links and images
│   ├── tables.ts         # Tables
│   └── macros.ts         # Confluence macros (panels, expand, etc.)
└── utils.ts              # XML/HTML utility functions
```

## Implementation Guidelines

### Strict Compliance

1. **Always validate output** against Confluence Storage Format specification
2. **Escape special characters** properly in XML/CDATA sections
3. **Handle edge cases** for nested elements
4. **Support both CommonMark and GFM** (GitHub Flavored Markdown)

### Code Style

1. Pure functions for converters - easy to test
2. Comprehensive unit tests for each converter
3. Integration tests for full document conversion
4. Type-safe AST representation

### Testing Strategy

1. **Unit tests** - Each converter function
2. **Snapshot tests** - Full document conversions
3. **Edge case tests** - Malformed markdown, special characters
4. **Round-trip tests** - Verify structure preservation

## References

- [Confluence Storage Format](https://confluence.atlassian.com/doc/confluence-storage-format-790796544.html)
- [Confluence Macros](https://confluence.atlassian.com/doc/macros-139386.html)
- [CommonMark Spec](https://spec.commonmark.org/)
- [GitHub Flavored Markdown](https://github.github.com/gfm/)

## Agents

This project uses specialized agents for development workflows. See [.claude/agents.md](.claude/agents.md) for detailed agent definitions.

### Development Agent
Implements new features and converters following Confluence Storage Format specification.

**When to use:** Adding new Markdown element support, implementing converters, fixing bugs.

### Test Agent
Writes and runs tests, ensures code quality and correctness.

**When to use:** Adding tests, running tests, verifying conversion accuracy.
