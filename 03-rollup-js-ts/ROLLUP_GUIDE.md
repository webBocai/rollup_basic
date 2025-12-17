# Rollup 基础与进阶使用指南

本文档基于你当前的工程文件 (`03-rollup-js-ts`)，详细讲解 Rollup 的核心概念、插件使用以及 TypeScript 的打包策略。

## 1. Rollup 基本使用

Rollup 是一个模块打包器，特别适合打包 JavaScript 库（Library），也能用于应用（App）打包。

### 1.1 配置文件与基础结构

在你的项目中，`rollup.config.js` 是核心配置文件。它通常导出一个对象或数组（用于多配置）。

```javascript
// rollup.config.js
import { defineConfig } from 'rollup';

export default defineConfig({
  // 入口文件
  input: './src/index.js',
  
  // 输出配置
  output: {
    dir: './dist/',    // 输出目录
    format: 'es',      // 输出格式：es (ESM), cjs (CommonJS), iife (浏览器直接引入)
    entryFileNames: 'index.js', // 输出文件名
  },
  
  // 插件列表
  plugins: []
});
```

### 1.2 文件命名与 Hash (缓存控制)

在生产环境（尤其是业务打包）中，为了防止浏览器缓存旧代码，我们通常给文件名加上 Hash 值。

**如何配置：**
修改 `output.entryFileNames`。

```javascript
output: {
  dir: './dist/',
  format: 'es',
  // [name] 是原文件名，[hash] 是根据内容生成的哈希值
  // 例如：index-8a9b2c.js
  entryFileNames: '[name]-[hash].js', 
}
```

> **注意**：如果是打包**库（Library）**给别人用，通常**不加 Hash**，因为库的引用路径需要是固定的（如 `import ... from 'my-lib'`）。

### 1.3 代码分割 (Code Splitting)

代码分割可以将代码拆分成多个文件，实现按需加载。Rollup 支持自动代码分割。

**触发代码分割的场景：**

1.  **多入口 (Multiple Inputs)**：
    ```javascript
    input: {
      index: './src/index.js',
      admin: './src/admin.js'
    }
    ```
    Rollup 会自动提取两个入口共用的代码到单独的 chunk 中。

2.  **动态导入 (Dynamic Imports)**：
    在代码中使用 `import()` 语法。
    
    *修改 `src/index.js` 示例：*
    ```javascript
    // 这种写法会让 './utils/heavy-feature' 被单独打包成一个 chunk
    import('./utils/heavy-feature').then(module => {
      module.doSomething();
    });
    ```

3.  **配置 `manualChunks` (手动分包)**：
    如果你想强制把某些库打在一起（比如把 `lodash` 单独拆出来）：
    
    ```javascript
    output: {
      // ...
      manualChunks: {
        // 键名是 chunk 名，值是模块路径
        'vendor-lodash': ['lodash'] 
      }
    }
    ```

---

## 2. Rollup 插件的使用

Rollup 本身只处理 ES 模块的合并，其他功能（如解析 CommonJS、编译 Babel、压缩代码）都依赖插件。

### 2.1 插件基本用法

插件通常是一个函数，在 `plugins` 数组中调用。

```javascript
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

export default {
  // ...
  plugins: [
    resolve(),  // 帮助 Rollup 查找 node_modules 中的包
    commonjs(), // 将 CommonJS 模块转换为 ES 模块（因为 Rollup 默认只认 ESM）
  ]
};
```

### 2.2 库打包 (Library) vs 业务打包 (App) 的区别

这是 Rollup 使用中最重要的概念区分。

#### A. 库打包 (Library Mode)
**目标**：发布到 npm 给开发者使用。
**特点**：
1.  **不打包依赖 (`external`)**：
    比如你的库依赖 `lodash`，你不应该把 `lodash` 的代码打进你的库里，否则用户引用你的库时，会重复下载 `lodash`。
    
    *在 `rollup.config.js` 中配置：*
    ```javascript
    external: ['lodash', 'react'], // 告诉 Rollup：这些包不要打进去，当作外部依赖
    ```
    
2.  **多种格式输出**：
    通常需要同时输出 `esm` (给现代构建工具用) 和 `cjs` (给 Node.js 或老项目用)。
    
3.  **不使用 Hash**：文件名固定。

#### B. 业务打包 (App Mode)
**目标**：部署到服务器给浏览器运行。
**特点**：
1.  **打包所有依赖**：
    需要把 `lodash` 等所有代码都打进来（除非用 CDN），确保浏览器能运行。
    
2.  **使用 Hash**：
    `entryFileNames: '[name]-[hash].js'`，配合 HTML 插件自动注入 JS 路径。
    
3.  **注入 HTML**：
    通常配合 `@rollup/plugin-html` 自动生成 `index.html`。

---

## 3. Rollup 打包 TypeScript

你可能会问：*“为什么不在 Babel 预设里直接用 `@babel/preset-typescript` 来处理 TS？”*

### 3.1 为什么不用 Babel 处理 TS？

虽然 Babel 确实可以编译 TS（通过移除类型注解），但它有两个致命弱点，导致在 Rollup 打包库时通常不作为首选：

1.  **没有类型检查 (No Type Checking)**：
    Babel 只是把 TS 变成了 JS，它完全忽略类型错误。即使你写了 `const a: number = "hello"`, Babel 也会照样编译通过，直到运行时报错。
    
2.  **不生成声明文件 (`.d.ts`)**：
    这是最关键的。如果你在写一个库，用户需要 `.d.ts` 文件来获得智能提示。Babel **无法生成** `.d.ts` 文件。

### 3.2 推荐方案

在 Rollup 中打包 TS，通常有两种主流方案：

#### 方案 A：使用 `@rollup/plugin-typescript` (推荐)
这个插件会调用你项目里的 `typescript` 编译器。

*   **优点**：
    *   会自动进行类型检查（构建时报错）。
    *   **会自动生成 `.d.ts` 声明文件**（只要 `tsconfig.json` 里开启了 `declaration: true`）。
    
*   **配置**：
    ```javascript
    import typescript from '@rollup/plugin-typescript';
    
    plugins: [
      typescript({ tsconfig: './tsconfig.json' })
    ]
    ```

#### 方案 B：Babel (转译) + tsc (类型)
如果你非常依赖 Babel 的某些插件，可以使用 Babel 处理 JS 转换，但必须**单独**运行 `tsc` 来生成类型文件。

1.  Rollup 用 `@rollup/plugin-babel` (配合 `preset-typescript`) 只负责生成 `.js`。
2.  `package.json` 脚本中单独运行 `tsc --emitDeclarationOnly` 来生成 `.d.ts`。

### 3.3 总结：从 Babel 入手看区别

*   **@babel/preset-typescript**:
    *   **作用**：仅仅是“移除”类型代码，把 TS 变成 JS。
    *   **适用**：开发环境快速构建（Vite 开发模式就是这样），或者业务代码打包（不需要 `.d.ts`）。
    
*   **@rollup/plugin-typescript**:
    *   **作用**：真正的 TS 编译，包含类型检查和声明文件生成。
    *   **适用**：**库打包 (Library)** 的标准选择。

---

## 4. 快速回顾

| 功能 | 库打包 (Library) | 业务打包 (App) |
| :--- | :--- | :--- |
| **Hash 文件名** | ❌ 不需要 | ✅ 需要 (缓存) |
| **依赖处理** | ✅ 使用 `external` 排除 | ❌ 全部打入 (或 CDN) |
| **输出格式** | ESM + CJS | ESM / IIFE |
| **TS 处理** | 必须生成 `.d.ts` | 只要 JS 能跑就行 |
| **常用插件** | `plugin-node-resolve`, `plugin-commonjs`, `plugin-typescript` | 同左 + `plugin-html`, `plugin-terser` (压缩) |
