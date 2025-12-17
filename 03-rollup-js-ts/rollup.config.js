import { defineConfig } from 'rollup';
import babel from '@rollup/plugin-babel';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
// 公共插件配置
const commonPlugins = [
  // resolve(), // 必须：让 Rollup 能找到 node_modules 里的包
  // commonjs(), // 必须：转换 CommonJS 模块
  babel({
    babelHelpers: 'runtime',
    exclude: 'node_modules/**',
    extensions: ['.js', '.ts'],
  }),
];

export default defineConfig({
  input: './src/index.js',
  output: {
    dir: './dist/',
    format: 'es',
    entryFileNames: 'index.js',
  },

  plugins: commonPlugins,
});
