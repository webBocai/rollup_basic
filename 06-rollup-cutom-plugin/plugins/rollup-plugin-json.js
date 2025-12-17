// import path from 'node:path';
// export default function (options) {
//   return {
//     name: 'rollup-plugin-json',
//     version: '0.0.1',

//     transform(code, id) {
//       if (path.extname(id) !== '.json') return null;
//       try {
//         const paresd = JSON.parse(code);
//         return `export default ${JSON.stringify(paresd)}`;
//       } catch (error) {
//         const message = '解析Json出错';
//         this.error({ message, id, cause: error });
//         return null;
//       }
//     },
//   };
// }

import path from 'node:path';
import { createFilter } from '@rollup/pluginutils';
export default function (options) {
  const filter = createFilter(options.includes, options.excludes);
  return {
    name: 'rollup-plugin-json',
    version: '0.0.1',

    transform(code, id) {
      if (path.extname(id) !== '.json') return null;
      if (!filter(id)) {
        return null; // 直接跳过，不处理
      }
      try {
        const paresd = JSON.parse(code);
        let reulst = `export default ${JSON.stringify(paresd)}`;
        const nameExport = [];
        Object.keys(paresd).forEach((key) => {
          const reg = /[a-zA-Z_$][a-zA-Z0-9_$]*/;
          if (reg.test(key)) {
            nameExport.push(`export const ${key} = ${JSON.stringify(paresd[key])}`);
          }
        });
        reulst += '\n' + nameExport.join('\n');

        return {
          code: reulst,
          map: { mappings: '' }, // 简单处理 source map
        };
      } catch (error) {
        const message = '解析Json出错';
        this.error({ message, id, cause: error });
        return null;
      }
    },
  };
}
