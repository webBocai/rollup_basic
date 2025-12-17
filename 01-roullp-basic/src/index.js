import test, { deeObj, randomNum } from './utils/index.js';
// import _ from 'lodash';
console.log('deeObj', deeObj({ name: 'zs', age: 14 }));
console.log('randomNum', randomNum(20, 40));
// console.log(_.chunk([1, 2, 3, 4], 2));
console.log(test.callback());

export { deeObj, randomNum };
