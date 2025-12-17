import path from 'node:path';
import { createFilter } from '@rollup/pluginutils';

export default function (options = {}) {
  const fileFilter = createFilter(options.includes, options.excludes);
  const fileCode = [];
  return {
    name: 'remove-log',
    version: '0.0.1',
    transform(code, id) {
      if (!fileFilter(id)) return null;
      if (path.extname(id) !== '.js') return null;
      let methodsToRemove = [];

      if (typeof options.remove === 'boolean' && options.remove) {
        methodsToRemove = ['log', 'warn', 'error', 'debug', 'info', 'table'];
      } else if (Array.isArray(options.remove) && options.remove.length) {
        methodsToRemove = options.remove;
      } else {
        return null;
      }
      const pattern = methodsToRemove.join('|');
      const reg = new RegExp(`console\\.(${pattern})\\s*\\(\\r*.*?\\r*\\);?`, 'g');

      const newCode = code.replaceAll(reg, (txt, type) => {
        fileCode.push(`类型:${type} 内容:${txt}`);
        return '';
      });

      // 只有代码变了才返回，节省性能
      if (code === newCode) return null;
      return {
        code: newCode,
        map: { mappings: '' }, // 简单处理 source map
      };
    },
    buildEnd(error) {
      this.emitFile({
        type: 'asset',
        fileName: 'remove-log.txt',
        source: fileCode.join('\n'),
      });
    },
  };
}
