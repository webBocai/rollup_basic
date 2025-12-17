const randomNum = (min, max) => {
  min = Math.floor(min);
  max = Math.ceil(max);
  return Math.ceil(0.5 * (max - min - 1) + min);
};

const deeObj = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  const data = Array.isArray(obj) ? [] : {};
  for (const key in obj) {
    data[key] = deeObj(obj[key]);
  }
  return data;
};

export { randomNum, deeObj };

export default {
  callback() {
    console.log('导出');
  },
};
