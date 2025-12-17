import path, { format } from 'node:path';
import { createFilter, dataToEsm } from '@rollup/pluginutils';
import svgToTinyDataUri from 'mini-svg-data-uri';
import fs from 'node:fs';

export default function (opts = { size: 1024, file: './dist' }) {
  const imgTypes = {
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
  };

  const base64Souce = (source, type, format, isSVG) => {
    return isSVG ? svgToTinyDataUri(source) : `data:${type};${format},${source}`;
  };
  return {
    name: 'img-plugin',
    version: '0.0.1',
    async transform(code, id) {
      const extname = path.extname(id);
      if (!imgTypes.hasOwnProperty(extname)) return null;
      if (fs.statSync(id).size >= opts.size) {
        const outputFile = path.resolve(process.cwd(id), opts.file);
        const fileName = path.basename(outputFile);

        try {
          fs.accessSync(outputFile);
        } catch (error) {
          fs.mkdirSync(outputFile, { recursive: true });
        }

        fs.copyFileSync(id, path.join(outputFile, `${fileName}${extname}`));
        const str = `${opts.file}/${fileName}${extname}`;
        const reg = /.?\/.+?\//;
        const codeStr = str.replace(reg, '');

        return {
          code: dataToEsm(codeStr),
          map: {
            mappings: '',
          },
        };
      } else {
        const isSVG = extname === '.svg';
        const format = isSVG ? 'utf-8' : 'base64';
        const type = imgTypes[extname];
        const source = await fs.promises.readFile(id, format);
        const value = base64Souce(source, type, format, isSVG);
        return {
          code: dataToEsm(value),
          map: {
            mappings: '',
          },
        };
      }
    },
  };
}
