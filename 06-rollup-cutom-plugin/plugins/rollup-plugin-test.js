const testPlugin = function () {
  return {
    name: 'testPlugin',
    version: '0.0.1',
    options(options) {
      //   console.log('options', options);
    },
    buildStart(options) {
      // console.log('buildStart', options);
    },
    resolveId(id, importId) {
      // console.log('resolveId', id);
      // console.log('resolveimportId', importId);
    },
    load(id) {
      // console.log('load', id);
    },
    transform(code, id) {
      // console.log('code', code);
      // console.log('id----------------------', id);
    },
    moduleParsed(moduleInfo) {
      // console.log('moduleInfo', moduleInfo);
    },
    buildEnd(error) {
      console.log('error', error);
    },
  };
};
export default testPlugin;
