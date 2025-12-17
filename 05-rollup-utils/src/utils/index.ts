import _ from 'lodash';
export const sub = (num1: number, num2: number) => {
  return num1 - num2;
};

export const deepObj = (obj: any = {}) => {
  return _.cloneDeep(obj);
};
