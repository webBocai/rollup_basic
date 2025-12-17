import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
export default {
  input: './src/index.js',
  output: {
    file: 'dist/bundle.js', // 输出文件
    format: 'umd', // 输出格式
    name: 'myApp', // 全局变量名
    globals: {
      lodash: '_', // 告诉 Rollup: import ... from 'lodash-es' 对应浏览器里的 window._
      ['./utils/index.js']: 'test',
    },
  },
  plugins: [resolve(), commonjs()],
  external: ['lodash', './utils/index.js'],
  //   output: [
  //     // {
  //     //   file: 'dist/bundle.esm.js',
  //     //   format: 'es',
  //     // },
  //     // {
  //     //   file: 'dist/bundle.umd.js',
  //     //   format: 'umd',
  //     //   name: 'myApp',
  //     // },
  //     // {
  //     //   file: 'dist/bundle.cjs.js',
  //     //   format: 'cjs',
  //     //   name: 'myApp',
  //     // },
  //     {
  //       file: 'dist/bundle.js', // 输出文件
  //       format: 'iife', // 输出格式
  //       name: 'myApp', // 全局变量名
  //     },
  //     // {
  //     //   file: 'dist/bundle.amd.js',
  //     //   format: 'amd',
  //     // },
  //   ],
};
