/**
 * XML utility functions for Confluence Storage Format
 */

const XML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

const XML_ENTITY_DECODE: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
  '&#39;': "'",
};

/**
 * Escape special XML characters
 */
export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, char => XML_ENTITIES[char] || char);
}

/**
 * Unescape XML entities to plain text
 */
export function unescapeXml(text: string): string {
  return text
    .replace(/&(?:amp|lt|gt|quot|apos|#39);/g, entity => XML_ENTITY_DECODE[entity] || entity)
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)));
}

/**
 * Extract content from CDATA section
 */
export function extractCdata(text: string): string {
  const match = text.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
  return match ? match[1] : text;
}

/**
 * Check if text is wrapped in CDATA
 */
export function isCdata(text: string): boolean {
  return text.startsWith('<![CDATA[') && text.endsWith(']]>');
}

/**
 * Wrap content in CDATA section
 */
export function cdata(content: string): string {
  // CDATA cannot contain ]]>
  const safeContent = content.replace(/\]\]>/g, ']]]]><![CDATA[>');
  return `<![CDATA[${safeContent}]]>`;
}

/**
 * Create a self-closing XML tag
 */
export function selfClosingTag(name: string, attrs: Record<string, string> = {}): string {
  const attrStr = Object.entries(attrs)
    .map(([key, value]) => ` ${key}="${escapeXml(value)}"`)
    .join('');
  return `<${name}${attrStr}/>`;
}

/**
 * Create an XML element with content
 */
export function element(name: string, content: string | null, attrs: Record<string, string> = {}): string {
  const attrStr = Object.entries(attrs)
    .map(([key, value]) => ` ${key}="${escapeXml(value)}"`)
    .join('');

  if (content === null || content === '') {
    return `<${name}${attrStr}/>`;
  }
  return `<${name}${attrStr}>${content}</${name}>`;
}

/**
 * Create a Confluence macro element
 */
export function macro(name: string, content: string, params: Record<string, string> = {}): string {
  const paramElements = Object.entries(params)
    .map(([key, value]) => element('ac:parameter', value, { 'ac:name': key }))
    .join('');

  const body = content.startsWith('<ac:') ? content : element('ac:rich-text-body', content);

  return `<ac:structured-macro ac:name="${name}">${paramElements}${body}</ac:structured-macro>`;
}

/**
 * Create a Confluence link
 */
export function confluenceLink(url: string, text: string, isExternal: boolean = true): string {
  if (isExternal) {
    return element('a', text, { href: url });
  }

  // Internal link
  return `<ac:link><ri:page ri:content-title="${escapeXml(url)}"/><ac:plain-text-link-body>${cdata(text)}</ac:plain-text-link-body></ac:link>`;
}

/**
 * Create a Confluence image
 */
export function confluenceImage(url: string, alt?: string, caption?: string): string {
  const isExternal = url.startsWith('http://') || url.startsWith('https://');
  const srcElement = isExternal
    ? element('url', url)
    : element('ri:attachment', null, { 'ri:filename': url });

  const captionElement = caption ? element('ac:caption', caption) : '';

  return `<ac:image>${srcElement}${captionElement}</ac:image>`;
}
