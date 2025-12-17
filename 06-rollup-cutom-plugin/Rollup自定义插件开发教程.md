---
date: 2025-12-17 11:03:09
title: 06-Rollup自定义插件
categories:
  - Rollup
coverImg: https://s1.imagehub.cc/images/2025/12/09/08324fb4a08928e280e98d97fc6138f9.png
permalink: /rollup/daptc
tags:
  - Rollup自定义插件
---
# Rollup 自定义插件开发完全指南

::: tip 📚 学习建议
本教程基于实战案例，建议配合 `plugins` 文件夹中的代码一起学习，动手运行感受每个钩子的执行时机。
:::

## 目录

[[toc]]

---

## 一、Rollup 插件基础概念

### 1.1 什么是 Rollup 插件？

Rollup 插件是一个**对象**或返回对象的**函数**，该对象包含以下核心属性：

| 属性 | 类型 | 说明 |
|------|------|------|
| `name` | `string` | 插件名称（必填），用于调试和错误定位 |
| `version` | `string` | 插件版本号（可选） |
| 钩子函数 | `function` | 在构建生命周期的特定时机执行 |

### 1.2 插件的基本结构

```javascript
// 最简单的插件模板
export default function myPlugin(options = {}) {
  return {
    name: 'my-plugin',      // 插件名称
    version: '0.0.1',       // 版本号
    
    // 各种钩子函数...
    buildStart() {
      console.log('构建开始！');
    }
  };
}
```

---

## 二、Rollup 钩子生命周期

Rollup 的构建过程分为两个主要阶段：**构建阶段 (Build Hooks)** 和 **输出阶段 (Output Generation Hooks)**。

### 2.1 生命周期图示

```
┌─────────────────────────────────────────────────────────────────┐
│                      构建阶段 (Build Phase)                      │
├─────────────────────────────────────────────────────────────────┤
│  options → buildStart → resolveId → load → transform            │
│     ↓          ↓            ↓         ↓         ↓               │
│  修改配置   初始化资源    解析模块ID   加载代码   转换代码          │
│                                                                  │
│  → moduleParsed → buildEnd                                       │
│         ↓            ↓                                           │
│    模块解析完成    构建结束                                        │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                   输出阶段 (Output Generation Phase)             │
├─────────────────────────────────────────────────────────────────┤
│  outputOptions → renderStart → banner/footer/intro/outro        │
│       ↓              ↓                    ↓                      │
│    修改输出配置    渲染开始          添加代码片段                  │
│                                                                  │
│  → renderChunk → augmentChunkHash → generateBundle               │
│        ↓               ↓                  ↓                      │
│    处理chunk代码    增强chunk哈希     生成bundle对象              │
│                                                                  │
│  → writeBundle → closeBundle                                     │
│        ↓             ↓                                           │
│    写入文件       完成所有输出                                    │
└─────────────────────────────────────────────────────────────────┘
```
::: details 构建阶段钩子流程图
![构建阶段钩子流程图](https://s1.imagehub.cc/images/2025/12/17/f76bb7f5a65f23009b9a76a24423c8be.png)
:::

::: details 输出阶段钩子流程图
![输出阶段钩子流程图](https://s1.imagehub.cc/images/2025/12/17/43843f7b9d1d142a44a39cdc44c7ca0d.png)
:::

---

## 三、钩子类型分类详解

::: warning ⚠️ 重要概念
理解钩子类型是编写高效插件的关键！不同类型决定了钩子的执行方式和返回值处理。
:::

### 3.1 钩子类型总览

| 类型 | 英文名 | 图示颜色 | 说明 |
|------|--------|----------|------|
| **并行** | `parallel` | 🟥 红色实心 | 多个插件同时执行，互不等待 |
| **顺序** | `sequential` | 🟨 黄色实心 | 按插件顺序依次执行 |
| **优先** | `first` | 🟨 黄色空心 | 返回非 null 值后停止执行 |
| **异步** | `async` | ⬜ 白色边框 | 可以返回 Promise |
| **同步** | `sync` | 🟥 红色边框 | 必须同步返回结果 |

### 3.2 详细解释

#### 🔴 parallel（并行）

```javascript
// 多个插件的 buildStart 会同时执行
buildStart() {
  // 插件A、B、C 的 buildStart 同时运行
  // 适合做初始化工作，互不干扰
}
```

**特点：**
- 所有插件的该钩子**同时执行**
- 适用于**无依赖**的初始化操作
- 典型钩子：`buildStart`、`buildEnd`、`renderStart`

#### 🟡 sequential（顺序）

```javascript
// 按插件数组顺序，一个接一个执行
transform(code, id) {
  // 插件A 执行完 → 插件B 执行 → 插件C 执行
  // 后面的插件能拿到前面插件处理后的代码
  return modifiedCode;
}
```

**特点：**
- 按照 `plugins` 数组**顺序执行**
- 后续插件可以**累积处理**前面的结果
- 典型钩子：`transform`、`renderChunk`

#### 🟡 first（优先/首个）

::: warning ⚠️ 理解 first 类型的关键
`first` 类型的"停止调用后续插件"是**针对当前模块**的，不是整个构建过程！
:::

**执行流程图：**

```
假设有 3 个插件：pluginA, pluginB, pluginC
处理模块：import 'lodash'

┌─────────────────────────────────────────────────────────────────┐
│  pluginA.resolveId('lodash')                                    │
│    └─→ 返回 null （我不处理这个模块）                             │
│         ↓                                                        │
│  pluginB.resolveId('lodash')                                    │
│    └─→ 返回 '/node_modules/lodash/index.js' （我来处理！）        │
│         ↓                                                        │
│  ✅ 得到结果，停止调用 pluginC.resolveId                          │
│                                                                  │
│  但是！当遇到下一个模块时，又会从 pluginA 开始：                    │
│                                                                  │
│  pluginA.resolveId('axios')  ← 重新开始                          │
│    └─→ ...                                                       │
└─────────────────────────────────────────────────────────────────┘
```

**简单理解：**

| 场景 | 发生了什么 |
|------|-----------|
| 插件返回 `null` | "我不处理这个模块，交给下一个插件" |
| 插件返回非 `null` | "这个模块我来处理，后面的插件不用管了" |

**代码示例：**

```javascript
// pluginA: 处理虚拟模块
resolveId(source) {
  if (source === 'virtual-module') {
    return '\0virtual-module';  // 返回非 null，后续插件不处理此模块
  }
  return null;  // 其他模块交给后续插件
}

// pluginB: 处理路径别名
resolveId(source) {
  if (source.startsWith('@/')) {
    return source.replace('@/', './src/');
  }
  return null;
}

// 当 import 'virtual-module' 时：
// 1. pluginA 返回 '\0virtual-module' ✅
// 2. pluginB 不会被调用（针对这个模块）

// 当 import '@/utils' 时：
// 1. pluginA 返回 null
// 2. pluginB 返回 './src/utils' ✅
```

**特点：**
- 一旦某个插件返回**非 null 值**，**当前模块**不再调用后续插件
- 下一个模块仍然会从第一个插件开始调用
- 用于"抢占式"处理特定模块
- 典型钩子：`resolveId`、`load`

#### ⬜ async（异步）

```javascript
// 可以返回 Promise，支持异步操作
async transform(code, id) {
  const result = await doAsyncWork(code);
  return result;
}
```

**特点：**
- 可以使用 `async/await`
- 可以返回 `Promise`
- 大多数钩子都支持异步

#### 🔴 sync（同步）

```javascript
// 必须同步返回，不能用 async
banner() {
  return '/* 同步返回 */';
}
```

**特点：**
- **不能**使用 `async/await`
- 必须**立即返回**结果
- 典型钩子：`banner`、`footer`、`intro`、`outro`

---

### 3.3 钩子高级写法（Object Hook）

除了直接定义函数，Rollup 还支持使用**对象形式**来定义钩子，这提供了更多控制选项。

#### 基本语法

```javascript
export default function myPlugin() {
  return {
    name: 'my-plugin',
    
    // ❶ 简单写法（函数形式）
    transform(code, id) {
      return transformedCode;
    },
    
    // ❷ 高级写法（对象形式）
    resolveId: {
      order: 'pre',           // 执行顺序
      handler(source, importer) {  // 实际的钩子函数
        return resolvedId;
      }
    }
  };
}
```

#### order 属性

`order` 用于控制钩子在**同类型钩子中的执行顺序**，可选值：

| 值 | 说明 | 执行时机 |
|---|------|----------|
| `'pre'` | 前置执行 | 在普通插件**之前**执行 |
| `null` / 不填 | 正常执行 | 按 plugins 数组顺序执行（默认） |
| `'post'` | 后置执行 | 在普通插件**之后**执行 |

**执行顺序示意图：**

```
plugins: [pluginA, pluginB, pluginC, pluginD]

假设各插件的 transform 钩子 order 配置如下：
- pluginA: order: 'post'
- pluginB: order: 'pre'  
- pluginC: (无配置)
- pluginD: order: 'pre'

实际执行顺序：
1️⃣ pluginB.transform  (pre)
2️⃣ pluginD.transform  (pre)
3️⃣ pluginC.transform  (normal)
4️⃣ pluginA.transform  (post)
```

**使用场景：**

```javascript
// 场景1：确保路径别名最先处理
export default function aliasPlugin() {
  return {
    name: 'alias-plugin',
    resolveId: {
      order: 'pre',  // 最先执行，确保别名优先解析
      handler(source) {
        if (source.startsWith('@/')) {
          return source.replace('@/', './src/');
        }
        return null;
      }
    }
  };
}

// 场景2：代码压缩最后执行
export default function minifyPlugin() {
  return {
    name: 'minify-plugin',
    renderChunk: {
      order: 'post',  // 最后执行，确保拿到最终代码
      handler(code) {
        return minify(code);
      }
    }
  };
}
```

#### handler 属性

`handler` 就是实际执行的钩子函数，参数和返回值与普通写法完全相同。

```javascript
transform: {
  order: 'pre',
  handler(code, id) {
    // code: 模块源代码
    // id: 模块路径
    // this: 插件上下文
    return { code: newCode, map: null };
  }
}
```

#### sequential 属性（仅 parallel 钩子）

对于 `parallel` 类型的钩子，可以通过 `sequential: true` 强制按顺序执行：

```javascript
buildStart: {
  sequential: true,  // 等待前一个插件的 buildStart 完成后再执行
  async handler() {
    // 异步初始化操作
    await initSomething();
  }
}
```

::: tip 💡 何时使用 sequential
当你的并行钩子需要等待其他插件的初始化完成时使用，比如依赖另一个插件创建的目录。
:::

#### 完整示例

```javascript
export default function advancedPlugin() {
  return {
    name: 'advanced-plugin',
    
    // 最先处理模块解析
    resolveId: {
      order: 'pre',
      handler(source, importer, options) {
        console.log('最先处理 resolveId:', source);
        return null;
      }
    },
    
    // 正常顺序处理代码转换
    transform: {
      handler(code, id) {
        console.log('正常顺序处理 transform');
        return null;
      }
    },
    
    // 最后处理 chunk
    renderChunk: {
      order: 'post',
      handler(code, chunk, options) {
        console.log('最后处理 renderChunk');
        return null;
      }
    },
    
    // 按顺序执行的并行钩子
    buildStart: {
      sequential: true,
      async handler() {
        console.log('等待前面的插件初始化完成');
        await doAsyncWork();
      }
    }
  };
}
```

#### 对象形式 vs 函数形式

| 写法 | 使用场景 |
|-----|----------|
| 函数形式 | 大多数情况，简单明了 |
| 对象形式 | 需要控制执行顺序（order）或强制顺序执行（sequential） |

```javascript
// ✅ 简单场景：直接用函数
transform(code, id) {
  return code.replace(/foo/g, 'bar');
}

// ✅ 需要控制顺序：用对象形式
transform: {
  order: 'pre',
  handler(code, id) {
    return code.replace(/foo/g, 'bar');
  }
}
```

---

## 四、构建阶段钩子详解

### 4.1 options

::: info 钩子信息
| 类型 | 执行时机 | 返回值 |
|------|----------|--------|
| `async` `sequential` | 构建最开始 | 修改后的配置或 null |
:::

**作用：** 读取或修改 Rollup 配置

**实际应用场景：**
- ✅ 记录构建开始时间
- ✅ 动态修改入口文件
- ✅ 根据环境变量调整配置

---

### 4.2 buildStart

::: info 钩子信息
| 类型 | 执行时机 | 参数 |
|------|----------|------|
| `async` `parallel` | options 钩子之后 | `inputOptions` |
:::

**作用：** 构建开始时初始化资源

**实际应用场景：**
- ✅ 初始化插件状态
- ✅ 创建临时目录
- ✅ 建立外部连接（数据库、API等）

---

### 4.3 resolveId

::: info 钩子信息
| 类型 | 执行时机 | 参数 | 返回值 |
|------|----------|------|--------|
| `async` `first` | 解析每个 import | `source`, `importer` | 解析后的模块ID 或 null |
:::

**作用：** 自定义模块解析逻辑

::: tip 💡 虚拟模块
使用 `\0` 前缀是 Rollup 的约定，表示这是一个"虚拟"模块（不对应实际文件）。
这可以避免与真实文件路径冲突，其他插件看到 `\0` 就知道不用去磁盘查找这个文件。
:::

**实际应用场景：**
- ✅ 创建虚拟模块（如 Vite 的 `import.meta.env`）
- ✅ 路径别名（如 `@/` → `src/`）
- ✅ 拦截特定模块的导入

---

### 4.4 load

::: info 钩子信息
| 类型 | 执行时机 | 参数 | 返回值 |
|------|----------|------|--------|
| `async` `first` | resolveId 之后 | 模块 `id` | 模块源代码 或 null |
:::

**作用：** 自定义模块加载逻辑

**实际应用场景：**
- ✅ 加载虚拟模块的内容
- ✅ 从数据库或网络加载代码
- ✅ 动态生成模块内容

---

### 4.5 transform ⭐

::: info 钩子信息
| 类型 | 执行时机 | 参数 | 返回值 |
|------|----------|------|--------|
| `async` `sequential` | load 之后 | `code`, `id` | `{ code, map }` 或 null |
:::

**作用：** 转换模块源代码（**最常用的钩子**）

::: tip 💡 `@rollup/pluginutils` 工具库
- `createFilter(include, exclude)` - 创建文件过滤器
- `dataToEsm(data)` - 将数据转换为 ES 模块导出
:::

**实际应用场景：**
- ✅ 编译 TypeScript/JSX
- ✅ 处理 JSON/YAML 文件
- ✅ 代码转换和优化

---

### 4.6 moduleParsed

::: info 钩子信息
| 类型 | 执行时机 | 参数 |
|------|----------|------|
| `async` `parallel` | 模块完全解析后 | `moduleInfo` |
:::

**作用：** 获取模块的完整信息

**moduleInfo 包含的信息：**
- `id` - 模块的完整路径
- `code` - 模块源代码
- `ast` - 抽象语法树
- `importedIds` - 该模块导入的所有模块ID
- `exportedBindings` - 导出的绑定信息

---

### 4.7 buildEnd

::: info 钩子信息
| 类型 | 执行时机 | 参数 |
|------|----------|------|
| `async` `parallel` | 构建阶段结束 | `error?` |
:::

**作用：** 构建阶段完成后执行清理或收尾工作

::: warning ⚠️ 注意
在 `buildEnd` 中仍可以使用 `this.emitFile()` 发射资源文件。
:::

---

## 五、输出阶段钩子详解

### 5.1 outputOptions

::: info 钩子信息
| 类型 | 执行时机 | 参数 | 返回值 |
|------|----------|------|--------|
| `sync` `sequential` | 输出阶段最开始 | `outputOptions` | 修改后的配置 |
:::

**作用：** 修改输出配置

---

### 5.2 renderStart

::: info 钩子信息
| 类型 | 执行时机 | 参数 |
|------|----------|------|
| `async` `parallel` | 开始渲染 bundle | `outputOptions`, `inputOptions` |
:::

**作用：** 开始渲染时的初始化

---

### 5.3 banner / footer / intro / outro

::: info 钩子信息
| 类型 | 执行时机 | 返回值 |
|------|----------|--------|
| `async` `parallel` | 渲染 chunk 时 | 要插入的代码字符串 |
:::

**作用：** 在输出代码中插入自定义内容

**生成的代码结构：**

```javascript
/**你好**/                    // ← banner
(function() {
  // 这是 intro              // ← intro
  
  // ... 你的业务代码 ...
  
  // 这是 outro              // ← outro
})();
/**结束**/                    // ← footer
```

---

### 5.4 renderChunk

::: info 钩子信息
| 类型 | 执行时机 | 参数 | 返回值 |
|------|----------|------|--------|
| `async` `sequential` | 每个 chunk 渲染时 | `code`, `chunk`, `options` | `{ code, map }` |
:::

**作用：** 转换已渲染的 chunk 代码

**常见用途：**
- ✅ 代码压缩（terser 插件）
- ✅ 添加 license 注释
- ✅ 代码混淆

---

### 5.5 augmentChunkHash

::: info 钩子信息
| 类型 | 执行时机 | 参数 | 返回值 |
|------|----------|------|--------|
| `sync` `sequential` | 计算 chunk hash 时 | `chunkInfo` | 额外的 hash 数据 |
:::

**作用：** 向 chunk hash 添加额外信息

---

### 5.6 generateBundle ⭐

::: info 钩子信息
| 类型 | 执行时机 | 参数 |
|------|----------|------|
| `async` `sequential` | bundle 生成完成后，写入前 | `options`, `bundle` |
:::

**作用：** 在文件写入磁盘前，访问和修改 bundle

::: tip 💡 bundle 对象结构
```javascript
bundle = {
  'index.js': {
    type: 'chunk',           // 类型：chunk
    code: '...',             // 代码内容
    fileName: 'index.js',    // 文件名
    name: 'index',           // chunk 名称
    imports: [],             // 导入的其他 chunks
  },
  'style.css': {
    type: 'asset',           // 类型：资源
    source: '...',           // 资源内容
    fileName: 'style.css',   // 文件名
  }
}
```
:::

---

### 5.7 writeBundle

::: info 钩子信息
| 类型 | 执行时机 | 参数 |
|------|----------|------|
| `async` `parallel` | 文件写入磁盘后 | `options`, `bundle` |
:::

**作用：** 文件写入完成后执行

::: warning ⚠️ 注意
`writeBundle` 在文件写入**之后**执行，如果需要阻止文件写入或修改内容，请使用 `generateBundle`。
:::

---

### 5.8 closeBundle

::: info 钩子信息
| 类型 | 执行时机 | 参数 |
|------|----------|------|
| `async` `parallel` | bundle 完全关闭后 | 无 |
:::

**作用：** 整个构建过程的最后一步

---

## 六、插件上下文 API

在钩子函数中，可以通过 `this` 访问插件上下文提供的实用方法：

### 6.1 常用 API 一览

| API | 说明 | 示例 |
|-----|------|------|
| `this.emitFile()` | 发射文件到输出目录 | 生成额外资源 |
| `this.error()` | 抛出错误并终止构建 | 报告致命错误 |
| `this.warn()` | 输出警告信息 | 提示潜在问题 |
| `this.parse()` | 解析代码为 AST | 分析代码结构 |
| `this.resolve()` | 手动解析模块 | 自定义导入解析 |
| `this.getModuleInfo()` | 获取模块信息 | 查询模块依赖 |

### 6.2 this.emitFile() 详解

```javascript
// 发射资源文件
this.emitFile({
  type: 'asset',
  fileName: 'report.txt',    // 指定文件名
  source: '文件内容'          // 文件内容
});

// 发射 chunk
this.emitFile({
  type: 'chunk',
  id: './src/worker.js',     // 入口模块ID
  name: 'worker'             // chunk 名称
});
```

### 6.3 this.error() 和 this.warn()

```javascript
// 抛出错误（会终止构建）
this.error({
  message: '解析失败',
  id: moduleId,           // 关联的模块
  cause: originalError    // 原始错误
});

// 输出警告（构建继续）
this.warn('这个功能已废弃');
```

---

## 七、实战案例（从易到难）

::: tip 📁 案例文件位置
所有案例代码都在 `plugins/` 文件夹中，可以直接运行测试。
:::

---

### 案例1：钩子调试插件（入门级）⭐

**难度：** ⭐ 入门  
**文件：** `plugins/rollup-plugin-test.js`  
**使用钩子：** `options`、`buildStart`、`resolveId`、`load`、`transform`、`moduleParsed`、`buildEnd`  
**学习目标：** 理解构建阶段所有钩子的执行顺序

```javascript
// 📁 plugins/rollup-plugin-test.js
const testPlugin = function () {
  return {
    name: 'testPlugin',
    version: '0.0.1',
    
    // 1️⃣ 最先执行：读取/修改配置
    options(options) {
      console.log('1️⃣ options - 配置阶段');
    },
    
    // 2️⃣ 构建开始
    buildStart(options) {
      console.log('2️⃣ buildStart - 构建开始');
    },
    
    // 3️⃣ 解析每个 import 语句
    resolveId(id, importId) {
      console.log('3️⃣ resolveId - 解析模块:', id);
    },
    
    // 4️⃣ 加载模块内容
    load(id) {
      console.log('4️⃣ load - 加载模块:', id);
    },
    
    // 5️⃣ 转换模块代码
    transform(code, id) {
      console.log('5️⃣ transform - 转换模块:', id);
    },
    
    // 6️⃣ 模块解析完成
    moduleParsed(moduleInfo) {
      console.log('6️⃣ moduleParsed - 模块解析完成:', moduleInfo.id);
    },
    
    // 7️⃣ 构建结束
    buildEnd(error) {
      console.log('7️⃣ buildEnd - 构建结束', error ? `错误: ${error}` : '');
    },
  };
};
export default testPlugin;
```

**运行后输出：**
```
1️⃣ options - 配置阶段
2️⃣ buildStart - 构建开始
3️⃣ resolveId - 解析模块: ./src/index.js
4️⃣ load - 加载模块: C:/project/src/index.js
5️⃣ transform - 转换模块: C:/project/src/index.js
6️⃣ moduleParsed - 模块解析完成: C:/project/src/index.js
... (每个导入的模块都会重复 3-6)
7️⃣ buildEnd - 构建结束
```

---

### 案例2：虚拟模块插件（入门级）⭐

**难度：** ⭐ 入门  
**文件：** `plugins/rollup-plugin-virtual.js`  
**使用钩子：** `resolveId`、`load`  
**学习目标：** 理解如何创建不存在于文件系统的"虚拟"模块

```javascript
// 📁 plugins/rollup-plugin-virtual.js
import path from 'node:path';

// 定义虚拟模块的内容
const foo = () => {
  return 222;
};

const virtualModuleId = 'virtual-module';
const resolvedVirtualModuleId = '\0' + virtualModuleId;  // \0 前缀标识虚拟模块

const virtualPlugin = function () {
  return {
    name: 'virtualPlugin',
    version: '0.0.1',
    
    // 拦截模块解析
    resolveId(id) {
      if (id === virtualModuleId) {
        // 返回带 \0 前缀的虚拟模块ID
        return resolvedVirtualModuleId;
      }
      return null;  // 交给其他插件处理
    },
    
    // 提供虚拟模块的内容
    load(id) {
      if (id === resolvedVirtualModuleId) {
        // 返回虚拟模块的代码
        return `export default ${foo}`;
      }
      return null;  // 交给其他插件处理
    },
  };
};
export default virtualPlugin;
```

**使用方式：**
```javascript
// 在你的代码中
import virtualValue from 'virtual-module';
console.log(virtualValue());  // 输出: 222
```

::: tip 💡 关键点
- `\0` 前缀告诉其他插件这不是真实文件
- `resolveId` 负责"认领"这个模块
- `load` 负责返回模块的实际代码
:::

---

### 案例3：JSON 转换插件（基础级）⭐⭐

**难度：** ⭐⭐ 基础  
**文件：** `plugins/rollup-plugin-json.js`  
**使用钩子：** `transform`  
**学习目标：** 将 JSON 文件转换为 ES 模块，支持命名导出

```javascript
// 📁 plugins/rollup-plugin-json.js
import path from 'node:path';
import { createFilter } from '@rollup/pluginutils';

export default function (options) {
  const filter = createFilter(options.includes, options.excludes);
  
  return {
    name: 'rollup-plugin-json',
    version: '0.0.1',

    transform(code, id) {
      // Step 1: 只处理 .json 文件
      if (path.extname(id) !== '.json') return null;
      
      // Step 2: 过滤不需要处理的文件
      if (!filter(id)) {
        return null;
      }
      
      try {
        const parsed = JSON.parse(code);
        
        // Step 3: 生成默认导出
        let result = `export default ${JSON.stringify(parsed)}`;
        
        // Step 4: 生成命名导出
        const namedExport = [];
        Object.keys(parsed).forEach((key) => {
          // 只有合法的标识符才能作为命名导出
          const reg = /[a-zA-Z_$][a-zA-Z0-9_$]*/;
          if (reg.test(key)) {
            namedExport.push(`export const ${key} = ${JSON.stringify(parsed[key])}`);
          }
        });
        result += '\n' + namedExport.join('\n');

        return {
          code: result,
          map: { mappings: '' },
        };
      } catch (error) {
        const message = '解析Json出错';
        this.error({ message, id, cause: error });
        return null;
      }
    },
  };
}
```

**转换效果：**
```json
// 输入: data.json
{
  "name": "张三",
  "age": 25,
  "123invalid": "这个key不会被导出"
}
```

```javascript
// 输出: 转换后的代码
export default {"name":"张三","age":25,"123invalid":"这个key不会被导出"}
export const name = "张三"
export const age = 25
// 注意: 123invalid 不是合法标识符，不会生成命名导出
```

**使用方式：**
```javascript
// 两种导入方式都支持
import data from './data.json';           // 默认导出
import { name, age } from './data.json';  // 命名导出
```

---

### 案例4：移除 console 插件（基础级）⭐⭐

**难度：** ⭐⭐ 基础  
**文件：** `plugins/rollup-plugin-remove-log.js`  
**使用钩子：** `transform`、`buildEnd`  
**学习目标：** 代码转换 + 文件输出

```javascript
// 📁 plugins/rollup-plugin-remove-log.js
import path from 'node:path';
import { createFilter } from '@rollup/pluginutils';

export default function (options = {}) {
  const fileFilter = createFilter(options.includes, options.excludes);
  const fileCode = [];  // 记录所有被移除的 console
  
  return {
    name: 'remove-log',
    version: '0.0.1',
    
    transform(code, id) {
      // Step 1: 过滤文件
      if (!fileFilter(id)) return null;
      if (path.extname(id) !== '.js') return null;
      
      // Step 2: 确定要移除的方法
      let methodsToRemove = [];
      if (typeof options.remove === 'boolean' && options.remove) {
        // remove: true 移除所有 console 方法
        methodsToRemove = ['log', 'warn', 'error', 'debug', 'info', 'table'];
      } else if (Array.isArray(options.remove) && options.remove.length) {
        // remove: ['log', 'error'] 只移除指定方法
        methodsToRemove = options.remove;
      } else {
        return null;
      }
      
      // Step 3: 构建正则表达式
      const pattern = methodsToRemove.join('|');
      const reg = new RegExp(`console\\.(${pattern})\\s*\\(\\r*.*?\\r*\\);?`, 'g');

      // Step 4: 执行替换
      const newCode = code.replaceAll(reg, (txt, type) => {
        fileCode.push(`类型:${type} 内容:${txt}`);
        return '';  // 替换为空
      });

      // Step 5: 代码没变就不返回
      if (code === newCode) return null;
      
      return {
        code: newCode,
        map: { mappings: '' },
      };
    },
    
    // 构建结束时输出统计
    buildEnd(error) {
      this.emitFile({
        type: 'asset',
        fileName: 'remove-log.txt',
        source: fileCode.join('\n'),
      });
    },
  };
}
```

**配置示例：**
```javascript
// rollup.config.js
RemoveLog({
  includes: ['./src/**/*.js'],
  excludes: ['**/node_modules/**'],
  remove: ['log', 'warn'],  // 只移除 log 和 warn
})
```

---

### 案例5：图片处理插件（中级）⭐⭐⭐

**难度：** ⭐⭐⭐ 中级  
**文件：** `plugins/rollup-plugin-img.js`  
**使用钩子：** `transform`  
**学习目标：** 异步操作 + 文件系统操作 + 条件处理

```javascript
// 📁 plugins/rollup-plugin-img.js
import path, { format } from 'node:path';
import { createFilter, dataToEsm } from '@rollup/pluginutils';
import svgToTinyDataUri from 'mini-svg-data-uri';
import fs from 'node:fs';

export default function (opts = { size: 1024, file: './dist' }) {
  // 支持的图片类型
  const imgTypes = {
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
  };

  // 生成 base64 数据URI
  const base64Source = (source, type, format, isSVG) => {
    return isSVG ? svgToTinyDataUri(source) : `data:${type};${format},${source}`;
  };
  
  return {
    name: 'img-plugin',
    version: '0.0.1',
    
    async transform(code, id) {
      const extname = path.extname(id);
      
      // Step 1: 只处理图片文件
      if (!imgTypes.hasOwnProperty(extname)) return null;
      
      // Step 2: 根据文件大小决定处理方式
      if (fs.statSync(id).size >= opts.size) {
        // 🔹 大图片：复制到输出目录
        const outputFile = path.resolve(process.cwd(id), opts.file);
        const fileName = path.basename(outputFile);

        // 确保目录存在
        try {
          fs.accessSync(outputFile);
        } catch (error) {
          fs.mkdirSync(outputFile, { recursive: true });
        }

        // 复制文件
        fs.copyFileSync(id, path.join(outputFile, `${fileName}${extname}`));
        
        // 返回文件路径
        const str = `${opts.file}/${fileName}${extname}`;
        const reg = /.?\/.+?\//;
        const codeStr = str.replace(reg, '');

        return {
          code: dataToEsm(codeStr),
          map: { mappings: '' },
        };
        
      } else {
        // 🔹 小图片：转为 base64 内联
        const isSVG = extname === '.svg';
        const format = isSVG ? 'utf-8' : 'base64';
        const type = imgTypes[extname];
        
        // 异步读取文件
        const source = await fs.promises.readFile(id, format);
        const value = base64Source(source, type, format, isSVG);
        
        return {
          code: dataToEsm(value),
          map: { mappings: '' },
        };
      }
    },
  };
}
```

**配置示例：**
```javascript
imgPlugin({
  size: 1024,              // 小于 1KB 的图片转 base64
  file: './dist/assets/img' // 大图片复制到这个目录
})
```

**处理逻辑：**
| 情况 | 处理方式 |
|------|----------|
| 图片 < 1KB | 转为 base64 内联到代码中 |
| 图片 ≥ 1KB | 复制到输出目录，返回路径 |

---

### 案例6：输出阶段钩子演示（中级）⭐⭐⭐

**难度：** ⭐⭐⭐ 中级  
**文件：** `plugins/rollup-plugin-build.js`  
**使用钩子：** `outputOptions`、`renderStart`、`renderDynamicImport`、`renderChunk`、`banner`、`footer`、`augmentChunkHash`、`generateBundle`、`writeBundle`、`closeBundle`  
**学习目标：** 理解输出阶段所有钩子的执行顺序

```javascript
// 📁 plugins/rollup-plugin-build.js
export default function () {
  return {
    name: 'build-plugin',
    version: '0.0.1',
    
    // 1️⃣ 修改输出配置
    outputOptions(outputOptions) {
      console.log('1️⃣ outputOptions');
    },
    
    // 2️⃣ 开始渲染
    renderStart(outputOptions, inputOptions) {
      console.log('2️⃣ renderStart');
    },
    
    // 3️⃣ 处理动态导入
    renderDynamicImport(options) {
      console.log('3️⃣ renderDynamicImport');
    },
    
    // 4️⃣ 处理每个 chunk
    renderChunk(code) {
      console.log('4️⃣ renderChunk');
    },
    
    // 5️⃣ 添加头部注释
    banner(options) {
      return '/**你好**/';
    },
    
    // 6️⃣ 添加尾部注释
    footer(options) {
      return '/**结束**/';
    },
    
    // 7️⃣ 增强 chunk hash
    augmentChunkHash(chunkInfo) {
      console.log('7️⃣ augmentChunkHash');
    },
    
    // 8️⃣ bundle 生成完成（写入前）
    generateBundle(options, bundle) {
      console.log('8️⃣ generateBundle');
    },
    
    // 9️⃣ 文件已写入磁盘
    writeBundle(options, bundle) {
      console.log('9️⃣ writeBundle');
    },
    
    // 🔟 构建完全结束
    closeBundle(error) {
      console.log('🔟 closeBundle - 结束');
    },
  };
}
```

---

### 案例7：构建统计插件（中级）⭐⭐⭐

**难度：** ⭐⭐⭐ 中级  
**文件：** `plugins/rollup-plugin-outputeFile.js`  
**使用钩子：** `options`、`generateBundle`、`closeBundle`  
**学习目标：** 跨钩子状态管理 + bundle 对象操作

```javascript
// 📁 plugins/rollup-plugin-outputeFile.js
import path from 'node:path';

export default function () {
  let time;       // 记录构建开始时间
  let filePath = '';
  
  return {
    name: 'outputFilePlugin',
    version: '0.0.1',
    
    // 记录开始时间
    options() {
      time = Date.now();
    },
    
    // 统计文件大小
    generateBundle(options, bundle) {
      const files = [];
      
      for (const item of Object.entries(bundle)) {
        const [key, output] = item;
        
        // 兼容 Chunk 和 Asset
        // Chunk 用 .code, Asset 用 .source
        const content = output.type === 'chunk' ? output.code : output.source;
        
        // 计算字节大小
        // Asset 的 source 可能是字符串也可能是 Buffer (图片)
        const byteSize = typeof content === 'string' 
          ? Buffer.byteLength(content, 'utf8') 
          : content.length;
        const size = (byteSize / 1024).toFixed(2);
        
        files.push(`文件名称:${key}, 文件大小:${size}kb`);
      }

      // 输出统计文件
      this.emitFile({
        type: 'asset',
        fileName: 'size.txt',
        source: `${files.join('\n')}`,
      });
    },
    
    // 输出构建耗时
    closeBundle() {
      const duration = Date.now() - time;
      console.log(`构建耗时: ${duration}ms`);

      // 注意：closeBundle 中 emitFile 可能不会生效
      // 因为文件已经写入了
      this.emitFile({
        type: 'asset',
        fileName: 'index.txt',
        source: `${duration}ms`,
      });
    },
  };
}
```

**输出示例 (size.txt)：**
```
文件名称:index-abc123.js, 文件大小:2.35kb
文件名称:chunk-def456.js, 文件大小:1.28kb
文件名称:style.css, 文件大小:0.56kb
```

---

### 案例8：Gzip 压缩插件（高级）⭐⭐⭐⭐

**难度：** ⭐⭐⭐⭐ 高级  
**文件：** `plugins/rollup-plugin-gizp.js`  
**使用钩子：** `generateBundle`  
**学习目标：** Node.js 核心模块使用 + 二进制文件处理

```javascript
// 📁 plugins/rollup-plugin-gizp.js
import { createFilter } from '@rollup/pluginutils';
import zlib from 'node:zlib';

export default function (options = {}) {
  const filter = createFilter(options.includes, options.excludes);
  
  return {
    name: 'gzip-plugin',
    version: '0.0.1',
    
    generateBundle(_, bundle) {
      // 遍历所有输出文件
      for (const bundles of Object.entries(bundle)) {
        const [key, value] = bundles;
        
        // 过滤不需要压缩的文件
        if (!filter(value.facadeModuleId)) return;
        
        // 获取文件内容
        const content = value.code || value.source;
        
        try {
          // 同步压缩
          const compressedBuffer = zlib.gzipSync(content);
          
          // 生成 .gz 文件
          const newFileName = `${key}.gz`;
          
          this.emitFile({
            type: 'asset',
            fileName: newFileName,
            source: compressedBuffer,
          });
          
        } catch (error) {
          console.log('Gzip 压缩失败:', error);
        }
      }
    },
  };
}
```

**配置示例：**
```javascript
rollupPluginGzip({
  includes: ['./src/**/*.js', './src/**/*.css'],
  excludes: ['**/node_modules/**'],
})
```

**输出效果：**
```
dist/
├── index-abc123.js      (原文件)
├── index-abc123.js.gz   (压缩文件)
├── style.css            (原文件)
└── style.css.gz         (压缩文件)
```

---

## 八、钩子快速参考表

### 构建阶段

| 钩子 | 类型 | 用途 |
|------|------|------|
| `options` | async, sequential | 修改输入配置 |
| `buildStart` | async, parallel | 构建开始初始化 |
| `resolveId` | async, first | 自定义模块解析 |
| `load` | async, first | 自定义模块加载 |
| `transform` | async, sequential | 转换模块代码 |
| `moduleParsed` | async, parallel | 模块解析完成 |
| `buildEnd` | async, parallel | 构建结束收尾 |

### 输出阶段

| 钩子 | 类型 | 用途 |
|------|------|------|
| `outputOptions` | sync, sequential | 修改输出配置 |
| `renderStart` | async, parallel | 开始渲染 |
| `banner/footer/intro/outro` | async, parallel | 添加代码片段 |
| `renderChunk` | async, sequential | 转换 chunk 代码 |
| `augmentChunkHash` | sync, sequential | 增强 hash |
| `generateBundle` | async, sequential | 生成/修改 bundle |
| `writeBundle` | async, parallel | 文件写入后 |
| `closeBundle` | async, parallel | 构建完全结束 |

---

## 九、最佳实践

### 9.1 命名规范

```javascript
// ✅ 推荐：rollup-plugin- 前缀
export default function rollupPluginMyFeature() {}

// ✅ 推荐：清晰的 name 属性
return {
  name: 'rollup-plugin-my-feature',  // 方便调试定位
  version: '1.0.0'
};
```

### 9.2 返回值规范

```javascript
// ✅ 推荐：不处理时返回 null
transform(code, id) {
  if (!shouldHandle(id)) return null;  // 让其他插件处理
  return { code: newCode, map: { mappings: '' } };
}

// ❌ 避免：返回 undefined
transform(code, id) {
  if (!shouldHandle(id)) return;  // undefined 可能导致问题
}
```

### 9.3 使用 createFilter

```javascript
import { createFilter } from '@rollup/pluginutils';

export default function myPlugin(options = {}) {
  // 创建过滤器
  const filter = createFilter(
    options.include || ['**/*.js'],
    options.exclude || ['node_modules/**']
  );
  
  return {
    name: 'my-plugin',
    transform(code, id) {
      if (!filter(id)) return null;
      // 处理文件...
    }
  };
}
```

### 9.4 Source Map 处理

```javascript
transform(code, id) {
  return {
    code: transformedCode,
    map: {
      mappings: ''  // 最简单的处理方式
    }
    // 或使用 magic-string 生成正确的 source map
  };
}
```

---

## 十、配置示例

```javascript
// rollup.config.js
import { defineConfig } from 'rollup';
import testPlugin from './plugins/rollup-plugin-test.js';
import virtualPlugin from './plugins/rollup-plugin-virtual.js';
import myJson from './plugins/rollup-plugin-json.js';
import removeLog from './plugins/rollup-plugin-remove-log.js';
import imgPlugin from './plugins/rollup-plugin-img.js';
import buildPlugin from './plugins/rollup-plugin-build.js';
import outputFilePlugin from './plugins/rollup-plugin-outputeFile.js';
import gzipPlugin from './plugins/rollup-plugin-gizp.js';

export default defineConfig({
  input: './src/index.js',
  output: {
    dir: './dist',
    entryFileNames: '[name]-[hash].js',
    chunkFileNames: '[name]-[hash].js'
  },
  plugins: [
    // 构建阶段插件
    testPlugin(),
    virtualPlugin(),
    myJson({
      includes: ['./**/*.json'],
      excludes: ['**/node_modules/**']
    }),
    removeLog({
      includes: ['./src/**/*.js'],
      excludes: ['**/node_modules/**'],
      remove: ['log', 'warn']
    }),
    imgPlugin({
      size: 1024,
      file: './dist/assets/img'
    }),
    
    // 输出阶段插件
    buildPlugin(),
    outputFilePlugin(),
    gzipPlugin({
      includes: ['./src/**/*.js'],
      excludes: ['**/node_modules/**']
    })
  ]
});
```

---

## 十一、案例难度对照表

| 案例 | 难度 | 核心钩子 | 学习重点 |
|------|------|----------|----------|
| 钩子调试插件 | ⭐ | 所有构建钩子 | 执行顺序 |
| 虚拟模块插件 | ⭐ | resolveId, load | 模块拦截 |
| JSON 转换插件 | ⭐⭐ | transform | 代码转换 |
| 移除 console 插件 | ⭐⭐ | transform, buildEnd | 正则 + 输出 |
| 图片处理插件 | ⭐⭐⭐ | transform | 异步 + 条件 |
| 输出阶段演示 | ⭐⭐⭐ | 所有输出钩子 | 输出流程 |
| 构建统计插件 | ⭐⭐⭐ | options, generateBundle | 状态管理 |
| Gzip 压缩插件 | ⭐⭐⭐⭐ | generateBundle | 二进制处理 |
