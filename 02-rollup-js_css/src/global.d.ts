// src/global.d.ts

// 1. 解决 LESS 文件报错
declare module '*.less' {
  const content: { [className: string]: string };
  export default content;
}

// 2. 解决 SCSS/SASS 文件报错
declare module '*.scss' {
  const content: { [className: string]: string };
  export default content;
}

declare module '*.sass' {
  const content: { [className: string]: string };
  export default content;
}

// 3. 解决图片文件报错 (告诉 TS 导入图片会得到一个字符串路径)
declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}
