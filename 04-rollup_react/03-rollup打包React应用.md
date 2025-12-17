# Rollup 打包 React 应用完整指南

本教程将详细介绍如何使用 Rollup 从零开始搭建一个 React 应用的打包环境，包括 TypeScript、Babel、CSS Modules 等完整配置。

## 一、项目初始化

### 1.1 创建项目目录

```bash
mkdir rollup-react-app
cd rollup-react-app
```

### 1.2 初始化 package.json

```bash
yarn init -y
# 或
npm init -y
```

### 1.3 设置 ES Module 模式

编辑 `package.json`，添加 `"type": "module"`：

```json
{
  "name": "rollup-react-app",
  "version": "1.0.0",
  "type": "module",
  "license": "MIT"
}
```

> [!IMPORTANT]
> 设置 `"type": "module"` 后，项目中的 `.js` 文件将被视为 ES Module，这样可以在配置文件中使用 `import/export` 语法。

### 1.4 安装依赖

#### 安装 React 相关依赖

```bash
yarn add react react-dom
```

#### 安装 Rollup 核心

```bash
yarn add -D rollup
```

#### 安装 TypeScript 相关

```bash
yarn add -D typescript @types/react @types/react-dom @types/node
yarn add -D @rollup/plugin-typescript tslib
```

#### 安装 Babel 相关

```bash
yarn add -D @babel/core @babel/preset-env @babel/preset-react @babel/preset-typescript
yarn add -D @rollup/plugin-babel
yarn add -D core-js regenerator-runtime
```

#### 安装 Rollup 插件

```bash
# 基础插件
yarn add -D @rollup/plugin-node-resolve @rollup/plugin-commonjs

# 功能插件
yarn add -D @rollup/plugin-alias @rollup/plugin-image @rollup/plugin-replace @rollup/plugin-terser

# 样式处理
yarn add -D rollup-plugin-postcss postcss sass

# 开发工具
yarn add -D rollup-plugin-serve rollup-plugin-livereload rollup-plugin-clear

# HTML 生成
yarn add -D rollup-plugin-generate-html-template

# 打包分析
yarn add -D rollup-plugin-visualizer

# 环境变量
yarn add -D cross-env
```

### 1.5 创建项目结构

```bash
mkdir -p src/assets/img public
touch src/main.tsx src/App.tsx
touch public/index.html
touch rollup.config.ts tsconfig.json babel.config.js global.d.ts
```

最终的项目结构：

```
rollup-react-app/
├── src/
│   ├── assets/
│   │   ├── img/
│   │   └── index.modules.scss
│   ├── main.tsx
│   └── App.tsx
├── public/
│   └── index.html
├── dist/                    # 打包输出目录
├── node_modules/
├── package.json
├── rollup.config.ts        # Rollup 配置
├── tsconfig.json           # TypeScript 配置
├── babel.config.js         # Babel 配置
└── global.d.ts             # 全局类型声明
```

---

## 二、TypeScript 配置详解

### 2.1 为什么需要 TypeScript

TypeScript 提供了静态类型检查，可以在编译时发现错误，提升代码质量和开发体验。

### 判断当前环境
const isDev = process.env.NODE_ENV === 'development';
const isProd = process.env.NODE_ENV === 'production';

使用Rollup 时，TypeScript 的配置需要注意以下几点：
1. **不输出文件**：打包由 Rollup 负责，TypeScript 只做类型检查
2. **模块解析**：需要正确配置以支持 React 和路径别名
3. **JSX 支持**：配置新的 JSX 转换

### 2.3 tsconfig.json 完整配置

创建 `tsconfig.json`：

```json
{
  "compilerOptions": {
    /* 模块解析 */
    "moduleResolution": "node",           // Node.js 风格的模块解析
    "esModuleInterop": true,              // 允许默认导入 CommonJS 模块
    "allowSyntheticDefaultImports": true, // 允许合成默认导入
    
    /* 路径别名 */
    "baseUrl": ".",                       // 路径解析的基准目录
    "paths": {
      "@/*": ["src/*"]                    // @ 别名指向 src 目录
    },
    
    /* 编译目标 */
    "module": "esnext",                   // 使用最新的 ES 模块语法
    "target": "es5",                      // 编译目标为 ES5（Babel 会进一步处理）
    
    /* 构建配置 */
    "noEmit": true,                       // 不输出文件（由 Rollup 负责打包）
    
    /* 源码映射 */
    "sourceMap": true,                    // 生成 source map
    "declaration": false,                 // 不生成声明文件
    "declarationMap": false,              // 不生成声明文件的 source map
    
    /* JSX 配置 */
    "jsx": "react-jsx",                   // 使用新的 JSX 转换（React 17+）
    
    /* 严格模式 */
    "strict": true,                       // 启用所有严格类型检查选项
    "noUncheckedIndexedAccess": true,     // 索引访问时添加 undefined 检查
    "exactOptionalPropertyTypes": true,   // 可选属性严格检查
    
    /* 代码质量 */
    "isolatedModules": true,              // 确保每个文件都可以独立转译
    "verbatimModuleSyntax": true,         // 保留模块语法
    "noUncheckedSideEffectImports": true, // 检查副作用导入
    "moduleDetection": "force",           // 强制模块检测
    "skipLibCheck": true                  // 跳过库文件的类型检查（提升性能）
  },
  
  "include": [
    "src/**/*",           // 源码目录
    "rollup.config.ts",   // Rollup 配置文件
    "global.d.ts"         // 全局类型声明
  ]
}
```

### 2.4 配置项详解

#### 模块解析相关

| 配置项 | 说明 |
|--------|------|
| `moduleResolution: "node"` | 使用 Node.js 的模块解析策略，这是最常用的选项 |
| `esModuleInterop: true` | 允许使用 `import React from 'react'` 这种默认导入方式 |
| `allowSyntheticDefaultImports: true` | 允许合成默认导入，通常与 `esModuleInterop` 一起使用 |

#### 路径别名

```json
"baseUrl": ".",
"paths": {
  "@/*": ["src/*"]
}
```

配置后可以使用：
```typescript
// 使用别名之前
import App from '../../components/App';

// 使用别名之后
import App from '@/components/App';
```

> [!NOTE]
> 配置 `paths` 后，还需要在 Rollup 中使用 `@rollup/plugin-alias` 插件来实现实际的路径解析。

#### JSX 配置

```json
"jsx": "react-jsx"
```

这是 React 17+ 引入的新 JSX 转换，主要优点：
- **不需要手动导入 React**：以前每个 JSX 文件都要 `import React from 'react'`
- **更小的打包体积**：优化了运行时代码
- **更好的性能**：减少了不必要的检查

对比：

```tsx
// 旧的 JSX 转换（jsx: "react"）
import React from 'react';  // 必须导入

function App() {
  return <div>Hello</div>;
}

// 编译后
React.createElement('div', null, 'Hello');
```

```tsx
// 新的 JSX 转换（jsx: "react-jsx"）
// 不需要导入 React

function App() {
  return <div>Hello</div>;
}

// 编译后
import { jsx as _jsx } from 'react/jsx-runtime';
_jsx('div', { children: 'Hello' });
```

#### 严格模式

| 配置项 | 说明 |
|--------|------|
| `strict: true` | 启用所有严格类型检查选项 |
| `noUncheckedIndexedAccess: true` | 数组和对象索引访问会自动加上 `undefined` 类型 |
| `exactOptionalPropertyTypes: true` | 可选属性不能设置值为 `undefined` |

### 2.5 常见问题

#### 问题 1：`allowImportingTsExtensions` 导致打包失败

**错误信息：**
```
Option 'allowImportingTsExtensions' can only be used when either 'noEmit' or 'emitDeclarationOnly' is set.
```

**原因：** 这个选项允许导入带 `.ts`/`.tsx` 扩展名的文件，但与 Rollup 打包冲突。

**解决方案：** 不要使用这个选项，或者确保设置了 `noEmit: true`。

#### 问题 2：路径别名在 TypeScript 中提示找不到模块

**解决方案：** 确保 `tsconfig.json` 中配置了 `baseUrl` 和 `paths`。

---

## 三、Babel 配置详解

### 3.1 Babel 的作用

在 Rollup + TypeScript 的工作流中，各工具的分工：

| 工具 | 主要职责 |
|------|----------|
| **TypeScript** | 类型检查、移除类型注解 |
| **Babel** | JSX 转换、语法降级、Polyfill |
| **Rollup** | 模块打包、代码分割、Tree Shaking |

### 3.2 为什么需要 Babel？

虽然 TypeScript 可以编译 TypeScript 和 JSX，但 Babel 有以下优势：

1. **更灵活的目标环境配置**：可以根据 browserslist 自动引入 polyfill
2. **更好的 JSX 支持**：React官方推荐使用 Babel 处理 JSX
3. **丰富的插件生态**：可以使用各种 Babel 插件扩展功能

### 3.3 Babel Presets 详解

创建 `babel.config.js`：

```javascript
export default {
  presets: [
    // 1. @babel/preset-env: 根据目标环境自动引入需要的 polyfill 和语法转换
    [
      '@babel/preset-env',
      {
        // 不自动引入 polyfill，由我们手动在入口引入
        useBuiltIns: false,
        //目标浏览器（这里使用默认值，也可以自定义）
        // targets: '> 0.5%, last 2 versions, not dead'
      },
    ],
    
    // 2. @babel/preset-react: 转换 JSX 语法
    [
      '@babel/preset-react',
      {
        // 使用新的 JSX 转换（React 17+）
        // 优点：不需要在每个文件中 import React
        runtime: 'automatic',
      },
    ],
    
    // 3. @babel/preset-typescript: 移除 TypeScript 类型注解
    // 注意：它不做类型检查，只是移除类型语法
    // 类型检查由 tsc --noEmit 完成
    '@babel/preset-typescript',
  ],
};
```

### 3.4 Preset 执行顺序

> [!IMPORTANT]
> Babel 的 Presets 是**从后往前**执行的！

执行顺序：
1. `@babel/preset-typescript` - 移除类型注解
2. `@babel/preset-react` - 转换 JSX
3. `@babel/preset-env` - 语法降级和 polyfill

### 3.5 @babel/preset-env 详解

这是最重要的 preset，负责根据目标环境进行语法转换。

#### useBuiltIns 选项

| 值 | 说明 |
|---|------|
| `false` | 不自动引入 polyfill |
| `"entry"` | 在入口文件引入所有 polyfill |
| `"usage"` | 按需引入使用到的 polyfill（推荐） |

**示例：**

```javascript
// useBuiltIns: "usage"
[
  '@babel/preset-env',
  {
    useBuiltIns: 'usage',
    corejs: 3,  // 指定 core-js 版本
  },
]
```

使用 `"usage"` 时，Babel 会自动分析代码，只引入用到的 polyfill：

```javascript
// 源码
const promise = Promise.resolve();
const arr = [1, 2, 3].includes(2);

// 编译后会自动添加
import "core-js/modules/es.promise.js";
import "core-js/modules/es.array.includes.js";
```

#### targets 选项

指定目标浏览器或 Node.js 版本：

```javascript
{
  targets: '> 0.5%, last 2 versions, not dead'
  // 或
  targets: {
    chrome: '90',
    firefox: '88',
    safari: '14',
    ios: '14'
  }
}
```

也可以在 `package.json` 中配置：

```json
{
  "browserslist": [
    "> 0.5%",
    "last 2 versions",
    "not dead"
  ]
}
```

### 3.6 @babel/preset-react 详解

#### runtime 选项

| 值 | 说明 |
|---|------|
| `"automatic"` | 新的 JSX 转换（React 17+）|
| `"classic"` | 旧的 JSX 转换 |

**对比：**

```tsx
// automatic（推荐）
export default {
 presets: [
    ['@babel/preset-react', { runtime: 'automatic' }]
  ]
}

// 源码
function App() {
  return <div>Hello</div>;
}

// 编译后
import { jsx as _jsx } from 'react/jsx-runtime';
function App() {
  return _jsx('div', { children: 'Hello' });
}
```

```tsx
// classic
export default {
  presets: [
    ['@babel/preset-react', { runtime: 'classic' }]
  ]
}

// 源码
import React from 'react';  // 必须导入
function App() {
  return <div>Hello</div>;
}

// 编译后
function App() {
  return React.createElement('div', null, 'Hello');
}
```

### 3.7 @babel/preset-typescript 详解

> [!WARNING]
> `@babel/preset-typescript` 只移除类型注解，**不做类型检查**！

类型检查由 TypeScript 编译器完成：

```json
{
  "scripts": {
    "prebuild": "tsc --noEmit",  // 打包前先做类型检查
    "build": "rollup -c"
  }
}
```

---

## 四、Rollup 配置详解

### 4.1 基本概念

Rollup 是一个 JavaScript 模块打包器，特别适合打包库和应用。

**核心概念：**
- **Input**：入口文件
- **Output**：输出配置
- **Plugins**：插件系统，扩展 Rollup 功能

### 4.2 完整配置文件

创建 `rollup.config.ts`：

```typescript
render_diffs(file:///c:/Users/14945/Desktop/test/工程化/roullp/04-rollup_react/rollup.config.ts)
```

### 4.3 Output 配置详解

```typescript
output: {
  dir: './dist',                    // 输出目录
  format: 'es',                     // 输出格式：ES Module
  entryFileNames: '[name]-[hash:8].js',   // 入口文件命名
  chunkFileNames: 'chunks/[name]-[hash:8].js',  // 代码分割文件命名
  assetFileNames: 'assets/[name]-[hash:8][extname]',  // 资源文件命名
  sourcemap: isDev,                 // 开发环境生成 sourcemap
}
```

#### format 选项

| 值 | 说明 | 使用场景 |
|---|------|---------|
| `'es'` | ES Module 格式 | 现代浏览器、打包库 |
| `'cjs'` | CommonJS 格式 | Node.js |
| `'umd'` | UMD 格式 | 浏览器和 Node.js 都支持 |
| `'iife'` | 立即执行函数 | 浏览器 `<script>` 标签 |

#### 文件命名占位符

| 占位符 | 说明 |
|--------|------|
| `[name]` | 文件名（不含扩展名）|
| `[hash]` | 文件内容的 hash 值 |
| `[hash:8]` | hash 值的前 8 位 |
| `[extname]` | 文件扩展名（含 `.`）|

**示例：**

```typescript
entryFileNames: '[name]-[hash:8].js'
// 输出：main-a1b2c3d4.js

chunkFileNames: 'chunks/[name]-[hash:8].js'
// 输出：chunks/vendor-e5f6g7h8.js

assetFileNames: 'assets/[name]-[hash:8][extname]'
// 输出：assets/logo-i9j0k1l2.png
```

---

## 五、Rollup 插件详解

插件是 Rollup 的核心功能扩展方式。**插件的执行顺序非常重要！**

### 5.1 插件执行顺序规则

```typescript
plugins: [
  // 1. 清理插件（最先执行）
  clear(),
  
  // 2. 文件解析相关
  alias(),    // 路径别名
  resolve(),  // 解析 node_modules
  
  // 3. 代码转换
  commonjs(), // CommonJS 转 ES6
  image(),    // 图片处理
  babel(),    // 代码转译
  postcss(),  // 样式处理
  
  // 4. 代码替换
  replace(),  // 环境变量替换
  
  // 5. HTML 生成
  htmlTemplate(),
  
  // 6. 优化插件（最后执行）
  terser(),      // 压缩
  visualizer(),  // 分析
  
  // 7. 开发服务器（watch 模式）
  serve(),
  livereload(),
]
```

### 5.2 rollup-plugin-clear

**作用：** 在打包前清理输出目录

**安装：**
```bash
yarn add -D rollup-plugin-clear
```

**配置：**
```typescript
import clear from 'rollup-plugin-clear';

plugins: [
  clear({
    targets: ['dist'],  // 要清理的目录
  }),
]
```

> [!IMPORTANT]
> `clear` 插件必须放在所有插件的**最前面**，确保在其他插件执行前清理目录。

### 5.3 @rollup/plugin-alias

**作用：** 配置路径别名，简化导入路径

**安装：**
```bash
yarn add -D @rollup/plugin-alias
```

**配置：**
```typescript
import alias from '@rollup/plugin-alias';
import { fileURLToPath } from 'node:url';

plugins: [
  alias({
    entries: [
      {
        find: '@',  // 别名
        replacement: fileURLToPath(new URL('./src', import.meta.url)),  // 实际路径
      },
    ],
  }),
]
```

**使用示例：**
```typescript
// 使用前
import App from '../../components/App';
import Button from '../../../ui/Button';

// 使用后
import App from '@/components/App';
import Button from '@/ui/Button';
```

> [!NOTE]
> 配置别名后，还需要在 `tsconfig.json` 中配置 `paths`，确保 TypeScript 也能识别别名。

### 5.3 @rollup/plugin-node-resolve

**作用：** 解析 `node_modules` 中的第三方模块

**为什么需要：** Rollup 默认只能解析相对路径，无法解析 `node_modules` 中的包。

**安装：**
```bash
yarn add -D @rollup/plugin-node-resolve
```

**配置：**
```typescript
import resolve from '@rollup/plugin-node-resolve';

plugins: [
  resolve({
    extensions: ['.js', '.jsx', '.ts', '.tsx'],  // 支持的文件扩展名
    browser: true,  // 优先使用 package.json 中的 browser 字段
  }),
]
```

**参数详解：**

| 参数 | 说明 |
|------|------|
| `extensions` | 自动解析的文件扩展名，可以省略导入时的扩展名 |
| `browser` | 优先使用 `package.json` 的 `browser` 字段（用于浏览器环境）|
| `mainFields` | 解析 package.json 时查找的字段顺序 |

**示例：**
```typescript
// 配置 extensions 后
import Button from './Button';  // 自动解析为 Button.tsx

// 配置 browser: true 后
// 优先使用包的 browser 版本（如果有的话）
import React from 'react';  // 可能使用 react/umd/react.production.min.js
```

### 5.4 @rollup/plugin-commonjs

**作用：** 将 CommonJS 模块转换为 ES6 模块

**为什么需要：** Rollup 只能处理 ES Module，而很多 npm 包still使用 CommonJS 格式。

**安装：**
```bash
yarn add -D @rollup/plugin-commonjs
```

**配置：**
```typescript
import commonjs from '@rollup/plugin-commonjs';

plugins: [
  commonjs(),
]
```

**转换示例：**
```javascript
// CommonJS 模块
const React = require('react');
module.exports = App;

// 转换为 ES6
import React from 'react';
export default App;
```

> [!TIP]
> `commonjs()` 插件通常放在 `resolve()` 后面，确保先解析好模块路径再转换。

### 5.5 @rollup/plugin-image

**作用：** 处理图片资源，可以转为 base64 或复制文件

**安装：**
```bash
yarn add -D @rollup/plugin-image
```

**配置：**
```typescript
import image from '@rollup/plugin-image';

plugins: [
  image(),
]
```

**使用示例：**
```typescript
import logo from '@/assets/img/logo.png';

function App() {
  return <img src={logo} alt="logo" />;
}
```

**处理方式：**
- 小图片（< 某个阈值）：转为 base64 内联到 JS 中
- 大图片：复制到输出目录，返回路径

### 5.6 @rollup/plugin-babel

**作用：** 使用 Babel 转译代码（JSX、TypeScript、语法降级）

**安装：**
```bash
yarn add -D @rollup/plugin-babel @babel/core
```

**配置：**
```typescript
import babel from '@rollup/plugin-babel';

plugins: [
  babel({
    exclude: 'node_modules/**',  // 排除 node_modules
    extensions: ['.js', '.jsx', '.ts', '.tsx'],  // 处理的文件类型
    babelHelpers: 'bundled',  // helpers 处理方式
  }),
]
```

**参数详解：**

| 参数 | 说明 |
|------|------|
| `exclude` | 排除不需要转译的文件（通常排除 node_modules）|
| `extensions` | 要处理的文件扩展名 |
| `babelHelpers` | Babel helpers 的处理方式 |

#### babelHelpers 选项

| 值 | 说明 | 使用场景 |
|---|------|---------|
| `'bundled'` | 将 helpers 打包进输出文件 | 应用项目（推荐）|
| `'runtime'` | 从 `@babel/runtime` 导入 | 库项目 |
| `'inline'` | 在每个文件中内联 helpers | 小项目 |

**什么是 Babel helpers？**

Babel 转译代码时会生成一些辅助函数（helpers），例如：

```javascript
// 源码：使用 class
class App extends Component {}

// 转译后会生成 _inherits helper
function _inherits(subClass, superClass) {
  // ... helper 代码
}
```

### 5.7 rollup-plugin-postcss

**作用：** 处理 CSS、SCSS、CSS Modules

**安装：**
```bash
yarn add -D rollup-plugin-postcss postcss sass
```

**配置：**
```typescript
import postcss from 'rollup-plugin-postcss';

plugins: [
  postcss({
    extract: true,        // 提取为单独的 CSS 文件
    minimize: isProd,     // 生产环境压缩
    sourceMap: isDev,     // 开发环境生成 sourcemap
    modules: true,        // 启用 CSS Modules
    extensions: ['.css', '.scss'],  // 支持的文件类型
  }),
]
```

**参数详解：**

| 参数 | 说明 |
|------|------|
| `extract` | 是否提取为单独的 CSS 文件（`false` 为内联到 JS）|
| `minimize` | 是否压缩 CSS |
| `sourceMap` | 是否生成 source map |
| `modules` | 是否启用 CSS Modules |
| `extensions` | 处理的文件扩展名 |

#### CSS Modules 使用

**SCSS 文件：** `src/assets/index.modules.scss`

```scss
.h1-text {
  font-size: 60px;
}

.p-text {
  background-color: aqua;
  margin: 20px 0;
}

.button-box {
  border: 1px solid white;
  padding: 20px;
  background-color: red;
  color: white;
}
```

**React 组件：**
```tsx
import cssModules from '@/assets/index.modules.scss';

function App() {
  return (
    <div>
      <h1 className={cssModules['h1-text']}>Hello React</h1>
      <p className={cssModules['p-text']}>Content</p>
      <button className={cssModules['button-box']}>Click</button>
    </div>
  );
}
```

**编译后的类名：**
```css
/* 原始类名会被hash化，避免冲突 */
.index-modules_h1-text__TFLLJ { font-size: 60px; }
.index-modules_p-text__GUKOS { background-color: aqua; }
.index-modules_button-box__3Y3o7 { background-color: red; }
```

> [!WARNING]
> CSS Modules 的类名访问：
> - 驼峰命名：`cssModules.h1Text`
> - 中划线命名：`cssModules['h1-text']`（推荐，避免命名转换问题）

**类型声明：** `global.d.ts`

```typescript
declare module '*.scss' {
  const cssModules: Record<string, string>;
  export default cssModules;
}

declare module '*.css' {
  const cssModules: Record<string, string>;
  export default cssModules;
}
```

### 5.8 @rollup/plugin-replace

**作用：** 替换代码中的字符串，常用于注入环境变量

**安装：**
```bash
yarn add -D @rollup/plugin-replace
```

**配置：**
```typescript
import replace from '@rollup/plugin-replace';

plugins: [
  replace({
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
    preventAssignment: true,  // 防止替换赋值语句
  }),
]
```

**使用示例：**
```typescript
// 源码
if (process.env.NODE_ENV === 'development') {
  console.log('Debug info');
}

// 替换后（开发环境）
if ("development" === 'development') {
  console.log('Debug info');
}

// 替换后（生产环境）
if ("production" === 'development') {
  console.log('Debug info');
}
// 这段代码会被 Tree Shaking 移除
```

> [!IMPORTANT]
> 环境变量值必须用 `JSON.stringify()` 包裹，否则会被替换为标识符而不是字符串。

### 5.9 rollup-plugin-generate-html-template

**作用：** 根据模板生成 HTML 文件，自动注入打包后的 JS 和 CSS

**安装：**
```bash
yarn add -D rollup-plugin-generate-html-template
```

**配置：**
```typescript
import htmlTemplate from 'rollup-plugin-generate-html-template';

plugins: [
  htmlTemplate({
    template: './public/index.html',  // HTML 模板路径
    target: 'index.html',             // 输出文件名
    attrs: ['type="module"'],         // script 标签的属性
  }),
]
```

**HTML 模板：** `public/index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Rollup React App</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```

**生成的 HTML：** `dist/index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Rollup React App</title>
    <link rel="stylesheet" type="text/css" href="bundle.css">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="main-a1b2c3d4.js"></script>
  </body>
</html>
```

### 5.10 @rollup/plugin-terser

**作用：** 压缩和混淆 JavaScript 代码

**安装：**
```bash
yarn add -D @rollup/plugin-terser
```

**配置：**
```typescript
import terser from '@rollup/plugin-terser';

plugins: [
  ...(isProd ? [terser()] : []),  // 仅生产环境使用
]
```

**效果：**
```javascript
// 压缩前
function App() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>
    </div>
  );
}

// 压缩后
function App(){const[t,n]=useState(0);return jsx("div",{children:jsx("button",{onClick:()=>n(t+1),children:["Count: ",t]})})}
```

> [!TIP]
> `terser` 插件应该放在插件列表的最后，确保优先处理其它转换后的代码。

### 5.11 rollup-plugin-visualizer

**作用：** 生成打包体积分析报告

**安装：**
```bash
yarn add -D rollup-plugin-visualizer
```

**配置：**
```typescript
import { visualizer } from 'rollup-plugin-visualizer';

plugins: [
  ...(isProd ? [
    visualizer({
      filename: './dist/stats.html',  // 报告文件路径
      open: false,                    // 不自动打开浏览器
    }),
  ] : []),
]
```

**生成的报告：**

报告会以可视化的方式展示：
- 每个模块的大小
- 依赖关系
- 哪些模块占用空间最大

### 5.12 rollup-plugin-serve

**作用：** 开发服务器，提供本地HTTP服务

**安装：**
```bash
yarn add -D rollup-plugin-serve
```

**配置：**
```typescript
import serve from 'rollup-plugin-serve';

plugins: [
  ...(isDev ? [
    serve({
      port: 3000,              // 端口号
      open: true,              // 自动打开浏览器
      contentBase: ['dist'],   // 服务根目录
    }),
  ] : []),
]
```

### 5.13 rollup-plugin-livereload

**作用：** 文件变化时自动刷新浏览器

**安装：**
```bash
yarn add -D rollup-plugin-livereload
```

**配置：**
```typescript
import livereload from 'rollup-plugin-livereload';

plugins: [
  ...(isDev ? [
    livereload({
      watch: 'dist',  // 监听 dist 目录的变化
    }),
  ] : []),
]
```

> [!NOTE]
> `serve` 和 `livereload` 通常一起使用，实现开发时的热更新功能。

---

## 六、完整示例代码

### 6.1 入口文件

**`src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

### 6.2 App 组件

**`src/App.tsx`**

```tsx
import { useState } from 'react';
import cssModules from '@/assets/index.modules.scss';
import logoReact from '@/assets/img/react-logo.svg';
import logoRollup from '@/assets/img/rollup-logo.svg';

function App() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <img src={logoReact} alt="React" />
      <img src={logoRollup} alt="Rollup" />
      <h1 className={cssModules['h1-text']}>Hello React</h1>
      <p className={cssModules['p-text']}>Count: {count}</p>
      <button 
        className={cssModules['button-box']}
        onClick={() => setCount(count + 1)}
      >
        +1
      </button>
    </div>
  );
}

export default App;
```

### 6.3 NPM Scripts

**`package.json`**

```json
{
  "scripts": {
    "dev": "cross-env NODE_ENV=development rollup -c rollup.config.ts --configPlugin typescript -w",
    "build": "cross-env NODE_ENV=production rollup -c rollup.config.ts --configPlugin typescript",
    "predev": "tsc --noEmit",
    "prebuild": "tsc --noEmit"
  }
}
```

**命令说明：**

| 命令 | 说明 |
|------|------|
| `yarn dev` | 启动开发服务器，监听文件变化 |
| `yarn build` | 生产环境打包 |
| `predev` / `prebuild` | 打包前先执行类型检查 |

---

## 七、常见问题与解决方案

### 7.1 React is not defined

**问题描述：**
```
ReferenceError: React is not defined
```

**原因：** 使用旧的 JSX 转换，但没有导入 React。

**解决方案：**

方案 1：使用新的 JSX 转换（推荐）

```javascript
// babel.config.js
export default {
  presets: [
    ['@babel/preset-react', { runtime: 'automatic' }]
  ]
};

// tsconfig.json
{
  "compilerOptions": {
    "jsx": "react-jsx"
  }
}
```

方案 2：手动导入 React

```tsx
import React from 'react';  // 每个 JSX 文件都要导入

function App() {
  return <div>Hello</div>;
}
```

### 7.2 CSS Modules 类名未生效

**问题描述：** 打包后 HTML 中没有 CSS Modules 生成的类名。

**原因：** CSS Modules 导入方式不对。

**解决方案：**

```tsx
// ❌ 错误
import './styles.modules.scss';

// ✅ 正确
import styles from './styles.modules.scss';

// 使用
<div className={styles.container}>...</div>
```

### 7.3 路径别名不生效

**问题描述：** 使用 `@/` 别名导入时报错找不到模块。

**解决方案：** 确保同时配置了 `tsconfig.json` 和 `rollup.config.ts`：

**tsconfig.json:**
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

**rollup.config.ts:**
```typescript
import alias from '@rollup/plugin-alias';
import { fileURLToPath } from 'node:url';

plugins: [
  alias({
    entries: [
      {
        find: '@',
        replacement: fileURLToPath(new URL('./src', import.meta.url)),
      },
    ],
  }),
]
```

### 7.4 打包后文件过大

**解决方案：**

1. **使用 visualizer 分析**：
```typescript
plugins: [
  visualizer({
    filename: './dist/stats.html',
  }),
]
```

2. **代码分割**：
```typescript
output: {
  manualChunks: {
    vendor: ['react', 'react-dom'],
  },
}
```

3. **Tree Shaking**：
   - 确保使用 ES Module
   - 使用 `terser` 压缩

### 7.5 开发服务器无法访问

**问题描述：** 运行 `yarn dev` 后无法打开 `http://localhost:3000`

**解决方案：**

1. 检查端口是否被占用
2. 确保配置了 `serve` 插件
3. 检查 `dist` 目录是否生成了文件

```typescript
plugins: [
  serve({
    port: 3000,
    open: true,
    contentBase: ['dist'],
  }),
]
```

---

## 八、最佳实践

### 8.1 插件顺序很重要

正确的插件顺序：

```typescript
plugins: [
  clear(),       // 1. 清理
  alias(),       // 2. 别名
  resolve(),     // 3. 解析
  commonjs(),    // 4. 转换
  image(),       // 5. 资源
  babel(),       // 6. 转译
  postcss(),     // 7. 样式
  replace(),     // 8. 替换
  htmlTemplate(),// 9. HTML
  terser(),      // 10. 压缩（生产）
  visualizer(),  // 11. 分析（生产）
  serve(),       // 12. 服务器（开发）
  livereload(),  // 13. 热更新（开发）
]
```

### 8.2 区分开发和生产环境

```typescript
const isDev = process.env.NODE_ENV === 'development';
const isProd = process.env.NODE_ENV === 'production';

export default {
  output: {
    sourcemap: isDev,  // 只在开发环境生成 sourcemap
    entryFileNames: isProd ? '[name]-[hash:8].js' : '[name].js',
  },
  plugins: [
    postcss({
      minimize: isProd,  // 只在生产环境压缩
    }),
    ...(isProd ? [terser(), visualizer()] : []),
    ...(isDev ? [serve(), livereload()] : []),
  ],
};
```

### 8.3 合理使用 CSS Modules

**推荐的命名方式：**
```scss
/* 使用中划线命名（推荐） */
.button-primary { }
.card-header { }

/* 使用：cssModules['button-primary'] */
```

**不推荐：**
```scss
/* 驼峰命名（容易出错） */
.buttonPrimary { }

/* 使用：cssModules.buttonPrimary 或 cssModules['buttonPrimary'] */
/* 但 CSS 编译器可能会将其转换为 button-primary */
```

### 8.4 TypeScript 类型声明

创建 `global.d.ts`：

```typescript
// CSS Modules
declare module '*.scss' {
  const cssModules: Record<string, string>;
  export default cssModules;
}

declare module '*.css' {
  const cssModules: Record<string, string>;
  export default cssModules;
}

// 图片
declare module '*.png';
declare module '*.jpg';
declare module '*.svg';
declare module '*.gif';

// 插件
declare module 'rollup-plugin-clear';
declare module 'rollup-plugin-generate-html-template' {
  const htmlTemplate: (options?: any) => any;
  export default htmlTemplate;
}
```

### 8.5 性能优化

1. **启用 Tree Shaking**：
   - 使用 ES Module
   - 配置 `package.json` 的 `sideEffects`

2. **代码分割**：
```typescript
output: {
  manualChunks: {
    vendor: ['react', 'react-dom'],
  },
}
```

3. **压缩优化**：
```typescript
terser({
  compress: {
    drop_console: true,  // 移除 console
  },
})
```

##九、总结

### 9.1 配置检查清单

- [ ] 安装所有必需的依赖
- [ ] 配置 `tsconfig.json`（路径别名、JSX）
- [ ] 配置 `babel.config.js`（presets 顺序）
- [ ] 配置 `rollup.config.ts`（插件顺序）
- [ ] 创建 `global.d.ts`（类型声明）
- [ ] 配置 NPM Scripts
- [ ] 测试开发环境（`yarn dev`）
- [ ] 测试生产构建（`yarn build`）

### 9.2 核心要点

1. **TypeScript 只做类型检查**，转译由 Babel 完成
2. **Babel Presets 从后往前执行**
3. **Rollup 插件顺序很重要**
4. **使用新的 JSX 转换**（`runtime: 'automatic'`）
5. **CSS Modules 使用中划线命名**
6. **区分开发和生产环境配置**

### 9.3 参考资源

- [Rollup 官方文档](https://rollupjs.org/)
- [Babel 官方文档](https://babeljs.io/)
- [TypeScript 官方文档](https://www.typescriptlang.org/)
- [React 官方文档](https://react.dev/)

---

Happy Coding! 🎉
