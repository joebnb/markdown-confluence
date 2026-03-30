# Markdown Converter 重构计划

## 1. 当前架构分析

### 1.1 现有文件结构

```
src/
├── index.ts              # 入口，导出 markdownToConfluence()
├── parser.ts             # Markdown → AST 解析器
├── types.ts              # AST 类型定义
├── utils.ts              # XML 工具函数
├── converters/
│   └── index.ts          # AST → Confluence XHTML 转换器（硬编码）
└── reverse/
    ├── index.ts          # 逆向转换入口
    ├── confluenceParser.ts    # Confluence XHTML → AST 解析器
    └── markdownGenerator.ts   # AST → Markdown 生成器
```

### 1.2 当前问题

| 问题 | 描述 |
|------|------|
| **单一格式支持** | converters/index.ts 硬编码为 Confluence 格式，无法扩展到其他格式 |
| **缺乏抽象层** | 没有 Driver/Interface 模式，无法支持多种输出格式 |
| **紧耦合** | 解析器、AST、转换器紧密耦合于 Confluence |
| **代码重复** | 逆向转换有独立的解析器，未复用核心逻辑 |
| **扩展性差** | 添加新格式（HTML、PDF、LaTeX）需要大量修改 |

### 1.3 现有数据流

```
正向转换：
Markdown ──parse()──> AST ──convertNode()──> Confluence XHTML

逆向转换：
Confluence XHTML ──parseConfluence()──> AST ──generateMarkdown()──> Markdown
```

---

## 2. 目标架构

### 2.1 核心理念

采用 **Driver 模式** 实现多格式转换：

```
输入格式 ──Parser──> AST ──Driver──> 输出格式
```

### 2.2 目标文件结构

```
src/
├── index.ts                    # 统一入口，导出 convert() API
├── core/
│   ├── types.ts               # AST 类型定义（从根目录迁移）
│   ├── ast.ts                 # AST 工具函数
│   └── interfaces.ts          # 核心接口定义
│
├── parsers/
│   ├── index.ts               # Parser 注册表
│   ├── markdown.ts            # Markdown Parser（从 parser.ts 迁移）
│   └── confluence.ts          # Confluence Parser（从 reverse/ 迁移）
│
├── drivers/
│   ├── index.ts               # Driver 注册表
│   ├── base.ts                # 抽象基类 Driver
│   ├── confluence.ts          # Confluence XHTML Driver
│   ├── html.ts                # 标准 HTML Driver
│   ├── markdown.ts            # Markdown Driver（从 reverse/ 迁移）
│   └── [future]               # 未来可扩展：pdf.ts, latex.ts 等
│
├── utils/
│   ├── xml.ts                 # XML 工具函数
│   └── escape.ts              # 转义工具函数
│
└── [deprecated] converters/    # 逐步废弃，迁移到 drivers/
```

### 2.3 核心接口设计

```typescript
// src/core/interfaces.ts

/**
 * 输出格式类型
 */
export type OutputFormat = 'confluence' | 'html' | 'markdown' | 'pdf' | 'latex';

/**
 * 输入格式类型
 */
export type InputFormat = 'markdown' | 'confluence' | 'html';

/**
 * 转换选项
 */
export interface ConvertOptions {
  /** 目标格式 */
  format: OutputFormat;
  /** 格式特定选项 */
  formatOptions?: Record<string, unknown>;
  /** 页面标题（用于内部链接解析） */
  pageTitle?: string;
  /** 空间键（用于 Confluence 内部链接） */
  spaceKey?: string;
  /** 相对链接的基础 URL */
  baseUrl?: string;
}

/**
 * Driver 接口 - 定义如何将 AST 节点转换为特定格式
 */
export interface OutputDriver {
  /** 驱动名称 */
  readonly name: OutputFormat;

  /** 转换整个文档 */
  convertDocument(children: MarkdownNode[], options: ConvertOptions): string;

  /** 转换单个节点 */
  convertNode(node: MarkdownNode, options: ConvertOptions): string;

  /** 转换子节点 */
  convertChildren(children: MarkdownNode[], options: ConvertOptions): string;
}

/**
 * Parser 接口 - 定义如何将源文本解析为 AST
 */
export interface InputParser {
  /** 解析器名称 */
  readonly name: InputFormat;

  /** 解析源文本为 AST */
  parse(source: string): DocumentNode;
}

/**
 * 双向转换器接口 - 支持解析和生成
 */
export interface BidirectionalConverter extends InputParser, OutputDriver {
  /** 支持双向转换 */
  readonly bidirectional: true;
}
```

### 2.4 新 API 设计

```typescript
// src/index.ts

import { convert, registerDriver, registerParser } from './core/registry.js';
import { MarkdownParser } from './parsers/markdown.js';
import { ConfluenceDriver } from './drivers/confluence.js';
import { HtmlDriver } from './drivers/html.js';
import { MarkdownDriver } from './drivers/markdown.js';

// 预注册默认驱动
registerParser('markdown', new MarkdownParser());
registerDriver('confluence', new ConfluenceDriver());
registerDriver('html', new HtmlDriver());
registerDriver('markdown', new MarkdownDriver());

/**
 * 统一转换 API
 * @example
 * // Markdown to Confluence
 * const result = convert('# Hello', { format: 'confluence' });
 *
 * // Markdown to HTML
 * const html = convert('# Hello', { format: 'html' });
 *
 * // Markdown to Markdown (round-trip)
 * const md = convert('# Hello', { format: 'markdown' });
 */
export function convert(source: string, options: ConvertOptions): string;

// 导出类型和工具
export * from './core/types.js';
export * from './core/interfaces.js';

// 向后兼容
export { convert as markdownToConfluence } from './legacy.js';
```

---

## 3. 重构步骤

### Phase 1: 基础设施重构 (Day 1)

#### 1.1 创建 core 目录和接口定义

- [ ] 创建 `src/core/` 目录
- [ ] 创建 `src/core/interfaces.ts` - 定义核心接口
- [ ] 迁移 `types.ts` 到 `src/core/types.ts`
- [ ] 创建 `src/core/ast.ts` - AST 工具函数

#### 1.2 创建 utils 目录

- [ ] 创建 `src/utils/` 目录
- [ ] 拆分 `utils.ts` 到 `src/utils/xml.ts` 和 `src/utils/escape.ts`

### Phase 2: Parser 层重构 (Day 2)

#### 2.1 创建 parsers 目录和注册表

- [ ] 创建 `src/parsers/` 目录
- [ ] 创建 `src/parsers/index.ts` - Parser 注册表
- [ ] 迁移 `parser.ts` 到 `src/parsers/markdown.ts`
- [ ] 迁移 `reverse/confluenceParser.ts` 到 `src/parsers/confluence.ts`

#### 2.2 实现 Parser 接口

```typescript
// src/parsers/markdown.ts
export class MarkdownParser implements InputParser {
  readonly name = 'markdown' as const;

  parse(source: string): DocumentNode {
    // 复用现有 parse() 函数逻辑
  }
}
```

### Phase 3: Driver 层重构 (Day 3-4)

#### 3.1 创建 drivers 目录和基类

- [ ] 创建 `src/drivers/` 目录
- [ ] 创建 `src/drivers/base.ts` - 抽象基类 `BaseDriver`
- [ ] 创建 `src/drivers/index.ts` - Driver 注册表

```typescript
// src/drivers/base.ts
export abstract class BaseDriver implements OutputDriver {
  abstract readonly name: OutputFormat;

  abstract convertDocument(children: MarkdownNode[], options: ConvertOptions): string;

  convertNode(node: MarkdownNode, options: ConvertOptions): string {
    const handler = this.getHandler(node.type);
    return handler.call(this, node, options);
  }

  convertChildren(children: MarkdownNode[], options: ConvertOptions): string {
    return children.map(child => this.convertNode(child, options)).join('');
  }

  protected abstract getHandler(type: NodeType): NodeHandler;
}
```

#### 3.2 迁移 Confluence Driver

- [ ] 创建 `src/drivers/confluence.ts`
- [ ] 将 `converters/index.ts` 中的转换逻辑迁移到 `ConfluenceDriver` 类

```typescript
// src/drivers/confluence.ts
export class ConfluenceDriver extends BaseDriver {
  readonly name = 'confluence' as const;

  private handlers: Record<NodeType, NodeHandler> = {
    document: this.convertDocument,
    heading: this.convertHeading,
    paragraph: this.convertParagraph,
    // ... 其他节点类型
  };

  protected getHandler(type: NodeType): NodeHandler {
    return this.handlers[type] || this.convertUnknown;
  }

  private convertHeading(node: HeadingNode, options: ConvertOptions): string {
    const content = this.convertChildren(node.children, options);
    return `<h${node.depth}>${content}</h${node.depth}>`;
  }

  // ... 其他转换方法
}
```

#### 3.3 实现 HTML Driver

- [ ] 创建 `src/drivers/html.ts` - 标准 HTML 输出

```typescript
// src/drivers/html.ts
export class HtmlDriver extends BaseDriver {
  readonly name = 'html' as const;

  // 与 Confluence 类似，但输出标准 HTML
  // <h1> <p> <strong> <em> <code> 等标准标签
  // 不使用 ac: 或 ri: 命名空间
}
```

#### 3.4 迁移 Markdown Driver

- [ ] 创建 `src/drivers/markdown.ts`
- [ ] 将 `reverse/markdownGenerator.ts` 迁移到 `MarkdownDriver` 类

### Phase 4: 统一 API (Day 5)

#### 4.1 创建注册表

- [ ] 创建 `src/core/registry.ts`

```typescript
// src/core/registry.ts
const parsers = new Map<InputFormat, InputParser>();
const drivers = new Map<OutputFormat, OutputDriver>();

export function registerParser(format: InputFormat, parser: InputParser): void {
  parsers.set(format, parser);
}

export function registerDriver(format: OutputFormat, driver: OutputDriver): void {
  drivers.set(format, driver);
}

export function getParser(format: InputFormat): InputParser | undefined {
  return parsers.get(format);
}

export function getDriver(format: OutputFormat): OutputDriver | undefined {
  return drivers.get(format);
}
```

#### 4.2 重构入口文件

- [ ] 重写 `src/index.ts` 使用新的统一 API
- [ ] 创建 `src/legacy.ts` 提供向后兼容的 API

### Phase 5: 测试和文档 (Day 6)

#### 5.1 测试迁移

- [ ] 更新现有测试以使用新 API
- [ ] 为 HTML Driver 添加测试
- [ ] 添加多格式转换集成测试

#### 5.2 文档更新

- [ ] 更新 README.md
- [ ] 更新 CLAUDE.md
- [ ] 添加 API 文档

---

## 4. 迁移后的使用示例

### 4.1 基础使用

```typescript
import { convert } from 'markdown-to-confluence';

// Markdown to Confluence
const confluence = convert('# Hello World', { format: 'confluence' });
// <h1>Hello World</h1>

// Markdown to HTML
const html = convert('# Hello World', { format: 'html' });
// <h1>Hello World</h1>

// Markdown to Markdown (round-trip)
const md = convert('# Hello **World**', { format: 'markdown' });
// # Hello **World**
```

### 4.2 注册自定义 Driver

```typescript
import { registerDriver, convert } from 'markdown-to-confluence';

// 自定义 LaTeX Driver
class LatexDriver extends BaseDriver {
  readonly name = 'latex' as const;

  convertDocument(children, options) {
    return children.map(c => this.convertNode(c, options)).join('\n');
  }

  // ... 实现 LaTeX 输出
}

// 注册自定义驱动
registerDriver('latex', new LatexDriver());

// 使用自定义驱动
const latex = convert('# Hello', { format: 'latex' });
```

### 4.3 直接使用 Parser

```typescript
import { getParser } from 'markdown-to-confluence';

const parser = getParser('markdown');
const ast = parser.parse('# Hello World');

// 自定义 AST 处理
```

---

## 5. 扩展计划

### 5.1 Phase 6: 更多输出格式

| Driver | 描述 | 优先级 |
|--------|------|--------|
| `pdf` | PDF 输出（通过 HTML 转 PDF） | 高 |
| `latex` | LaTeX 格式 | 中 |
| `docx` | Word 文档 | 中 |
| `slack` | Slack mrkdwn 格式 | 低 |

### 5.2 Phase 7: 更多输入格式

| Parser | 描述 | 优先级 |
|--------|------|--------|
| `html` | HTML 转 Markdown/其他格式 | 高 |
| `org` | Org mode 格式 | 低 |
| `rst` | reStructuredText 格式 | 低 |

---

## 6. 向后兼容性

为保持向后兼容，提供以下兼容层：

```typescript
// src/legacy.ts
import { convert } from './core/registry.js';

/**
 * @deprecated Use convert() instead
 */
export function markdownToConfluence(markdown: string, options = {}): string {
  return convert(markdown, { ...options, format: 'confluence' });
}

/**
 * @deprecated Use convert() with format: 'markdown' instead
 */
export function confluenceToMarkdown(xhtml: string, options = {}): string {
  return convert(xhtml, { ...options, format: 'markdown' });
}
```

---

## 7. 风险和缓解措施

| 风险 | 缓解措施 |
|------|----------|
| 破坏现有 API | 提供完整的向后兼容层 |
| 性能回归 | 保持纯函数设计，避免不必要的对象创建 |
| 类型安全 | 使用 TypeScript 严格模式，完整的类型定义 |
| 测试覆盖 | 每个阶段添加对应的单元测试 |

---

## 8. 时间表

| 阶段 | 内容 | 预计时间 |
|------|------|----------|
| Phase 1 | 基础设施重构 | 1 天 |
| Phase 2 | Parser 层重构 | 1 天 |
| Phase 3 | Driver 层重构 | 2 天 |
| Phase 4 | 统一 API | 1 天 |
| Phase 5 | 测试和文档 | 1 天 |
| **总计** | | **6 天** |

---

## 9. 总结

这次重构将：

1. **引入 Driver 模式** - 支持多种输出格式
2. **解耦 Parser 和 Converter** - 独立扩展输入和输出
3. **提供统一 API** - 简单易用的 `convert()` 函数
4. **保持向后兼容** - 不破坏现有使用方式
5. **易于扩展** - 只需实现 Driver 接口即可添加新格式
