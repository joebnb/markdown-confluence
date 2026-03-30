import { describe, it, expect } from 'vitest';
import { generateMarkdown } from '../../src/reverse/markdownGenerator.js';
import type { DocumentNode } from '../../src/types.js';

describe('generateMarkdown', () => {
  it('should generate empty document', () => {
    const ast: DocumentNode = { type: 'document', children: [] };
    const result = generateMarkdown(ast);
    expect(result).toBe('');
  });

  it('should generate heading', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'heading', depth: 1, children: [{ type: 'text', value: 'Title' }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('# Title\n\n');
  });

  it('should generate paragraph', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'paragraph', children: [{ type: 'text', value: 'Simple text' }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('Simple text\n\n');
  });

  it('should generate strong text', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: 'bold' }] }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('**bold**\n\n');
  });

  it('should generate emphasis text', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'paragraph', children: [{ type: 'emphasis', children: [{ type: 'text', value: 'italic' }] }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('*italic*\n\n');
  });

  it('should generate strikethrough text', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'paragraph', children: [{ type: 'strikethrough', children: [{ type: 'text', value: 'deleted' }] }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('~~deleted~~\n\n');
  });

  it('should generate inline code', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'paragraph', children: [{ type: 'code', value: 'code' }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('`code`\n\n');
  });

  it('should generate link', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'paragraph', children: [{ type: 'link', url: 'https://example.com', children: [{ type: 'text', value: 'Example' }] }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('[Example](https://example.com)\n\n');
  });

  it('should generate image', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'paragraph', children: [{ type: 'image', url: 'https://example.com/img.png', alt: 'Alt text' }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('![Alt text](https://example.com/img.png)\n\n');
  });

  it('should generate unordered list', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        {
          type: 'list', ordered: false, children: [
            { type: 'listItem', children: [{ type: 'text', value: 'Item 1' }] },
            { type: 'listItem', children: [{ type: 'text', value: 'Item 2' }] }
          ]
        }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toContain('- Item 1');
    expect(result).toContain('- Item 2');
  });

  it('should generate ordered list', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        {
          type: 'list', ordered: true, children: [
            { type: 'listItem', children: [{ type: 'text', value: 'First' }] },
            { type: 'listItem', children: [{ type: 'text', value: 'Second' }] }
          ]
        }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toContain('1. First');
    expect(result).toContain('1. Second');
  });

  it('should generate code block', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'codeBlock', language: 'javascript', value: 'const x = 1;' }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toContain('```javascript');
    expect(result).toContain('const x = 1;');
    expect(result).toContain('```');
  });

  it('should generate thematic break', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [{ type: 'thematicBreak' }]
    };
    const result = generateMarkdown(ast);
    expect(result).toBe('---\n\n');
  });

  it('should generate blockquote', () => {
    const ast: DocumentNode = {
      type: 'document',
      children: [
        { type: 'blockquote', children: [{ type: 'paragraph', children: [{ type: 'text', value: 'Quote here' }] }] }
      ]
    };
    const result = generateMarkdown(ast);
    expect(result).toContain('> Quote here');
  });
});
