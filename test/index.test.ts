import { describe, it, expect } from 'vitest';
import { convert } from '../src/index.js';

describe('convert', () => {
  it('should convert plain text', () => {
    const result = convert('Hello world');
    expect(result).toBe('<p>Hello world</p>');
  });

  it('should convert heading', () => {
    expect(convert('# Heading 1')).toBe('<h1>Heading 1</h1>');
    expect(convert('## Heading 2')).toBe('<h2>Heading 2</h2>');
    expect(convert('### Heading 3')).toBe('<h3>Heading 3</h3>');
  });

  it('should convert text formatting', () => {
    expect(convert('**bold**')).toBe('<p><strong>bold</strong></p>');
    expect(convert('*italic*')).toBe('<p><em>italic</em></p>');
    expect(convert('~~strikethrough~~')).toBe('<p><s>strikethrough</s></p>');
    expect(convert('`code`')).toBe('<p><code>code</code></p>');
  });

  it('should convert mixed formatting', () => {
    const result = convert('**bold** and *italic*');
    expect(result).toBe('<p><strong>bold</strong> and <em>italic</em></p>');
  });

  it('should convert external link', () => {
    const result = convert('[Example](https://example.com)');
    expect(result).toBe('<p><a href="https://example.com">Example</a></p>');
  });

  it('should convert internal link', () => {
    const result = convert('[Page Title](Some Page)');
    expect(result).toContain('<ac:link>');
    expect(result).toContain('<ri:page ri:content-title="Some Page"/>');
  });

  it('should convert image', () => {
    const result = convert('![Alt text](https://example.com/img.png)');
    expect(result).toContain('<ac:image>');
    expect(result).toContain('<url>https://example.com/img.png</url>');
    expect(result).toContain('<ac:caption>Alt text</ac:caption>');
  });

  it('should convert unordered list', () => {
    const result = convert('- Item 1\n- Item 2');
    expect(result).toBe('<ul><li>Item 1</li><li>Item 2</li></ul>');
  });

  it('should convert ordered list', () => {
    const result = convert('1. First\n2. Second');
    expect(result).toBe('<ol><li>First</li><li>Second</li></ol>');
  });

  it('should convert code block', () => {
    const result = convert('```javascript\nconst x = 1;\n```');
    expect(result).toContain('<ac:structured-macro ac:name="code">');
    expect(result).toContain('<ac:parameter ac:name="language">javascript</ac:parameter>');
    expect(result).toContain('<![CDATA[const x = 1;]]>');
  });

  it('should convert thematic break', () => {
    const result = convert('---');
    expect(result).toBe('<hr/>');
  });

  it('should convert blockquote', () => {
    const result = convert('> Quote here');
    expect(result).toBe('<blockquote><p>Quote here</p></blockquote>');
  });

  it('should convert table', () => {
    const markdown = `| Header 1 | Header 2 |
|----------|----------|
| Cell 1   | Cell 2   |`;

    const result = convert(markdown);
    expect(result).toContain('<table>');
    expect(result).toContain('<tbody>');
    expect(result).toContain('<tr>');
    expect(result).toContain('<td>');
  });

  it('should escape special characters', () => {
    const result = convert('Use <tag> & "quotes"');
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

    const result = convert(markdown);
    expect(result).toContain('<h1>Main Title</h1>');
    expect(result).toContain('<h2>Section 1</h2>');
    expect(result).toContain('<strong>bold</strong>');
    expect(result).toContain('<em>italic</em>');
    expect(result).toContain('<ac:structured-macro ac:name="code">');
    expect(result).toContain('<ul>');
    expect(result).toContain('<a href="https://example.com">');
  });
});
