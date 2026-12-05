# janus-parse [![npm version](https://img.shields.io/npm/v/janus-parse?style=flat-round)](https://www.npmjs.com/package/janus-parse) ![language](https://img.shields.io/badge/Language-Typescript-blue?style=flat-round) [![release](https://github.com/Casneil/janus-parse/actions/workflows/publish.yml/badge.svg)](https://github.com/Casneil/janus-parse/actions/workflows/publish.yml) [![build](https://github.com/Casneil/janus-parse/actions/workflows/build.yml/badge.svg)](https://github.com/Casneil/janus-parse/actions/workflows/build.yml)

A lightweight, high-performance, isomorphic HTML text extractor and sanitizer built entirely in TypeScript. It safely strips out targeted layout elements or malicious scripts and returns clean, whitespace-normalized text.

`janus-parse` provides dedicated entry points optimized for both Node.js environments and client-side browsers, ensuring minimal browser bundle overhead.

---

### What janus-parse does

`janus-parse` is a utility that cleans up HTML strings and extracts the raw text content.

Here is exactly what it handles:

1. **Completely removes blocked tags**: If a tag is blacklisted (like `script` or `style`), it doesn't just empty the content, it deletes the entire element so no empty HTML tags are left behind in your final string.
2. **Keeps specific HTML intact**: You can pass tags into `tagsToPreserve` (like `<code>` or `<iframe>`). It will keep their full HTML layout exactly as it is while stripping out generic structural tags like `<div>` or `<span>`.
3. **Preserves tags selectively by attribute**: Use `preserveTagsWithAttrs` with `tagsToPreserve` to retain only matching tags.
4. **Cleans up messy whitespace**: It automatically strips out layout code indentations, tabs, and random line breaks, squashing them down into uniform, single spaces.

> **Note on implementation**: While the underlying `node-html-parser` library is excellent at reading and building HTML trees, it doesn't handle this type of conditional tag removal, selective HTML preservation, or text formatting out of the box. `janus-parse` bridges that gap by adding this specific data-cleaning layer on top of the parser.

---

## Installation

Install the package via your favorite package manager:

```bash
# Using pnpm
pnpm install janus-parse

# Using npm
npm install janus-parse

# Using yarn
yarn install janus-parse
```

---

## Usage

### Server-Side Execution (Node.js)

The `janusServer` function is asynchronous. It imports [node-html-parser](https://www.npmjs.com/package/node-html-parser) to handle complex document object trees smoothly on the backend.

```typescript
import { janusServer } from "janus-parse/server";

const rawHtml = `
  <main>
    <h1>Hello Universe</h1>
    <script type="text/javascript">alert('unwanted execution')</script>
    <p>This is a highly     spaced sentence.</p>
  </main>
`;

const cleanText = await janusServer(rawHtml); // Output: "Hello Universe This is a highly spaced sentence."
```

The `janusServerStream` function is asynchronous. It supports streaming local or from a url.

```typescript
import { janusServerStream } from "janus-parse/server/stream";

const cleanText = await janusServerStream({ filePath: "./sample.html" });
```

```typescript
import { janusServerStream } from "janus-parse/server/stream";

const cleanText = await janusServerStream({ url: "https://url.com" });
```

### Client-Side Execution (Browser)

The `janusClient` function is synchronous. It ignores server node environments and hooks directly into the browser's native, hardware-optimized `DOMParser` engine.

```typescript
import { janusClient } from "janus-parse/client";

const webMarkup = "<div> Dynamic Web App <style>body { display: none; }</style></div>";

const textOnly = janusClient(webMarkup); // Output: " Dynamic Web App"
```

---

```typescript
import { janusClientStream } from "janus-parse/client/stream";

const cleanText = await janusClientStream({ url: "https://url.com" });
```

---

## API Reference

#### `Config`

Optional second function parameter to fine-tune tag removal and preservation behaviors.

```typescript
type Config = {
  tagsToRemove?: string[];
  tagsToPreserve?: string[];
  preserveTagsWithAttrs?: string[];
  replaceTagContents?: Record<string, string>;
  replaceTagContentsWithAttrs?: string[];
  replaceTagContentsAsHtml?: boolean;
};

type JanusClientStreamConfig = {
  url: string;
  config?: Config;
  encoding?: BufferEncoding;
  fetchOptions?: RequestInit;
};

type JanusServerStreamConfig = {
  url?: string;
  config?: Config;
  encoding?: BufferEncoding;
  fetchOptions?: RequestInit;
  filePath?: string;
};
```

When `preserveTagsWithAttrs` is provided, a preserved tag is kept only if its attributes contain one of the specified strings; otherwise, the tag's markup is removed but its contents remain. Attribute matching ignores extra whitespace and treats single and double quotes as equivalent.

Use `replaceTagContents` to replace the contents of matching tag names. By default, every occurrence of those tag names is replaced; set `replaceTagContentsWithAttrs` to restrict replacement to elements whose attributes contain one of the specified strings. Replacement values are treated as plain text by default; set `replaceTagContentsAsHtml` to `true` to parse them as HTML.

All four APIs support these configuration options: `janusServer`, `janusClient`, `janusServerStream`, and `janusClientStream`.

For example, preserve only links with `data-keep="true"`:

```typescript
const cleanText = await janusServer(
  '<a href="/about">About</a> <a data-keep="true">Keep this link</a>',
  {
    tagsToPreserve: ["a"],
    preserveTagsWithAttrs: ['data-keep="true"'],
  },
);
// Output: 'About <a data-keep="true">Keep this link</a>'
```

Replace the contents of `div` tags with `data-keep="true"`, leaving other `div` elements unchanged:

```typescript
const cleanText = await janusServer("<div data-keep='true'>Original</div> <div>Keep this</div>", {
  replaceTagContents: { div: "Whatever I like" },
  replaceTagContentsWithAttrs: ["data-keep='true'"],
});
// Output: "Whatever I like Keep this"
```

For HTML replacement content, enable `replaceTagContentsAsHtml`:

```typescript
const cleanText = await janusServer("<div data-keep='true'>Original <span>content.</span></div>", {
  replaceTagContents: { div: "<strong>Updated</strong>" },
  replaceTagContentsAsHtml: true,
	 tagsToPreserve: ["strong"],
});
// Output: <strong>Updated</strong> content.
```

---

- `rawHtml`: The input HTML string.
- `config`: Optional rule blocks to override standard cleaning lists.
- `janusServer(rawHtml, config)`: Returns a promise that resolves to a stripped, whitespace-normalized single-line string
- `janusClient(rawHtml, config)`: Returns a stripped, whitespace-normalized single-line string

## 📦 Bundle Size

This package is split into targeted modules. Modern bundlers will only bundle the exact module you import, keeping your builds incredibly lightweight `--external:node-html-parser`.

| Import Path                 | Target Environment | Size (Gzipped) |
| :-------------------------- | :----------------- | :------------- |
| `janus-parse/server`        | Node.js            | **~1.10 KB**   |
| `janus-parse/server:stream` | Node.js            | **~1.51 KB**   |
| `janus-parse/client`        | Browser            | **~700 B**     |
| `janus-parse/client:stream` | Browser            | **~1 KB**      |
