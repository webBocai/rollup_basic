import { defineConfig } from 'rollup';
import resolveNode from '@rollup/plugin-node-resolve';
import commonJS from '@rollup/plugin-commonjs';
import babel from '@rollup/plugin-babel';
import typescript from '@rollup/plugin-typescript';
import dts from 'rollup-plugin-dts';

export default defineConfig([
  // 任务 1：打包 JS 代码 (CommonJS 和 ESM)
  // --------------------------------------------------
  {
    input: './src/index.tsx', // 你的入口是 tsx
    output: [
      {
        file: './dist/index.js',
        format: 'cjs',
        globals: {
          react: 'react',
          'react-dom': 'react-dom',
          _: 'lodash',
        },
      },
      {
        file: './dist/index.esm.js',
        format: 'es',
        globals: {
          react: 'react',
          'react-dom': 'react-dom',
          _: 'lodash',
        },
      },
    ],
    plugins: [
      resolveNode(),
      commonJS(),
      typescript({
        tsconfig: './tsconfig.json',
        declaration: false, // 任务1 不生成类型
        declarationDir: undefined,
        sourceMap: false,
      }),
      babel({
        babelHelpers: 'runtime',
        extensions: ['.js', '.jsx', '.ts', '.tsx'], // 确保 babel 处理这些后缀
        exclude: 'node_modules/**', // 排除 node_modules
      }),
    ],
    // 确保把 peerDependencies 排除在外
    external: ['react', 'react-dom', /@babel\/runtime/, 'lodash'],
  },

  // --------------------------------------------------
  // 任务 2：打包 TypeScript 类型声明 (.d.ts)
  // --------------------------------------------------
  {
    input: './src/index.tsx', // <--- ❗修正：这里必须和上面一样，改为 .tsx
    output: [{ file: 'dist/index.d.ts', format: 'es' }],
    plugins: [dts()],
  },
]);
