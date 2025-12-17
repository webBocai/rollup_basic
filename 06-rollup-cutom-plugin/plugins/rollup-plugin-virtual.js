import path from 'node:path';
const foo = () => {
  return 222;
};
const virtualModuleId = 'virtual-module';
const resolvedVirtualModuleId = '\0' + virtualModuleId;
const virtualPlugin = function () {
  return {
    name: 'virtualPlugin',
    version: '0.0.1',
    resolveId(id) {
      if (id === virtualModuleId) {
        return resolvedVirtualModuleId;
      }

      return null;
    },
    load(id) {
      if (id === resolvedVirtualModuleId) {
        return `export default ${foo}`;
      }

      return null;
    },
  };
};
export default virtualPlugin;
