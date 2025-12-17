import { addNumber } from './utils/index.js';
import { version, license } from '../package.json';
import gif from './assets/img/test.gif';
import svg from './assets/img/react-logo.svg';
// import vm from 'virtual-module';
const number = addNumber(20, 60);
console.error('hello rollup.js', number);
// console.log('vm', vm);

function foo(version) {
  const num1 = 10;
  const num2 = 20;
  return num1 + num2 + version;
}
console.log(license);

console.log(gif);
console.log(svg);
