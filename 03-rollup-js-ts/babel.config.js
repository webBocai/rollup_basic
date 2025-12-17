export default {
  presets: ['@babel/preset-env'],
  plugins: [
    [
      '@babel/plugin-transform-runtime',
      {
        corejs: 3, // 关键！指定使用 corejs 3 版本进行 polyfill 替换
        helpers: true,
        regenerator: true,
      },
    ],
  ],
};
