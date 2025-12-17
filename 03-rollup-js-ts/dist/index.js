import _Promise from '@babel/runtime-corejs3/core-js-stable/promise';
import lodash from 'lodash';

var addCallback = function addCallback(num1, num2) {
  return num1 + num2;
};
var subCallback = function subCallback(num1, num2) {
  return num1 - num2;
};
var utils = {
  addCallback: addCallback,
  subCallback: subCallback
};

var num1 = 10;
var num2 = 20;
var r1 = utils.addCallback(num1, num2);
var r2 = utils.subCallback(num1, r1);
var p1 = new _Promise(function (resovle, reject) {
  resovle(r1 + r2);
});
p1.then(function (data) {
  return data + num1;
}).then(function (res) {
  console.log('res', res);
});
console.log(lodash.cloneDeep({
  name: 'zs'
}));
