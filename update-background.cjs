const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'src');
const pending = [];
const colour = 'var(--page-background)';
function edit(file, transform) {
  const name = path.join(root, file);
  const old = fs.readFileSync(name,'utf8');
  const next = transform(old, old.includes('\r\n') ? '\r\n' : '\n');
  if (!next.includes('--page-background')) throw Error('Unexpected stylesheet: '+file+'. No files changed.');
  if (next !== old) pending.push([name,next]);
}
edit('app/globals.css',(s,nl)=>{
  if(s.includes('--page-background:')) return s;
  return s.replace(/:root\s*\{/,m=>m+nl+'  --page-background: #f5f5f5;');
});
for(const file of ['home/FeaturedProducts','home/InsideGadget','home/CategoryCards','catalogue/ShopAll','account/Dashboard','loading/Skeleton','loading/Motion','../app/auth/AccountLoading']){
  edit('components/'+file+'.module.css',s=>s.replace(/(background(?:-color)?:\s*)#(?:f8f7ff|f5f7fd|f6f7fc|f5f5f5)\s*;/i,'$1'+colour+';'));
}
edit('components/product/ProductDetails.module.css',s=>s.replace(/(\.page\s*\{\s*background:\s*)(white|#fff(?:fff)?|#f5f5f5);/i,'$1'+colour+';'));
edit('components/shopping/Shopping.module.css',(s,nl)=>{
  if(!s.includes('--page-background')) s=s.replace(/\.wish\s*\{(?=\s*min-height)/,m=>m+nl+'  background: '+colour+';');
  return s.replace(/(\.wish\s*>\s*section\s*\{\s*background:\s*)white;/,'$1'+colour+';');
});
for(const [name,next] of pending) fs.writeFileSync(name,next);
console.log('Page background ready. Updated '+pending.length+' stylesheets.');
