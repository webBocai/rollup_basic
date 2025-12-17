import { defineConfig } from 'rollup';
// import testPlugin from './plugins/rollup-plugin-test.js';
// import virtualPlugin from './plugins/rollup-plugin-virtual.js';
// import MyJson from './plugins/rollup-plugin-json.js';
// import RemoveLog from './plugins/rollup-plugin-remove-log.js';
// import imgPlugin from './plugins/rollup-plugin-img.js';
// import rollupPluginBuild from './plugins/rollup-plugin-build.js';
// import rollupPluginOutputeFile from './plugins/rollup-plugin-outputeFile.js';
import rollupPluginGizp from './plugins/rollup-plugin-gizp.js';

export default defineConfig({
  input: './src/index.js',
  output: {
    dir: './dist',
    entryFileNames: '[name]-[hash].js',
    chunkFileNames: '[name]-[hash].js',
    // file: './dist/index.js',
  },
  plugins: [
    // MyJson({
    //   includes: ['./**.json'],
    //   excludes: ['/node_modules/**'],
    // }),
    // RemoveLog({
    //   includes: ['./src/**/*.js'],
    //   excludes: ['/node_modules/**'],
    //   remove: ['error'],
    // }),
    // imgPlugin({
    //   size: 1024,
    //   file: './dist/assets/img',
    // }),
    // rollupPluginBuild(),
    // rollupPluginOutputeFile(),
    rollupPluginGizp({
      includes: ['./src/**/*.js', './src/**/*.css'],
      excludes: ['/node_modules/**'],
    }),
  ],
});
