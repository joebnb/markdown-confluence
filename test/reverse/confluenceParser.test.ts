import { describe, it, expect } from 'vitest';
import { parseConfluence } from '../../src/reverse/confluenceParser.js';

describe('parseConfluence', () => {
  it('should parse empty content', () => {
    const result = parseConfluence('');
    expect(result.type).toBe('document');
    expect(result.children).toHaveLength(0);
  });

  it('should parse heading', () => {
    const result = parseConfluence('<h1>Heading 1</h1>');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('heading');
    expect((result.children[0] as any).depth).toBe(1);
  });

  it('should parse paragraph', () => {
    const result = parseConfluence('<p>Simple paragraph</p>');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('paragraph');
  });

  it('should parse strong text', () => {
    const result = parseConfluence('<p><strong>bold</strong></p>');
    expect(result.children[0].type).toBe('paragraph');
    const para = result.children[0] as any;
    expect(para.children[0].type).toBe('strong');
  });

  it('should parse emphasis text', () => {
    const result = parseConfluence('<p><em>italic</em></p>');
    const para = result.children[0] as any;
    expect(para.children[0].type).toBe('emphasis');
  });

  it('should parse inline code', () => {
    const result = parseConfluence('<p><code>code</code></p>');
    const para = result.children[0] as any;
    expect(para.children[0].type).toBe('code');
  });

  it('should parse external link', () => {
    const result = parseConfluence('<p><a href="https://example.com">Example</a></p>');
    const para = result.children[0] as any;
    expect(para.children[0].type).toBe('link');
    expect(para.children[0].url).toBe('https://example.com');
  });

  it('should parse unordered list', () => {
    const result = parseConfluence('<ul><li>Item 1</li><li>Item 2</li></ul>');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('list');
    expect((result.children[0] as any).ordered).toBe(false);
  });

  it('should parse ordered list', () => {
    const result = parseConfluence('<ol><li>First</li><li>Second</li></ol>');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('list');
    expect((result.children[0] as any).ordered).toBe(true);
  });

  it('should parse code macro', () => {
    const xhtml = `<ac:structured-macro ac:name="code">
      <ac:parameter ac:name="language">javascript</ac:parameter>
      <ac:plain-text-body><![CDATA[const x = 1;]]></ac:plain-text-body>
    </ac:structured-macro>`;
    const result = parseConfluence(xhtml);
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('codeBlock');
    expect((result.children[0] as any).language).toBe('javascript');
  });

  it('should parse table', () => {
    const xhtml = `<table><tbody>
      <tr><th>Header 1</th><th>Header 2</th></tr>
      <tr><td>Cell 1</td><td>Cell 2</td></tr>
    </tbody></table>`;
    const result = parseConfluence(xhtml);
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('table');
  });

  it('should parse thematic break', () => {
    const result = parseConfluence('<hr/>');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('thematicBreak');
  });

  it('should parse blockquote', () => {
    const result = parseConfluence('<blockquote><p>Quote here</p></blockquote>');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('blockquote');
  });
});
