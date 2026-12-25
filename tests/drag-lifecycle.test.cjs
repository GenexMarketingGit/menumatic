const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const names=['initSectionDragAndDrop','initItemDragAndDrop','initOtherContentDragAndDrop'];
for(const [where,file] of [['admin','includes/admin/edit-json.php'],['front','assets/js/frontend.js']]){
 test(where+' drag/drop registration is idempotent and scoped',()=>{
   const src=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
   const document={}, regs=[];
   const $=()=>({
     on(name,selector,cb){for(const event of name.split(/\s+/))regs.push({event,selector,cb});},
     off(names){for(const n of names.split(/\s+/)){const ns=n.split('.').filter(Boolean);for(let i=regs.length-1;i>=0;i--){const a=regs[i].event.split('.');if(ns.every(x=>a.includes(x)))regs.splice(i,1);}}}
   });
   const c=vm.createContext({$,document});
   for (const name of names){
      const start=src.indexOf('function '+name+'(');
      const end=src.indexOf('\n    }',start)+6;
      vm.runInContext(src.slice(start,end),c);
   }
   const init=id=>names.forEach(name=>c[name](id));
   init(1);const initial=regs.length;assert.ok(initial>10);
   for(let i=0;i<60;i++)init(1);
   assert.equal(regs.length,initial);
   if(where==='front'){init(2);assert.equal(regs.length,2*initial);for(let i=0;i<60;i++)init(1);assert.equal(regs.length,2*initial);}
 });
}
