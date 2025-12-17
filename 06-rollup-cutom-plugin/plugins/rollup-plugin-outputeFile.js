import path from 'node:path';
export default function () {
  let time;
  let filePath = '';
  return {
    name: 'outputFilePlugin',
    version: '0.0.1',
    options() {
      time = Date.now();
    },
    generateBundle(options, bundle) {
      const files = [];
      for (const item of Object.entries(bundle)) {
        const [key, output] = item;
        // 1. 兼容 Chunk 和 Asset
        // Chunk 用 .code, Asset 用 .source
        const content = output.type === 'chunk' ? output.code : output.source;
        // 2. 优雅地计算字节大小 (如果是 Buffer 直接取 length，如果是 String 用 byteLength)
        // Asset 的 source 可能是字符串也可能是 Buffer (图片)
        const byteSize = typeof content === 'string' ? Buffer.byteLength(content, 'utf8') : content.length;
        const size = (byteSize / 1024).toFixed(2);
        files.push(`文件名称:${key},文件大小:${size}kb`);
      }

      this.emitFile({
        type: 'asset',
        fileName: 'size.txt',
        source: `${files.join('\n')}`,
      });
    },
    closeBundle() {
      console.log(Date.now() - time);

      this.emitFile({
        type: 'asset',
        fileName: 'index.txt',
        source: `${Date.now() - time}ms`,
      });
    },
  };
}
