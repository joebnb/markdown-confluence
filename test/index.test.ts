import { describe, it, expect } from 'vitest';
import { markdownToConfluence } from '../src/index.js';

describe('markdownToConfluence', () => {
  it('should convert plain text', () => {
    const result = markdownToConfluence('Hello world');
    expect(result).toBe('<p>Hello world</p>');
  });

  it('should convert heading', () => {
    expect(markdownToConfluence('# Heading 1')).toBe('<h1>Heading 1</h1>');
    expect(markdownToConfluence('## Heading 2')).toBe('<h2>Heading 2</h2>');
    expect(markdownToConfluence('### Heading 3')).toBe('<h3>Heading 3</h3>');
  });

  it('should convert text formatting', () => {
    expect(markdownToConfluence('**bold**')).toBe('<p><strong>bold</strong></p>');
    expect(markdownToConfluence('*italic*')).toBe('<p><em>italic</em></p>');
    expect(markdownToConfluence('~~strikethrough~~')).toBe('<p><s>strikethrough</s></p>');
    expect(markdownToConfluence('`code`')).toBe('<p><code>code</code></p>');
  });

  it('should convert mixed formatting', () => {
    const result = markdownToConfluence('**bold** and *italic*');
    expect(result).toBe('<p><strong>bold</strong> and <em>italic</em></p>');
  });

  it('should convert external link', () => {
    const result = markdownToConfluence('[Example](https://example.com)');
    expect(result).toBe('<p><a href="https://example.com">Example</a></p>');
  });

  it('should convert internal link', () => {
    const result = markdownToConfluence('[Page Title](Some Page)');
    expect(result).toContain('<ac:link>');
    expect(result).toContain('<ri:page ri:content-title="Some Page"/>');
  });

  it('should convert image', () => {
    const result = markdownToConfluence('![Alt text](https://example.com/img.png)');
    expect(result).toContain('<ac:image>');
    expect(result).toContain('<url>https://example.com/img.png</url>');
    expect(result).toContain('<ac:caption>Alt text</ac:caption>');
  });

  it('should convert unordered list', () => {
    const result = markdownToConfluence('- Item 1\n- Item 2');
    expect(result).toBe('<ul><li>Item 1</li><li>Item 2</li></ul>');
  });

  it('should convert ordered list', () => {
    const result = markdownToConfluence('1. First\n2. Second');
    expect(result).toBe('<ol><li>First</li><li>Second</li></ol>');
  });

  it('should convert code block', () => {
    const result = markdownToConfluence('```javascript\nconst x = 1;\n```');
    expect(result).toContain('<ac:structured-macro ac:name="code">');
    expect(result).toContain('<ac:parameter ac:name="language">javascript</ac:parameter>');
    expect(result).toContain('<![CDATA[const x = 1;]]>');
  });

  it('should convert thematic break', () => {
    const result = markdownToConfluence('---');
    expect(result).toBe('<hr/>');
  });

  it('should convert blockquote', () => {
    const result = markdownToConfluence('> Quote here');
    expect(result).toBe('<blockquote><p>Quote here</p></blockquote>');
  });

  it('should convert table', () => {
    const markdown = `| Header 1 | Header 2 |
|----------|----------|
| Cell 1   | Cell 2   |`;

    const result = markdownToConfluence(markdown);
    expect(result).toContain('<table>');
    expect(result).toContain('<tbody>');
    expect(result).toContain('<tr>');
    expect(result).toContain('<td>');
  });

  it('should escape special characters', () => {
    const result = markdownToConfluence('Use <tag> & "quotes"');
    expect(result).toContain('&lt;');
    expect(result).toContain('&gt;');
    expect(result).toContain('&amp;');
    expect(result).toContain('&quot;');
  });

  it('should convert complex document', () => {
    const markdown = `# Main Title

This is an introduction paragraph.

## Section 1

Some text with **bold** and *italic*.

\`\`\`python
def hello():
    print("Hello")
\`\`\`

- List item 1
- List item 2

[Link](https://example.com)`;

    const result = markdownToConfluence(markdown);
    expect(result).toContain('<h1>Main Title</h1>');
    expect(result).toContain('<h2>Section 1</h2>');
    expect(result).toContain('<strong>bold</strong>');
    expect(result).toContain('<em>italic</em>');
    expect(result).toContain('<ac:structured-macro ac:name="code">');
    expect(result).toContain('<ul>');
    expect(result).toContain('<a href="https://example.com">');
  });
});
