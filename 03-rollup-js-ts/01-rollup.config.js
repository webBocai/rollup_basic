import { defineConfig } from 'rollup';
import babel from '@rollup/plugin-babel';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
// 公共插件配置
const commonPlugins = [
  resolve(), // 必须：让 Rollup 能找到 node_modules 里的包
  commonjs(), // 必须：转换 CommonJS 模块
  babel({
    babelHelpers: 'runtime',
    exclude: 'node_modules/**',
    extensions: ['.js', '.ts'],
  }),
];
const buildIIFE = {
  input: './src/index.js',
  output: {
    dir: './dist/browser',
    format: 'iife',
    // entryFileNames: '[name]-[hash].js',
  },
  plugins: commonPlugins,
};
const buildJS = {
  input: './src/index.js',
  output: [
    {
      dir: './dist/cjs',
      format: 'cjs',
      // entryFileNames: '[name]-[hash].js',
    },
    {
      dir: './dist/es',
      format: 'es',
      // entryFileNames: '[name]-[hash].js',
    },
  ],
  external: [/@babel\/runtime/],
  plugins: commonPlugins,
};
export default defineConfig([buildIIFE, buildJS]);
