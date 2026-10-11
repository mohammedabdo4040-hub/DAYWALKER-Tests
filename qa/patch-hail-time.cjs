'use strict';
// Keep Hail's print/QR date state aligned with its loaded/saved invoice metadata.
// Never change timestamps on stored invoices or generator allocation.
module.exports=function patchHailTime(source){
 let documents=0,loaded=0,cleared=0;
 function patch(s){
  s=s.replace(/(<script\b[^>]*\btype=["']text\/plain["'][^>]*>)([A-Za-z0-9+/=\s]+)(<\/script>)/g,(all,start,encoded,end)=>{
   const decoded=Buffer.from(encoded.replace(/\s/g,''),'base64').toString('utf8');
   if(!/<html\b/i.test(decoded.slice(0,1500)))return all;
   const result=patch(decoded);return result===decoded?all:start+Buffer.from(result).toString('base64')+end;
  });
  if(s.includes('async function loadRecord(key)')&&s.includes('HHV260')){
   documents++;
   s=s.replaceAll('V.meta = clone(x);',()=>{loaded++;return 'V.meta = clone(x);\n    E("fDate").dataset.issuedAt = x.issuedAt || "";';});
   s=s.replaceAll('V.meta = null;',()=>{cleared++;return 'V.meta = null;\n    delete E("fDate").dataset.issuedAt;';});
  }
  return s;
 }
 const output=patch(source);if(documents!==1||loaded!==3||cleared!==3)throw Error('Hail timestamp patch anchor mismatch: '+JSON.stringify({documents,loaded,cleared}));return output;
};
