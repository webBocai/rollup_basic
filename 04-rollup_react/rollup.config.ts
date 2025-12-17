import { defineConfig } from 'rollup';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import babel from '@rollup/plugin-babel';
import htmlTemplate from 'rollup-plugin-generate-html-template';
import replace from '@rollup/plugin-replace';
import postcss from 'rollup-plugin-postcss';
import serve from 'rollup-plugin-serve';
import livereload from 'rollup-plugin-livereload';
import image from '@rollup/plugin-image';
import alias from '@rollup/plugin-alias';
import { fileURLToPath } from 'node:url';
import terser from '@rollup/plugin-terser';
import { visualizer } from 'rollup-plugin-visualizer';
import clear from 'rollup-plugin-clear';

// 判断当前环境
const isDev = process.env.NODE_ENV === 'development';
const isProd = process.env.NODE_ENV === 'production';

export default defineConfig({
  input: './src/main.tsx',

  output: {
    dir: './dist',
    format: 'es', // ES Module 格式
    entryFileNames: isProd ? '[name]-[hash:8].js' : '[name].js', // 生产环境使用 hash
    chunkFileNames: isProd ? 'chunks/[name]-[hash:8].js' : 'chunks/[name].js',
    assetFileNames: 'assets/[name]-[hash:8][extname]',
    sourcemap: isDev, // 开发环境启用 sourcemap
  },

  plugins: [
    // 1. 清理输出目录（必须放在最前面，在其他插件执行前清理）
    clear({
      targets: ['dist'],
    }),

    // 2. 路径别名插件（需要在 resolve 之前）
    alias({
      entries: [
        {
          find: '@', // 使用 @ 作为 src 目录的别名
          replacement: fileURLToPath(new URL('./src', import.meta.url)),
        },
      ],
    }),

    // 3. 解析 node_modules 中的模块
    resolve({
      extensions: ['.js', '.jsx', '.ts', '.tsx'], // 支持的文件扩展名
      browser: true, // 优先使用 browser 字段
    }),

    // 4. 将 CommonJS 模块转换为 ES6
    commonjs(),

    // 5. 处理图片资源（转为 base64 或拷贝文件）
    image(),

    // 6. Babel 转译（将 TS/TSX/JSX 转为 JS，并做语法降级）
    babel({
      exclude: 'node_modules/**', // 排除 node_modules
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
      babelHelpers: 'bundled', // 将 helpers 打包进来
    }),

    // 7. PostCSS 处理样式（支持 CSS Modules、SCSS）
    postcss({
      extract: true, // 提取为单独的 CSS 文件
      minimize: isProd, // 生产环境压缩
      sourceMap: isDev, // 开发环境生成 sourcemap
      modules: true, // 启用 CSS Modules
      extensions: ['.css', '.scss'],
    }),

    // 8. 替换环境变量
    replace({
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
      preventAssignment: true, // 防止替换赋值语句
    }),

    // 9. 生成 HTML 文件
    htmlTemplate({
      template: './public/index.html',
      target: 'index.html',
      attrs: ['type="module"'], // script 标签添加 type="module"
    }),

    // 10. 生产环境插件
    ...(isProd
      ? [
          terser(), // 代码压缩混淆
          visualizer({
            filename: './dist/stats.html', // 打包分析报告
            open: false, // 不自动打开
          }),
        ]
      : []),

    // 11. 开发环境插件
    ...(isDev
      ? [
          serve({
            port: 3000, // 开发服务器端口
            open: true, // 自动打开浏览器
            contentBase: ['dist'], // 服务根目录
          }),
          livereload({
            watch: 'dist', // 监听 dist 目录变化
          }),
        ]
      : []),
  ],
});
