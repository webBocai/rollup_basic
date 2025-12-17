import { defineConfig } from 'rollup';
import postcss from 'rollup-plugin-postcss';
import htmlTemplate from 'rollup-plugin-generate-html-template';
import image from '@rollup/plugin-image';
// import babel from '@rollup/plugin-babel'; // 彻底删掉 babel
import { swc, minify, defineRollupSwcOption } from 'rollup-plugin-swc3';
import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import serve from 'rollup-plugin-serve';
import livereload from 'rollup-plugin-livereload';
import replace from '@rollup/plugin-replace';

// 修正 extensions 写法
const extensions = ['.js', '.jsx', '.ts', '.tsx', '.vue'];
const isProduction = process.env.NODE_ENV === 'production';
console.log('isProduction', isProduction);
const plugins = [
  // 1. 先定位第三方包
  nodeResolve({
    extensions,
  }),

  // 2. 转换 CommonJS 为 ESM (React 等库需要)
  commonjs(),
  // 3. 注入环境变量 (swc 处理前注入最好)
  replace({
    'process.env.NODE_ENV': JSON.stringify('production'),
    preventAssignment: true,
  }),
  // 4. SWC 编译 (读取根目录的 .swcrc)
  swc(
    defineRollupSwcOption({
      // 强制覆盖：告诉 SWC 忽略 target，只看 env
      jsc: {
        target: undefined,
        parser: {
          syntax: 'typescript',
          tsx: true,
        },
      },
      // 确保这里能读到 env 配置（或者你在 .swcrc 里配好了 env）
      env: {
        targets: { chrome: '79' },
        mode: 'usage',
        coreJs: 3,
      },
    })
  ),
  // 5. 处理样式
  postcss({
    extensions: ['.css', '.less', '.scss'],
    extract: true,
  }),

  // 6. 处理图片
  image({
    dom: false,
  }),

  // 7. 生成 HTML
  htmlTemplate({
    template: './index.html',
  }),
];
if (isProduction) {
  plugins.push(
    // 8. 压缩代码 (最后一步)
    minify()
  );
} else {
  plugins.push(
    // 9. 服务与热更 (开发环境用)
    serve({
      open: true,
      contentBase: './dist', // 确保指向 dist
    }),
    livereload('dist')
  );
}

export default defineConfig({
  input: './src/index.tsx',
  output: {
    file: './dist/build.js',
    name: 'myApp',
    format: 'umd',
    // 建议开启 sourcemap 方便调试
    sourcemap: true,
  },
  plugins,
});
