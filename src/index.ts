/**
 * Convert Markdown to Confluence Storage Format and vice versa
 */

import { parse } from './parser.js';
import { convertNode } from './converters/index.js';
import { parseConfluence, generateMarkdown, confluenceToMarkdown } from './reverse/index.js';
import type { ConvertOptions } from './types.js';

// Forward exports
export { parse } from './parser.js';
export type { MarkdownNode, ConvertOptions, ReverseConvertOptions } from './types.js';

// Reverse conversion exports
export { parseConfluence, generateMarkdown, confluenceToMarkdown };

/**
 * Convert Markdown string to Confluence Storage Format (XHTML)
 *
 * @param markdown - Markdown content
 * @param options - Conversion options
 * @returns Confluence Storage Format XHTML
 */
export function markdownToConfluence(markdown: string, options: ConvertOptions = {}): string {
  const ast = parse(markdown);
  return convertNode(ast, options);
}

/**
 * Default export - markdownToConfluence for backward compatibility
 */
export default markdownToConfluence;

// Backward compatibility alias
export { markdownToConfluence as convert };
