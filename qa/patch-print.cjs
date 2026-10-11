'use strict';
const fs=require('fs'),path=require('path');
module.exports=function patch(source){
 const replace=(a,b)=>{if(source.split(a).length!==2)throw Error('Print patch anchor mismatch: '+a.slice(0,70));source=source.replace(a,b);};
 const runtime=fs.readFileSync(path.join(__dirname,'print-update','print-runtime.js'),'utf8').replace(/\r\n/g,'\n');
 const pattern=/(<script[^>]*id="dw-print-runtime-r51611"[^>]*>)[\s\S]*?(<\/script>)/;
 if(!pattern.test(source))throw Error('Missing print runtime');source=source.replace(pattern,(_,a,b)=>a+runtime+b);
 replace('      var pages=[];','      sel=await DAYWALKER_PRINT_RUNTIME.orderRows(sel,mode);\n      var pages=[];');
 replace("pages.push({html:pack.html,size:x.company==='hail'?'letter':'a4',title:C[x.company].label+' — '+x.no});","pages.push({html:pack.html,size:x.company==='hail'?'letter':'a4',title:C[x.company].label+' — '+x.no,_dwOrder:sel.indexOf(x)});");
 replace('        pages=pages.concat(voucherPages);','        voucherPages.forEach(function(p,i){p._dwOrder=sel.indexOf(vouchers[i]);});\n        pages=pages.concat(voucherPages);');
 replace("      await DAYWALKER_PRINT_RUNTIME.documents(document,'dwArchivePrintFrame',pages,", "      pages.sort(function(a,b){return a._dwOrder-b._dwOrder;});\n      var printResult=await DAYWALKER_PRINT_RUNTIME.documents(document,'dwArchivePrintFrame',pages,");
 replace("      archivePrintStatus('حُفظ PDF داخل مجلد Prints في البرنامج، وفُتحت نافذة الطباعة لـ '+sel.length+' مستند.',false);", "      if(printResult?.cancelled){archivePrintStatus('أُلغيت الطباعة.',false);return false;}\n      archivePrintStatus(printResult?.printed?'أُرسلت المستندات إلى الطابعة.':'تم حفظ ملفات PDF بنفس ترتيب المجموعات.',false);");
 return source;
};
