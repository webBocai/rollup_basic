import utils from './utils/index';
import lodash from 'lodash';
const num1 = 10;
const num2 = 20;

const r1 = utils.addCallback(num1, num2);
const r2 = utils.subCallback(num1, r1);

const p1 = new Promise((resovle, reject) => {
  resovle(r1 + r2);
});
p1.then((data) => {
  return data + num1;
}).then((res) => {
  console.log('res', res);
});

console.log(lodash.cloneDeep({ name: 'zs' }));
