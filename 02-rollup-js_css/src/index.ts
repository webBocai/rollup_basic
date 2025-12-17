import './assets/index.less';
import './assets/index.scss';
import imgPng from './assets/img/w644.jpg';
// import App from './App.vue';
// import { createApp } from 'vue';

const foo = (num1: number) => {
  return num1;
};
const img = document.createElement('img');
img.src = imgPng;
document.body.appendChild(img);

const num = foo(2);
console.log(num);
// const app = createApp(App);
// app.mount('#app');
