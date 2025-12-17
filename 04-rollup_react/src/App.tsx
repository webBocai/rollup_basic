import { useState } from 'react';
import cssModules from '@/asstes/index.modules.scss';
import logoRect from '@/asstes/img/react-logo.svg';
import logoRollup from '@/asstes/img/rollup-logo.svg';

import { Add, deepObj } from 'rollup-js-utils';
const obj = {
  name: 'zs',
  age: 14,
  key: {},
};
obj.key = obj;
const obj1 = deepObj(obj);
obj1.key.name = 15;
console.log(obj1, obj);

const App = () => {
  const [count, setCount] = useState(0);
  return (
    <div>
      <img src={logoRect} alt="" />
      <img src={logoRollup} alt="" />
      <h1 className={cssModules['h1-text']}>hello React</h1>
      <p className={cssModules['p-text']}>count: {count}</p>
      <button className={cssModules['button-box']} onClick={() => setCount(count + 1)}>
        +1
      </button>

      <Add />
    </div>
  );
};
export default App;
