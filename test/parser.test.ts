import { describe, it, expect } from 'vitest';
import { parse, parseInline } from '../src/parser.js';

describe('parseInline', () => {
  it('should parse plain text', () => {
    const result = parseInline('hello world');
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ type: 'text', value: 'hello world' });
  });

  it('should parse strong text', () => {
    const result = parseInline('**bold**');
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('strong');
  });

  it('should parse emphasis text', () => {
    const result = parseInline('*italic*');
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('emphasis');
  });

  it('should parse strikethrough', () => {
    const result = parseInline('~~deleted~~');
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('strikethrough');
  });

  it('should parse inline code', () => {
    const result = parseInline('`code`');
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ type: 'code', value: 'code' });
  });

  it('should parse link', () => {
    const result = parseInline('[example](https://example.com)');
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('link');
    expect((result[0] as any).url).toBe('https://example.com');
  });

  it('should parse image', () => {
    const result = parseInline('![alt text](https://example.com/img.png)');
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('image');
    expect((result[0] as any).alt).toBe('alt text');
  });

  it('should parse mixed content', () => {
    const result = parseInline('hello **bold** and *italic*');
    expect(result).toHaveLength(4);
    expect(result[0]).toEqual({ type: 'text', value: 'hello ' });
    expect(result[1].type).toBe('strong');
    expect(result[2]).toEqual({ type: 'text', value: ' and ' });
    expect(result[3].type).toBe('emphasis');
  });
});

describe('parse', () => {
  it('should parse empty document', () => {
    const result = parse('');
    expect(result.type).toBe('document');
    expect(result.children).toHaveLength(0);
  });

  it('should parse heading', () => {
    const result = parse('# Heading 1');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('heading');
    expect((result.children[0] as any).depth).toBe(1);
  });

  it('should parse heading levels', () => {
    for (let i = 1; i <= 6; i++) {
      const result = parse(`${'#'.repeat(i)} Heading`);
      expect(result.children[0].type).toBe('heading');
      expect((result.children[0] as any).depth).toBe(i);
    }
  });

  it('should parse paragraph', () => {
    const result = parse('This is a paragraph.');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('paragraph');
  });

  it('should parse unordered list', () => {
    const result = parse('- Item 1\n- Item 2\n- Item 3');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('list');
    expect((result.children[0] as any).ordered).toBe(false);
    expect((result.children[0] as any).children).toHaveLength(3);
  });

  it('should parse ordered list', () => {
    const result = parse('1. First\n2. Second\n3. Third');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('list');
    expect((result.children[0] as any).ordered).toBe(true);
  });

  it('should parse code block', () => {
    const result = parse('```javascript\nconst x = 1;\n```');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('codeBlock');
    expect((result.children[0] as any).language).toBe('javascript');
    expect((result.children[0] as any).value).toBe('const x = 1;');
  });

  it('should parse code block without language', () => {
    const result = parse('```\nplain code\n```');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('codeBlock');
    expect((result.children[0] as any).language).toBeUndefined();
  });

  it('should parse thematic break', () => {
    const result = parse('---');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('thematicBreak');
  });

  it('should parse blockquote', () => {
    const result = parse('> This is a quote\n> Second line');
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('blockquote');
  });

  it('should parse table', () => {
    const markdown = `| Header 1 | Header 2 |
|----------|----------|
| Cell 1   | Cell 2   |
| Cell 3   | Cell 4   |`;

    const result = parse(markdown);
    expect(result.children).toHaveLength(1);
    expect(result.children[0].type).toBe('table');
    expect((result.children[0] as any).children).toHaveLength(3); // header + 2 rows
  });

  it('should parse multiple blocks', () => {
    const result = parse('# Title\n\nParagraph here.');
    expect(result.children).toHaveLength(2);
    expect(result.children[0].type).toBe('heading');
    expect(result.children[1].type).toBe('paragraph');
  });
});
