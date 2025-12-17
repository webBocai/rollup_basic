# Rollup 打包 React 组件库完整教程

本教程详细讲解如何使用 Rollup 打包 React 组件库,包括配置、本地调试、类型声明生成以及发布到 npm 的完整流程。

## 一、库打包 vs 业务打包的核心区别

### 1.1 打包目标不同

#### 业务打包 (应用打包)

**目标:** 生成可直接在浏览器运行的代码  
**工具:** Webpack、Vite 等

**特点:**
- 打包所有依赖(包括 node_modules)
- 代码分割 (Code Splitting)
- 生成 HTML、CSS、优化资源
- 包含运行时环境
- 优化打包体积和加载性能

#### 库打包 (组件库打包)

**目标:** 生成可被其他项目引用的代码包  
**工具:** Rollup、tsup 等

**特点:**
- 不打包外部依赖 (external)
- 生成多种模块格式 (CJS、ESM)
- 保持代码结构清晰
- 生成类型声明文件 (.d.ts)
- Tree-shaking 友好

### 1.2 关键差异对比表

| 特性 | 业务打包 | 库打包 |
|------|---------|--------|
| **依赖处理** | 全部打包进 bundle | 标记为 external,不打包 |
| **输出格式** | 单一格式 (通常 IIFE/UMD) | 多格式 (CJS + ESM) |
| **Tree-shaking** | 内部优化 | 必须支持,保证使用者可 tree-shake |
| **压缩混淆** | 必须 | 可选 (通常不混淆) |
| **Source Map** | 必须 | 可选 |
| **类型声明** | 不需要 | 必须生成 .d.ts |
| **体积优化** | 极致优化 | 保持代码可读性 |

### 1.3 为什么库打包不打包依赖?

::: danger 错误做法
如果库打包了 React,用户项目中会出现两份 React,导致:
- 包体积翻倍
- React Hooks 报错 (多个 React 实例)
- 版本冲突
:::

::: tip 正确做法
库将 React 标记为 `external` 和 `peerDependencies`,用户项目只会安装一份 React
:::

**配置示例:**

```javascript
// rollup.config.js
export default {
  // ...
  external: [
    'react',           // 不打包 React
    'react-dom',       // 不打包 React-DOM
    /@babel\/runtime/, // 不打包 Babel 运行时
    'lodash'           // 不打包工具库
  ]
}
```

```json
// package.json
{
  "peerDependencies": {
    "react": ">=18.0.0",      // 告诉用户需要安装的版本
    "react-dom": ">=18.0.0"
  },
  "dependencies": {
    "@babel/runtime": "^7.28.4"  // 库的必需依赖
  }
}
```

## 二、Rollup 配置详解

### 2.1 完整配置文件

```typescript
// rollup.config.ts
import { defineConfig } from 'rollup';
import resolveNode from '@rollup/plugin-node-resolve';
import commonJS from '@rollup/plugin-commonjs';
import babel from '@rollup/plugin-babel';
import typescript from '@rollup/plugin-typescript';
import dts from 'rollup-plugin-dts';

export default defineConfig([
  // 任务 1: 打包 JS 代码 (CommonJS 和 ESM)
  {
    input: './src/index.tsx',
    
    // 输出两种格式
    output: [
      {
        file: './dist/index.js',
        format: 'cjs',  // CommonJS 格式,适用于 Node.js
        globals: {
          react: 'react',
          'react-dom': 'react-dom',
          _: 'lodash',
        },
      },
      {
        file: './dist/index.esm.js',
        format: 'es',  // ES Module 格式,支持 Tree-shaking
        globals: {
          react: 'react',
          'react-dom': 'react-dom',
          _: 'lodash',
        },
      },
    ],
    
    plugins: [
      // 1. 解析 node_modules 中的模块
      resolveNode(),
      
      // 2. 将 CommonJS 模块转换为 ES6
      commonJS(),
      
      // 3. 编译 TypeScript
      typescript({
        tsconfig: './tsconfig.json',
        declaration: false,  // 这里不生成类型,交给任务2
        declarationDir: undefined,
        sourceMap: false,
      }),
      
      // 4. 使用 Babel 转换代码
      babel({
        babelHelpers: 'runtime',  // 使用 @babel/runtime
        extensions: ['.js', '.jsx', '.ts', '.tsx'],
        exclude: 'node_modules/**',
      }),
    ],
    
    // 排除不需要打包的依赖
    external: ['react', 'react-dom', /@babel\/runtime/, 'lodash'],
  },

  // 任务 2: 打包 TypeScript 类型声明 (.d.ts)
  {
    input: './src/index.tsx',
    output: [{ file: 'dist/index.d.ts', format: 'es' }],
    plugins: [dts()],  // 使用 rollup-plugin-dts
  },
]);
```

### 2.2 插件详解

#### @rollup/plugin-node-resolve

**作用:** 解析 node_modules 中的第三方模块

```javascript
import resolveNode from '@rollup/plugin-node-resolve';

resolveNode({
  extensions: ['.js', '.jsx', '.ts', '.tsx'],
  browser: false,  // 库打包通常设为 false
})

// 示例: 可以解析这样的导入
import _ from 'lodash';  // 从 node_modules 导入
```

#### @rollup/plugin-commonjs

**作用:** 将 CommonJS 模块转换为 ES6,以便 Rollup 处理

```javascript
import commonJS from '@rollup/plugin-commonjs';

// 很多 npm 包是 CommonJS 格式:
// const foo = require('foo');  ← CommonJS
// import foo from 'foo';       ← ES6

commonJS();  // 让 Rollup 能处理 require() 语法
```

#### @rollup/plugin-typescript

**作用:** 编译 TypeScript 代码

```javascript
import typescript from '@rollup/plugin-typescript';

typescript({
  tsconfig: './tsconfig.json',
  declaration: false,        // 是否生成 .d.ts
  declarationDir: undefined,
  sourceMap: false,
})
```

::: tip 注意
这个插件只负责编译,类型声明由 `rollup-plugin-dts` 处理
:::

#### @rollup/plugin-babel

**作用:** 将现代 JavaScript 转换为兼容旧浏览器的代码

```javascript
import babel from '@rollup/plugin-babel';

babel({
  babelHelpers: 'runtime',  // 重要! 使用 @babel/runtime 避免重复代码
  extensions: ['.js', '.jsx', '.ts', '.tsx'],
  exclude: 'node_modules/**',
})
```

::: warning 为什么 babelHelpers 设为 'runtime'?
如果不使用 runtime,每个文件都会注入 helper 函数,导致代码重复

**不使用 runtime:**
```javascript
// File1.js
function _defineProperty(obj, key, value) { ... }
class Foo {}

// File2.js
function _defineProperty(obj, key, value) { ... }  // 重复!
class Bar {}
```

**使用 runtime:**
```javascript
// File1.js
import _defineProperty from '@babel/runtime/helpers/defineProperty';
class Foo {}

// File2.js
import _defineProperty from '@babel/runtime/helpers/defineProperty';  // 复用!
class Bar {}
```
:::

**对应的 babel.config.js:**

```javascript
// babel.config.js
export default {
  presets: [
    [
      '@babel/preset-env',
      {
        useBuiltIns: 'usage',  // 按需引入 polyfill
        corejs: 3,
      },
    ],
    [
      '@babel/preset-react',
      {
        runtime: 'automatic',  // 使用新的 JSX 转换
      },
    ],
  ],
  plugins: [
    '@babel/plugin-transform-runtime'  // 配合 babelHelpers: 'runtime'
  ],
};
```

#### rollup-plugin-dts

**作用:** 将所有 .d.ts 文件合并成一个类型声明文件

```javascript
import dts from 'rollup-plugin-dts';

// 任务 2: 专门处理类型声明
{
  input: './src/index.tsx',
  output: [{ file: 'dist/index.d.ts', format: 'es' }],
  plugins: [dts()],
}

// 最终生成:
// dist/index.d.ts  ← 包含所有导出的类型
```

### 2.3 打包脚本

```json
// package.json
{
  "scripts": {
    "build": "rollup -c rollup.config.ts --configPlugin typescript"
  }
}
```

**运行打包:**

```bash
yarn build

# 输出文件:
# dist/index.js       ← CommonJS 格式
# dist/index.esm.js   ← ES Module 格式
# dist/index.d.ts     ← TypeScript 类型声明
```

## 三、package.json 关键字段详解

### 3.1 完整配置示例

```json
{
  "name": "rollup-js-utils",
  "version": "0.0.2",
  "type": "module",
  
  "main": "./dist/index.js",
  "module": "./dist/index.esm.js",
  "types": "./dist/index.d.ts",
  
  "files": [
    "dist",
    "README.md",
    "package.json"
  ],
  
  "exports": {
    ".": {
      "import": "./dist/index.esm.js",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  
  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  },
  
  "dependencies": {
    "@babel/runtime": "^7.28.4"
  }
}
```

### 3.2 字段详细说明

#### main - CommonJS 入口

```json
"main": "./dist/index.js"
```

**作用:** 指定 CommonJS 格式的入口文件,当用户使用 `require()` 时会加载这个文件

```javascript
// 用户代码 (Node.js 或旧版打包工具)
const { Add, sub } = require('rollup-js-utils');
//                   ↑ 加载 dist/index.js
```

#### module - ES Module 入口

```json
"module": "./dist/index.esm.js"
```

**作用:** 指定 ES Module 格式的入口文件,现代打包工具 (Webpack、Rollup、Vite) 会优先使用这个文件,支持 Tree-shaking

```javascript
// 用户代码
import { Add } from 'rollup-js-utils';
//       ↑ 只打包 Add,不会打包 sub (Tree-shaking)
//       加载 dist/index.esm.js
```

#### types - TypeScript 类型声明

```json
"types": "./dist/index.d.ts"
```

**作用:** 告诉 TypeScript 去哪里找类型声明文件

```typescript
// 用户代码 (TypeScript 项目)
import { Add, sub } from 'rollup-js-utils';
//                        ↑ TypeScript 会读取 dist/index.d.ts
//                          获得完整的类型提示和检查

// IDE 会提示:
// sub(num1: number, num2: number): number
```

#### files - 发布白名单

```json
"files": [
  "dist",
  "README.md",
  "package.json"
]
```

**作用:** 指定 `npm publish` 时要包含的文件/目录,只有列出的文件会被上传到 npm

::: tip 会发布的文件
- `dist/`
- `README.md`
- `package.json`
:::

::: danger 不会发布的文件
- `src/` - 源代码
- `node_modules/` - 依赖
- `.git/` - Git 仓库
- `rollup.config.ts` - 配置文件
- `tsconfig.json` - TypeScript 配置
:::

**最佳实践:**

```json
"files": [
  "dist",           // 必需: 打包后的代码
  "README.md",      // 必需: 文档
  "LICENSE"         // 推荐: 许可证
]
```

#### exports - 现代导出规范 (推荐)

```json
"exports": {
  ".": {
    "import": "./dist/index.esm.js",   // ESM 导入
    "require": "./dist/index.js",      // CJS 导入
    "types": "./dist/index.d.ts"       // 类型声明
  }
}
```

**作用:** `exports` 是新的模块导出标准 (Node.js 12.7+),优先级高于 main 和 module

```javascript
// 用户使用 ESM 导入:
import { Add } from 'rollup-js-utils';
//                   ↓ 匹配 "import" 字段
//                   加载 ./dist/index.esm.js

// 用户使用 CJS 导入:
const { Add } = require('rollup-js-utils');
//               ↓ 匹配 "require" 字段
//               加载 ./dist/index.js
```

**多入口导出示例:**

```json
"exports": {
  ".": {
    "import": "./dist/index.esm.js",
    "require": "./dist/index.js",
    "types": "./dist/index.d.ts"
  },
  "./utils": {
    "import": "./dist/utils.esm.js",
    "require": "./dist/utils.js",
    "types": "./dist/utils.d.ts"
  },
  "./components": {
    "import": "./dist/components.esm.js",
    "require": "./dist/components.js",
    "types": "./dist/components.d.ts"
  }
}
```

```javascript
// 用户可以这样导入:
import { Add } from 'rollup-js-utils';                 // 主入口
import { deepClone } from 'rollup-js-utils/utils';     // 工具函数
import { Button } from 'rollup-js-utils/components';   // 组件
```

### 3.3 字段优先级总结

::: info 优先级
```
exports > module > main
   ↓        ↓       ↓
最新标准  ESM   CJS (兼容旧版)
```

**推荐配置:** 同时提供 exports、module、main
- `exports`: 给现代打包工具和 Node.js 使用
- `module`: 给旧版打包工具使用 (Webpack 4 等)
- `main`: 给 Node.js 和极旧工具兼容
:::

### 3.4 依赖字段详解

#### peerDependencies - 同伴依赖

```json
"peerDependencies": {
  "react": ">=18.0.0",
  "react-dom": ">=18.0.0"
}
```

**作用:** 告诉用户"你需要自己安装这些依赖",库不会自动安装,避免版本冲突

```bash
# 用户安装你的库时会看到警告:
npm install rollup-js-utils
# ⚠️  WARN: rollup-js-utils requires react@>=18.0.0
# ⚠️  WARN: rollup-js-utils requires react-dom@>=18.0.0

# 用户需要手动安装:
npm install react react-dom
```

#### dependencies - 生产依赖

```json
"dependencies": {
  "@babel/runtime": "^7.28.4"
}
```

**作用:** 库的必需依赖,用户安装你的库时会自动安装

```bash
# 用户安装时:
npm install rollup-js-utils
# ✅ 自动安装 @babel/runtime@^7.28.4
```

#### devDependencies - 开发依赖

```json
"devDependencies": {
  "@types/react": "^19.2.7",
  "rollup": "^4.53.3",
  "typescript": "^5.9.3"
}
```

**作用:** 只在开发和构建时需要,不会被用户安装

```bash
# 库开发者运行:
npm install  # 安装 devDependencies

# 用户安装你的库时:
npm install rollup-js-utils  # 不会安装 devDependencies
```

## 四、TypeScript 类型声明生成

### 4.1 方法一: 使用 TypeScript 自带的 tsc

#### 配置 tsconfig.json

```json
{
  "compilerOptions": {
    "declaration": true,           // 开启类型声明生成
    "declarationDir": "./types",   // 类型文件输出目录
    "emitDeclarationOnly": true,   // 只生成类型,不生成 JS
    "outDir": "./dist"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

#### 打包脚本

```json
{
  "scripts": {
    "build:types": "tsc",
    "build:js": "rollup -c",
    "build": "npm run build:js && npm run build:types"
  }
}
```

**运行构建:**

```bash
yarn build

# 生成的文件结构:
dist/
  index.js
  index.esm.js
types/
  index.d.ts
  components/
    Add.d.ts
  utils/
    index.d.ts
```

#### 优缺点

::: tip 优点
- 官方工具,稳定可靠
- 保留源码目录结构
- 生成 source map
:::

::: warning 缺点
- 生成多个分散的 .d.ts 文件
- 用户需要配置复杂的类型路径
- 文件结构不够简洁
:::

### 4.2 方法二: 使用 rollup-plugin-dts (推荐)

#### 安装插件

```bash
yarn add -D rollup-plugin-dts
```

#### 配置 Rollup

```typescript
// rollup.config.ts
import dts from 'rollup-plugin-dts';

export default defineConfig([
  // 任务 1: 打包 JS 代码
  {
    input: './src/index.tsx',
    output: [ /* ... */ ],
    plugins: [
      typescript({
        declaration: false,  // ❗关闭,交给 dts 插件处理
      }),
      // ...
    ],
  },

  // 任务 2: 打包类型声明
  {
    input: './src/index.tsx',
    output: [{ file: 'dist/index.d.ts', format: 'es' }],
    plugins: [dts()],
  },
]);
```

#### 配置 tsconfig.json

```json
{
  "compilerOptions": {
    "declaration": true,         // ✅ 必须开启
    "emitDeclarationOnly": false,
    "declarationMap": true,      // 可选: 生成 source map
    // ...
  }
}
```

#### 生成结果

```bash
yarn build

# 生成单个类型文件:
dist/
  index.js
  index.esm.js
  index.d.ts      # ← 所有类型合并在一起!
  index.d.ts.map  # (如果开启 declarationMap)
```

```typescript
// dist/index.d.ts 示例
declare const Add: () => JSX.Element;
declare const sub: (num1: number, num2: number) => number;
declare const deepObj: (obj?: any) => any;

export { Add, deepObj, sub };
```

#### 优缺点

::: tip 优点
- 生成单个 .d.ts 文件,简洁清晰
- 自动处理类型引用
- 与 Rollup 配置统一
- 用户使用更方便
:::

::: warning 缺点
- 需要额外安装插件
- 不保留源码目录结构 (通常不影响)
:::

### 4.3 两种方法对比

| 特性 | tsc | rollup-plugin-dts |
|------|-----|-------------------|
| **输出** | 多个文件 | 单个文件 |
| **配置复杂度** | 简单 | 中等 |
| **用户体验** | 需配置路径 | 开箱即用 |
| **文件结构** | 保留源码结构 | 扁平化 |
| **推荐度** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

::: tip 最佳实践
- **小型库/单入口**: 使用 `rollup-plugin-dts`
- **大型库/多入口**: 根据需求选择,或混合使用
:::

## 五、使用 yalc 进行本地调试

### 5.1 传统方式的痛点

#### 你之前的手动流程

```bash
# 1. 打包库
cd /path/to/rollup-js-utils
yarn build

# 2. 手动复制 package.json 到 dist
cp package.json dist/

# 3. 进入 dist 目录
cd dist

# 4. 创建链接
yarn link

# 5. 在业务项目中使用
cd /path/to/my-app
yarn link rollup-js-utils

# 6. 每次修改后重复步骤 1-4
# 非常繁琐! 😖
```

#### 痛点总结

::: danger 传统方式的问题
- 手动复制 package.json 容易遗忘
- 需要频繁切换目录
- 每次修改都要重新 link
- yarn link 有时会有缓存问题
- 多个项目同时调试很混乱
:::

### 5.2 yalc 完美解决方案

#### 什么是 yalc?

::: info yalc 简介
**yalc = "Yet Another Local Cache"**

一个更好的本地包管理工具,替代 npm link/yarn link

**核心特点:**
- ✅ 模拟真实的 npm publish 流程
- ✅ 自动处理依赖关系
- ✅ 无需手动复制文件
- ✅ 支持多项目同时调试
- ✅ 无缓存问题
:::

### 5.3 yalc 安装与使用

#### 安装

```bash
# 全局安装 yalc
npm install -g yalc
# 或
yarn global add yalc
```

#### 基本使用流程

**步骤 1: 在库项目中发布到本地**

```bash
# 进入你的库项目
cd /path/to/rollup-js-utils

# 打包
yarn build

# 发布到 yalc 本地仓库
yalc publish

# 输出:
# ✅ rollup-js-utils@0.0.2 published in store.
```

::: details yalc 会做什么?
1. 读取 package.json 中的 "files" 字段
2. 复制 dist、README.md、package.json 到本地仓库
3. 生成本地版本记录

**本地仓库位置:**
- Windows: `C:\Users\<用户名>\.yalc\packages\rollup-js-utils`
- Mac/Linux: `~/.yalc/packages/rollup-js-utils`
:::

**步骤 2: 在业务项目中添加依赖**

```bash
# 进入业务项目
cd /path/to/my-app

# 添加本地包
yalc add rollup-js-utils

# 输出:
# ✅ Package rollup-js-utils@0.0.2 added.
```

::: details yalc 会做什么?
1. 从本地仓库复制 rollup-js-utils 到 node_modules
2. 修改 package.json 添加依赖:
   ```json
   "rollup-js-utils": "file:.yalc/rollup-js-utils"
   ```
3. 生成 yalc.lock 文件记录版本
:::

**步骤 3: 使用库**

```javascript
// my-app/src/App.jsx
import { Add, sub } from 'rollup-js-utils';

function App() {
  console.log(sub(10, 5)); // 5
  return <Add />;
}
```

**步骤 4: 更新库 (最重要!)**

```bash
# 修改库代码后,重新打包
cd /path/to/rollup-js-utils
yarn build

# 推送更新到所有使用的项目
yalc push

# 输出:
# ✅ Pushing rollup-js-utils@0.0.2 in /path/to/rollup-js-utils
# ✅ Pushing rollup-js-utils@0.0.2 in /path/to/my-app
# ✅ rollup-js-utils@0.0.2 published in store.
```

::: tip yalc push 的强大之处
1. 更新本地仓库
2. 自动找到所有使用此包的项目
3. 更新这些项目的 node_modules
4. **无需手动重新 add!**
:::

**步骤 5: 移除依赖 (调试结束后)**

```bash
# 在业务项目中移除 yalc 包
cd /path/to/my-app
yalc remove rollup-js-utils

# 恢复使用 npm 版本
yarn install
```

### 5.4 yalc 常用命令

```bash
# 📦 发布相关
yalc publish              # 发布到本地仓库
yalc publish --push       # 发布并推送到所有项目 (= publish + push)
yalc push                 # 推送更新到使用的项目

# 🔗 添加依赖
yalc add <package>        # 添加包
yalc add <package> --link # 添加包并创建符号链接 (类似 npm link)
yalc add <package>@version # 添加指定版本

# 🔄 更新依赖
yalc update               # 更新所有 yalc 包
yalc update <package>     # 更新指定包

# 🗑️ 移除依赖
yalc remove <package>     # 移除指定包
yalc remove --all         # 移除所有 yalc 包

# 📋 查看信息
yalc installations show <package>  # 显示包被哪些项目使用
yalc check                # 检查当前项目的 yalc 依赖状态
```

### 5.5 实战场景

#### 场景 1: 单项目调试

```bash
# 库项目
cd rollup-js-utils
yarn build && yalc push  # 一条命令搞定!

# 业务项目会自动更新,直接刷新页面即可看到效果
```

#### 场景 2: 多项目同时调试

```bash
# 同时给 3 个项目添加本地包
cd project-1 && yalc add rollup-js-utils
cd project-2 && yalc add rollup-js-utils
cd project-3 && yalc add rollup-js-utils

# 修改库代码后,一条命令更新所有项目
cd rollup-js-utils
yarn build && yalc push
# ✅ 3 个项目全部自动更新!
```

#### 场景 3: 结合 watch 模式

```bash
# 库项目使用 watch 模式
cd rollup-js-utils

# 方案 1: 使用 rollup watch
yarn add -D rollup-plugin-watch
# 配置 rollup 在每次编译完成后执行 yalc push

# 方案 2: 使用 nodemon
yarn add -D nodemon
```

**package.json 配置:**

```json
{
  "scripts": {
    "dev": "nodemon --watch src --exec 'yarn build && yalc push'"
  }
}
```

```bash
# 运行
yarn dev
# 现在修改代码会自动打包并推送到所有项目!
```

### 5.6 yalc vs npm link

| 特性 | yalc | npm link / yarn link |
|------|------|---------------------|
| **原理** | 复制文件到 node_modules | 创建符号链接 |
| **真实性** | 完全模拟 npm publish | 有时行为不一致 |
| **缓存问题** | 无 | 经常有缓存问题 |
| **多项目** | 完美支持 | 容易混乱 |
| **使用难度** | 简单 | 简单 |
| **推荐度** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |

### 5.7 最佳实践

::: tip 推荐工作流
1. 开发库时使用 `yalc publish`
2. 在业务项目中使用 `yalc add`
3. 修改代码后使用 `yalc push` 自动更新
4. 调试完成后使用 `yalc remove` 恢复正常依赖
5. 发布正式版本到 npm
:::

::: warning 注意事项
1. 不要把 `.yalc` 和 `yalc.lock` 提交到 Git
2. 添加到 `.gitignore`:
   ```
   .yalc/
   yalc.lock
   ```
3. 团队协作时要告知其他成员移除 yalc 依赖
4. CI/CD 环境中确保不使用 yalc 包
:::

## 六、发布到 npm

### 6.1 发布前准备

#### 1. 注册 npm 账号

访问 [https://www.npmjs.com/](https://www.npmjs.com/) 注册账号

或使用命令行:

```bash
npm adduser
# 输入: 用户名、密码、邮箱
```

#### 2. 登录 npm

```bash
# 登录
npm login

# 输入账号信息
# Username: your-username
# Password: ********
# Email: your-email@example.com

# 验证登录状态
npm whoami
# 输出: your-username
```

#### 3. 检查 package.json

```json
{
  "name": "rollup-js-utils",  // ❗确保名称在 npm 上唯一
  "version": "0.0.2",          // ❗每次发布需要更新版本号
  "description": "A React component library built with Rollup",
  "keywords": ["react", "components", "rollup"],  // 便于搜索
  "author": "Your Name <your-email@example.com>",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/your-username/rollup-js-utils"
  },
  "bugs": {
    "url": "https://github.com/your-username/rollup-js-utils/issues"
  },
  "homepage": "https://github.com/your-username/rollup-js-utils#readme"
}
```

#### 4. 检查包名是否可用

```bash
# 搜索包名
npm search rollup-js-utils

# 或访问
# https://www.npmjs.com/package/rollup-js-utils
```

::: warning 包名已存在?
如果包名已被占用,需要更换名称,例如:
```json
"name": "@your-username/rollup-js-utils"  // 作用域包
```
:::

#### 5. 完善 README.md

````markdown
# rollup-js-utils

> A React component library built with Rollup

## Installation

```bash
npm install rollup-js-utils
# or
yarn add rollup-js-utils
```

## Usage

```javascript
import { Add, sub, deepObj } from 'rollup-js-utils';

// Use component
<Add />

// Use utility
const result = sub(10, 5); // 5
```

## API

### Components

#### Add
A simple Add component.

### Utils

#### sub(num1, num2)
Subtract two numbers.

#### deepObj(obj)
Deep clone an object.

## License

MIT
````

### 6.2 发布流程

#### 方法 1: 手动发布

```bash
# 1. 确保代码已打包
yarn build

# 2. 检查将要发布的文件
npm pack --dry-run

# 输出:
# package: rollup-js-utils@0.0.2
# === Tarball Contents ===
# 1.2kB  dist/index.js
# 856B   dist/index.esm.js
# 234B   dist/index.d.ts
# 3.4kB  README.md
# 1.1kB  package.json

# 3. 发布
npm publish

# 输出:
# + rollup-js-utils@0.0.2
```

#### 方法 2: 使用脚本自动化

```json
// package.json
{
  "scripts": {
    "build": "rollup -c rollup.config.ts --configPlugin typescript",
    "prepublishOnly": "yarn build",  // 发布前自动打包
    "publish": "npm publish"
  }
}
```

```bash
# 运行
npm run publish
# 会自动执行: prepublishOnly -> build -> publish
```

### 6.3 版本管理

#### 语义化版本 (Semantic Versioning)

::: info 版本号格式
```
MAJOR.MINOR.PATCH
主版本.次版本.补丁版本

例如: 1.2.3
  1 = 主版本 (不兼容的 API 变更)
  2 = 次版本 (新功能,向下兼容)
  3 = 补丁版本 (Bug 修复)
```
:::

#### 使用 npm version 命令

```bash
# 补丁版本 (0.0.2 -> 0.0.3)
npm version patch
# 常用于: Bug 修复

# 次版本 (0.0.2 -> 0.1.0)
npm version minor
# 常用于: 新增功能

# 主版本 (0.0.2 -> 1.0.0)
npm version major
# 常用于: 破坏性变更

# 预发布版本 (0.0.2 -> 0.0.3-alpha.0)
npm version prerelease --preid=alpha
# 常用于: 测试版本
```

#### 自动化版本发布流程

```bash
# 1. 更新版本号并创建 Git tag
npm version patch -m "chore: release v%s"

# 2. 推送代码和 tag
git push && git push --tags

# 3. 发布到 npm
npm publish
```

**完整脚本:**

```json
// package.json
{
  "scripts": {
    "release:patch": "npm version patch && git push --follow-tags && npm publish",
    "release:minor": "npm version minor && git push --follow-tags && npm publish",
    "release:major": "npm version major && git push --follow-tags && npm publish"
  }
}
```

```bash
# 使用
yarn release:patch  # 发布补丁版本
```

### 6.4 发布作用域包

#### 什么是作用域包?

::: info 作用域包
**普通包:** `rollup-js-utils`  
**作用域包:** `@your-username/rollup-js-utils`

**优点:**
- ✅ 避免命名冲突
- ✅ 组织内部包管理
- ✅ 可以发布私有包
:::

#### 发布公开作用域包

```json
// package.json
{
  "name": "@your-username/rollup-js-utils",
  "version": "0.0.1"
}
```

```bash
# 发布 (默认作用域包是私有的,需要加 --access public)
npm publish --access public
```

#### 发布私有包 (需要付费)

```bash
npm publish  # 默认私有
# 需要 npm Pro/Teams/Enterprise 订阅
```

### 6.5 发布后验证

```bash
# 1. 查看包信息
npm view rollup-js-utils

# 2. 在新项目中安装测试
mkdir test-install
cd test-install
npm init -y
npm install rollup-js-utils

# 3. 测试导入
node
> const { sub } = require('rollup-js-utils');
> sub(10, 5)
5
```

### 6.6 取消发布

::: danger 谨慎使用
只能在发布后 72 小时内取消发布
:::

```bash
# 取消发布特定版本
npm unpublish rollup-js-utils@0.0.2

# 取消发布整个包
npm unpublish rollup-js-utils --force
```

::: warning 注意
- 取消发布后,该版本号不能再次使用
- 可能影响依赖你的包的用户
- 建议使用 `deprecate` 代替
:::

### 6.7 废弃版本

::: tip 推荐做法
废弃版本而不是取消发布
:::

```bash
# 废弃版本
npm deprecate rollup-js-utils@0.0.2 "This version has a critical bug, please upgrade to 0.0.3"

# 用户安装时会看到警告
npm install rollup-js-utils@0.0.2
# ⚠️  DEPRECATED: This version has a critical bug, please upgrade to 0.0.3
```

## 七、最佳实践与注意事项

### 7.1 目录结构建议

```
rollup-js-utils/
├── src/                    # 源代码
│   ├── components/
│   │   └── Add.tsx
│   ├── utils/
│   │   └── index.ts
│   └── index.tsx          # 主入口
├── dist/                   # 打包输出 (不提交到 Git)
│   ├── index.js
│   ├── index.esm.js
│   └── index.d.ts
├── .gitignore
├── babel.config.js
├── rollup.config.ts
├── tsconfig.json
├── package.json
├── README.md
└── LICENSE
```

**.gitignore 配置:**

```
dist/
node_modules/
.yalc/
yalc.lock
*.log
```

### 7.2 性能优化

#### Tree-shaking 优化

::: tip 好的做法 - 使用具名导出
```javascript
export const sub = (a, b) => a - b;
export const add = (a, b) => a + b;

// 用户可以 tree-shake
import { sub } from 'rollup-js-utils';  // 只打包 sub
```
:::

::: danger 差的做法 - 导出对象
```javascript
export default {
  sub: (a, b) => a - b,
  add: (a, b) => a + b,
};

// 用户无法 tree-shake
import utils from 'rollup-js-utils';  // 整个对象都会被打包
```
:::

#### 外部化依赖

```javascript
// rollup.config.ts
export default {
  external: [
    'react',
    'react-dom',
    'lodash',           // ❗大型库一定要外部化
    /@babel\/runtime/,
  ]
}
```

::: warning 不外部化的后果
如果不外部化 lodash,`dist/index.js` 会从 100KB 增加到 1MB+
:::

### 7.3 类型安全

#### 导出所有类型

```typescript
// src/types.ts
export interface User {
  id: number;
  name: string;
}

export type Result<T> = {
  data: T;
  error?: string;
};

// src/index.tsx
export { User, Result } from './types';
export const fetchUser = (): Promise<User> => { /* ... */ };
```

```typescript
// 用户可以使用类型
import { fetchUser, User } from 'rollup-js-utils';
const user: User = await fetchUser();
```

### 7.4 peerDependencies 版本范围

::: tip 推荐 - 使用范围
```json
{
  "peerDependencies": {
    "react": ">=18.0.0"
  }
}
```
:::

::: warning 不推荐 - 精确版本
```json
{
  "peerDependencies": {
    "react": "18.2.0"  // 太严格
  }
}
```
:::

**其他常用范围:**

```json
{
  "peerDependencies": {
    "react": "^18.0.0",              // 18.x.x
    "react": ">=16.8.0 <19.0.0"      // 16.8.0 到 19.0.0
  }
}
```

### 7.5 文档完善

#### README.md 必需内容

::: info 文档结构
- **包名和简短描述**
- **Features** - 功能列表
- **Installation** - 安装命令
- **Usage** - 基本用法示例
- **API** - 详细 API 文档
- **TypeScript** - 类型支持说明
- **License** - 许可证
:::

#### 添加 CHANGELOG.md

```markdown
# Changelog

## [0.0.2] - 2025-12-09
### Added
- 新增 deepObj 工具函数

### Fixed
- 修复 sub 函数的类型错误

## [0.0.1] - 2025-12-08
### Added
- 初始发布
- Add 组件
- sub 工具函数
```

### 7.6 CI/CD 自动化

#### GitHub Actions 示例

```yaml
# .github/workflows/publish.yml
name: Publish to npm

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://registry.npmjs.org'
      
      - run: yarn install
      - run: yarn build
      - run: yarn test  # 如果有测试
      
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### 7.7 常见问题

#### 问题 1: 打包后体积过大

```bash
# 检查打包内容
npm pack --dry-run
```

::: tip 解决方案
1. 检查 `external` 配置是否正确
2. 使用 `rollup-plugin-visualizer` 分析
3. 确保 `node_modules` 不被打包
4. 检查 `files` 字段只包含必要文件
:::

#### 问题 2: TypeScript 类型不生效

```json
// 确保 package.json 配置正确
{
  "types": "./dist/index.d.ts",    // ✅
  "typings": "./dist/index.d.ts",  // ✅ 也可以
  
  // exports 中也要指定
  "exports": {
    ".": {
      "types": "./dist/index.d.ts"
    }
  }
}
```

#### 问题 3: 用户导入报错

检查是否同时支持 CJS 和 ESM:

```json
// package.json
{
  "main": "./dist/index.js",       // CJS
  "module": "./dist/index.esm.js", // ESM
  "exports": {
    ".": {
      "import": "./dist/index.esm.js",  // ESM
      "require": "./dist/index.js"      // CJS
    }
  }
}
```

#### 问题 4: React Hooks 报错

::: danger 错误信息
```
Invalid hook call. Hooks can only be called inside of the body of a function component.
```

**原因:** 用户项目中有多个 React 实例
:::

::: tip 解决方案
1. 确保 React 在 `peerDependencies` 中
2. 确保 React 在 `external` 中
3. 用户项目中检查是否有多个 React 版本:
   ```bash
   npm ls react
   ```
:::

### 7.8 测试建议

```bash
# 推荐添加测试
yarn add -D @testing-library/react @testing-library/jest-dom vitest
```

```json
// package.json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui"
  }
}
```

### 7.9 发布检查清单

::: info 发布前检查
- [ ] 代码已提交到 Git
- [ ] 版本号已更新
- [ ] CHANGELOG.md 已更新
- [ ] README.md 完善
- [ ] `yarn build` 成功
- [ ] `yarn test` 通过 (如果有)
- [ ] `npm pack --dry-run` 检查包内容
- [ ] `files` 字段正确
- [ ] `peerDependencies` 正确
- [ ] `external` 配置正确
- [ ] 类型声明文件已生成
:::

::: tip 发布后检查
- [ ] `npm view <package>` 查看信息
- [ ] 在新项目中安装测试
- [ ] 检查 npm 官网页面
- [ ] 更新 Git tag
:::

## 总结

### 核心要点回顾

1. **库打包与业务打包的区别**
   - 库不打包依赖,使用 `external` 和 `peerDependencies`
   - 输出多种格式 (CJS + ESM)
   - 生成类型声明文件

2. **package.json 配置**
   - `main`: CommonJS 入口
   - `module`: ES Module 入口
   - `types`: 类型声明入口
   - `files`: 发布白名单
   - `exports`: 现代导出规范

3. **TypeScript 类型生成**
   - 方案 1: `tsc` (官方,生成多文件)
   - 方案 2: `rollup-plugin-dts` (推荐,生成单文件)

4. **本地调试**
   - 使用 `yalc` 替代 `npm link`
   - `yalc publish` → `yalc add` → `yalc push`

5. **发布流程**
   - 注册 npm 账号
   - `npm login`
   - 更新版本号 `npm version patch`
   - `npm publish`

### 推荐配置模板

```json
{
  "name": "your-package-name",
  "version": "0.0.1",
  "type": "module",
  "description": "Your package description",
  "keywords": ["react", "components"],
  "author": "Your Name",
  "license": "MIT",
  
  "main": "./dist/index.js",
  "module": "./dist/index.esm.js",
  "types": "./dist/index.d.ts",
  
  "files": [
    "dist",
    "README.md"
  ],
  
  "exports": {
    ".": {
      "import": "./dist/index.esm.js",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  
  "scripts": {
    "build": "rollup -c rollup.config.ts --configPlugin typescript",
    "dev": "rollup -c -w",
    "prepublishOnly": "npm run build"
  },
  
  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  },
  
  "devDependencies": {
    "@rollup/plugin-babel": "^6.1.0",
    "@rollup/plugin-commonjs": "^29.0.0",
    "@rollup/plugin-node-resolve": "^16.0.3",
    "@rollup/plugin-typescript": "^12.3.0",
    "rollup": "^4.53.3",
    "rollup-plugin-dts": "^6.3.0",
    "typescript": "^5.9.3"
  }
}
```
