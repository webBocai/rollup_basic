(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports, require('./utils/index.js'), require('lodash')) :
	typeof define === 'function' && define.amd ? define(['exports', './utils/index', 'lodash'], factory) :
	(global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.myApp = {}, global.test));
})(this, (function (exports, test) { 'use strict';

	console.log('deeObj', test.deeObj({ name: 'zs', age: 14 }));
	console.log('randomNum', test.randomNum(20, 40));
	// console.log(_.chunk([1, 2, 3, 4], 2));
	console.log(test.callback());

	Object.defineProperty(exports, "deeObj", {
		enumerable: true,
		get: function () { return test.deeObj; }
	});
	Object.defineProperty(exports, "randomNum", {
		enumerable: true,
		get: function () { return test.randomNum; }
	});

}));
