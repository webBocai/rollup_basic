export default function () {
  return {
    name: 'build-plugin',
    version: '0.0.1',
    outputOptions(outputOptions) {
      //   console.log(outputOptions);
    },
    renderStart(outputOptions, inputOptions) {
      //   console.log('outputOptions', outputOptions);
      //   console.log('inputOptions', inputOptions);
    },
    renderDynamicImport(options) {
      //   console.log('options', options);
    },
    renderChunk(code) {
      //   console.log('code', code);
    },
    banner(options) {
      return '/**你好**/';
    },
    footer(options) {
      return '/**结束**/';
    },
    augmentChunkHash(chunkInfo) {
      //   console.log('chunkInfo', chunkInfo);
    },
    generateBundle(options, bundle) {
      // console.log('options', options);
      // console.log('bundle', bundle);
    },
    writeBundle(options, bundle) {
      //   console.log('options', options);
      //   console.log('bundle', bundle);
    },
    closeBundle(error) {
      console.log('结束');
    },
  };
}
