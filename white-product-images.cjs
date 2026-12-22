const fs = require('node:fs');
const path = require('node:path');
const rules = [
  ['home/FeaturedProducts', '.art', 'radial-gradient(ellipse at 50% 70%, white, #e9ebfa)'],
  ['product/ProductDetails', '.related span', 'radial-gradient(ellipse at 50% 57%, white, #e7ebfb)'],
  ['shopping/Shopping', '.art', 'radial-gradient(white, #ebedfa)'],
  ['account/Dashboard', '.savedProduct > div', 'linear-gradient(120deg, #f4f7ff, #eef0fc)'],
  ['layout/StoreHeader', '.picks button:first-child svg', '#f3f4fc'],
  ['layout/StorePanels', '.thumb', '#f3f6ff'],
];
const normalize = str => str.toLowerCase().replace(/\s+/g, '');
for (const [file, selector, previous] of rules) {
  const name = path.join(__dirname, 'src','components',file+'.module.css');
  if (!fs.existsSync(name)) { console.warn('Missing:', name); continue; }
  const source = fs.readFileSync(name,'utf8');
  let found = false;
  const result = source.replace(/([^{}]+)\{([^{}]*)\}/g, (rule, selectors) => {
    if (!selectors.split(',').some(s => normalize(s) === normalize(selector))) return rule;
    return rule.replace(/(background\s*:\s*)([^;{}]+);/gi,(declaration, prefix, value)=>{
      if (!['#fff','#ffffff','white',normalize(previous)].includes(normalize(value))) return declaration;
      found = true;
      return prefix + '#ffffff;';
    });
  });
  if (result !== source) fs.writeFileSync(name,result);
  console.log(file, found ? 'OK' : 'Unrecognized style, skipped');
}
