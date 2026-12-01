// 先转译被测模块，再在独立 VM 中注入浏览器替身；不加载真实 DOM 或音频设备。
const fs = require('node:fs');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const ts = require('typescript');
module.exports = function loadTs(filename, sandbox, imports = {}) {
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  const requireFromModule = createRequire(filename);
  vm.runInNewContext(
    code,
    {
      ...sandbox,
      module,
      exports: module.exports,
      require: (name) => (Object.hasOwn(imports, name) ? imports[name] : requireFromModule(name)),
    },
    { filename },
  );
  return module.exports;
};
