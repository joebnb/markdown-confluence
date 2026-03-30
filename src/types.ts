/**
 * AST Node types for Markdown
 */

export type NodeType =
  | 'document'
  | 'heading'
  | 'paragraph'
  | 'text'
  | 'strong'
  | 'emphasis'
  | 'strikethrough'
  | 'code'
  | 'codeBlock'
  | 'link'
  | 'image'
  | 'list'
  | 'listItem'
  | 'blockquote'
  | 'thematicBreak'
  | 'table'
  | 'tableRow'
  | 'tableCell';

export interface BaseNode {
  type: NodeType;
}

export interface ParentNode extends BaseNode {
  children: MarkdownNode[];
}

export interface LiteralNode extends BaseNode {
  value: string;
}

export interface DocumentNode extends ParentNode {
  type: 'document';
}

export interface HeadingNode extends ParentNode {
  type: 'heading';
  depth: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface ParagraphNode extends ParentNode {
  type: 'paragraph';
}

export interface TextNode extends LiteralNode {
  type: 'text';
}

export interface StrongNode extends ParentNode {
  type: 'strong';
}

export interface EmphasisNode extends ParentNode {
  type: 'emphasis';
}

export interface StrikethroughNode extends ParentNode {
  type: 'strikethrough';
}

export interface InlineCodeNode extends LiteralNode {
  type: 'code';
}

export interface CodeBlockNode extends BaseNode {
  type: 'codeBlock';
  language?: string;
  value: string;
}

export interface LinkNode extends ParentNode {
  type: 'link';
  url: string;
  title?: string;
}

export interface ImageNode extends BaseNode {
  type: 'image';
  url: string;
  alt?: string;
  title?: string;
}

export interface ListNode extends ParentNode {
  type: 'list';
  ordered: boolean;
  start?: number;
}

export interface ListItemNode extends ParentNode {
  type: 'listItem';
  checked?: boolean; // For task lists
}

export interface BlockquoteNode extends ParentNode {
  type: 'blockquote';
}

export interface ThematicBreakNode extends BaseNode {
  type: 'thematicBreak';
}

export interface TableNode extends ParentNode {
  type: 'table';
}

export interface TableRowNode extends ParentNode {
  type: 'tableRow';
  isHeader?: boolean;
}

export interface TableCellNode extends ParentNode {
  type: 'tableCell';
  align?: 'left' | 'center' | 'right';
}

export type MarkdownNode =
  | DocumentNode
  | HeadingNode
  | ParagraphNode
  | TextNode
  | StrongNode
  | EmphasisNode
  | StrikethroughNode
  | InlineCodeNode
  | CodeBlockNode
  | LinkNode
  | ImageNode
  | ListNode
  | ListItemNode
  | BlockquoteNode
  | ThematicBreakNode
  | TableNode
  | TableRowNode
  | TableCellNode;

export type Converter<T extends MarkdownNode = MarkdownNode> = (
  node: T,
  convertChildren: (children: MarkdownNode[]) => string
) => string;

export interface ConvertOptions {
  /** Page title for internal links resolution */
  pageTitle?: string;
  /** Space key for internal links */
  spaceKey?: string;
  /** Base URL for relative links */
  baseUrl?: string;
}

export interface ReverseConvertOptions {
  /** Preserve Confluence-specific attributes as HTML comments */
  preserveConfluenceAttrs?: boolean;
  /** Markdown formatting preferences */
  markdown?: {
    /** Number of spaces for indentation (default: 2) */
    indentSize?: number;
    /** Use asterisks for emphasis/strong (default: true) */
    useAsterisks?: boolean;
    /** Code block style: fenced (```) or indented (default: 'fenced') */
    codeBlockStyle?: 'fenced' | 'indented';
  };
}
