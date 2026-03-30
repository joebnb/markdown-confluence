# Markdown 转 HTML 功能

本文档描述如何使用 `markdownToHtml` 函数将 Markdown 转换为标准 HTML 格式。

## 安装

```bash
npm install markdown-to-confluence
```

## 基本用法

```typescript
import { markdownToHtml } from 'markdown-to-confluence';

const markdown = `
# Hello World

This is **bold** and *italic* text.

- Item 1
- Item 2
`;

const html = markdownToHtml(markdown);
console.log(html);
```

输出:

```html
<h1>Hello World</h1>
<p>This is <strong>bold</strong> and <em>italic</em> text.</p>
<ul><li>Item 1</li><li>Item 2</li></ul>
```

## 元素映射

| Markdown | HTML 输出 |
|----------|----------|
| `**bold**` | `<strong>bold</strong>` |
| `*italic*` | `<em>italic</em>` |
| `~~strikethrough~~` | `<del>strikethrough</del>` |
| `` `code` `` | `<code>code</code>` |
| `# Heading` | `<h1>Heading</h1>` |
| 段落 | `<p>...</p>` |
| 无序列表 | `<ul><li>...</li></ul>` |
| 有序列表 | `<ol><li>...</li></ol>` |
| 代码块 | `<pre><code class="language-xxx">...</code></pre>` |
| 链接 | `<a href="url">text</a>` |
| 图片 | `<img src="url" alt="alt">` |
| 引用 | `<blockquote>...</blockquote>` |
| 分隔线 | `<hr>` |
| 表格 | `<table><thead>...<tbody>...</table>` |

## 详细示例

### 标题

```markdown
# Heading 1
## Heading 2
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6
```

```html
<h1>Heading 1</h1>
<h2>Heading 2</h2>
<h3>Heading 3</h3>
<h4>Heading 4</h4>
<h5>Heading 5</h5>
<h6>Heading 6</h6>
```

### 文本格式

```markdown
**粗体**
*斜体*
~~删除线~~
`行内代码`
```

```html
<p><strong>粗体</strong></p>
<p><em>斜体</em></p>
<p><del>删除线</del></p>
<p><code>行内代码</code></p>
```

### 列表

#### 无序列表

```markdown
- Apple
- Banana
- Orange
```

```html
<ul><li>Apple</li><li>Banana</li><li>Orange</li></ul>
```

#### 有序列表

```markdown
1. First
2. Second
3. Third
```

```html
<ol><li>First</li><li>Second</li><li>Third</li></ol>
```

#### 任务列表

```markdown
- [x] Completed task
- [ ] Pending task
```

```html
<ul>
  <li><input type="checkbox" disabled checked> Completed task</li>
  <li><input type="checkbox" disabled> Pending task</li>
</ul>
```

### 代码块

````markdown
```javascript
function hello() {
  console.log("Hello, World!");
}
```
````

```html
<pre><code class="language-javascript">function hello() {
  console.log("Hello, World!");
}</code></pre>
```

### 链接

```markdown
[Example](https://example.com)
```

```html
<p><a href="https://example.com">Example</a></p>
```

### 图片

```markdown
![Alt text](https://example.com/image.png)
```

```html
<p><img src="https://example.com/image.png" alt="Alt text"></p>
```

### 引用

```markdown
> This is a blockquote.
> It can span multiple lines.
```

```html
<blockquote><p>This is a blockquote.
It can span multiple lines.</p></blockquote>
```

### 分隔线

```markdown
---
```

```html
<hr>
```

### 表格

```markdown
| Name | Age | City |
|------|-----|------|
| Alice | 25 | NYC |
| Bob | 30 | LA |
```

```html
<table>
  <thead>
    <tr><th>Name</th><th>Age</th><th>City</th></tr>
  </thead>
  <tbody>
    <tr><td>Alice</td><td>25</td><td>NYC</td></tr>
    <tr><td>Bob</td><td>30</td><td>LA</td></tr>
  </tbody>
</table>
```

#### 表格对齐

```markdown
| Left | Center | Right |
|:-----|:------:|------:|
| L1   | C1     | R1    |
```

```html
<table>
  <thead>
    <tr>
      <th style="text-align: left">Left</th>
      <th style="text-align: center">Center</th>
      <th style="text-align: right">Right</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align: left">L1</td>
      <td style="text-align: center">C1</td>
      <td style="text-align: right">R1</td>
    </tr>
  </tbody>
</table>
```

## 特殊字符转义

Markdown 中的特殊字符会自动转义:

```markdown
Use <tags> & "quotes"
```

```html
<p>Use &lt;tags&gt; &amp; &quot;quotes&quot;</p>
```

## API

### `markdownToHtml(markdown: string): string`

将 Markdown 字符串转换为 HTML。

**参数:**
- `markdown` - Markdown 格式的字符串

**返回:**
- HTML 格式的字符串

## 与 Confluence 转换的区别

| 功能 | HTML 输出 | Confluence 输出 |
|------|----------|-----------------|
| 代码块 | `<pre><code>` | `<ac:structured-macro ac:name="code">` |
| 图片 | `<img>` | `<ac:image>` |
| 内部链接 | `<a href="title">` | `<ac:link><ri:page>` |

## 完整示例

```typescript
import { markdownToHtml } from 'markdown-to-confluence';

const markdown = `
# API Documentation

## Overview

This API provides **user management** functionality.

### Features

- User registration
- Authentication
- Profile management

## Code Example

\`\`\`typescript
const user = await api.getUser(123);
console.log(user.name);
\`\`\`

## Table

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /users | List all users |
| POST | /users | Create new user |

## Links

- [Documentation](https://docs.example.com)
- [GitHub](https://github.com/example)

---

> Note: All API calls require authentication.
`;

const html = markdownToHtml(markdown);
console.log(html);
```

## 许可证

MIT
