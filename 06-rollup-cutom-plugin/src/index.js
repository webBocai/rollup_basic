import { addNumber } from './utils/index.js';
const a = 10;
const b = 20;
const c = addNumber(a, b);
console.log(a + b + c);

import('./utils/common.js').then((res) => {
  console.log('res', res);
});
