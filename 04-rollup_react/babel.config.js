export default {
  presets: [
    // 1. @babel/preset-env: 根据目标环境自动引入需要的 polyfill 和语法转换
    [
      '@babel/preset-env',
      {
        // 不自动引入 polyfill，由我们手动在入口引入
        useBuiltIns: false,
        // 目标浏览器（这里使用默认值，也可以自定义）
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
