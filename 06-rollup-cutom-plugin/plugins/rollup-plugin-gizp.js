import { createFilter } from '@rollup/pluginutils';
import zlib from 'node:zlib';
export default function (options = {}) {
  const filter = createFilter(options.includes, options.excludes);
  return {
    name: 'gizp-plugin',
    version: '0.0.1',
    generateBundle(_, bulde) {
      //   console.log(bulde);
      for (const buldes of Object.entries(bulde)) {
        const [key, value] = buldes;
        if (!filter(value.facadeModuleId)) return;
        const content = value.code || value.source;
        try {
          const compressedBuffer = zlib.gzipSync(content);
          const newFileName = `${key}.gz`;
          this.emitFile({
            type: 'asset',
            fileName: newFileName,
            source: compressedBuffer,
          });
        } catch (error) {
          console.log(error);
        }
      }
    },
  };
}
