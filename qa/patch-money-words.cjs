'use strict';
// Patch the common formatter in all packaged template documents, including nested
// Hail documents. No generation, allocation, pricing or stored invoice is changed.
module.exports=function patchMoneyWords(source){
 const old="function words(v){const n=number(v);if(!Number.isFinite(n)||Math.abs(n)>999999999999999)return'';return 'فقط '+(n<0?'سالب ':'')+integer(Math.floor(Math.abs(n)))+' ريال سعودي لا غير'}";
 const next="function words(v){const n=number(v);if(!Number.isFinite(n)||Math.abs(n)>999999999999999)return'';const parts=moneyParts(n);return 'فقط '+(n<0?'سالب ':'')+integer(parts.whole)+' ريال سعودي'+(parts.fraction?' و'+integer(parts.fraction)+' هللة':'')+' لا غير'}\nfunction moneyParts(n){const a=Math.abs(n),w=Math.floor(a),f=Math.round((a-w)*100+1e-7);return {whole:w+(f===100?1:0),fraction:f%100}}";
 const oldDu="function amountWordsV80(value){var x=Number(value);if(!isFinite(x))x=0;var neg=x<0;var whole=Math.floor(Math.abs(x)+1e-9);return 'فقط '+(neg?'سالب ':'')+integerWords(whole)+' ريال سعودي لا غير'}";
 const newDu="function amountWordsV80(value){return DAYWALKER_FORMAT.words(Number(value)||0)}";
 const oldHail="function hhAmountWords(v){var x=Math.floor(Math.abs(Number(v)||0));return 'فقط '+hhIntegerWords(x)+' ريال سعودي لا غير'}";
 const newHail="function hhAmountWords(v){return DAYWALKER_FORMAT.words(Number(v)||0)}";
 const oldReceipt='.r-amount-val{top:267px;left:198px;width:206px;font-size:10.2px}';
 const newReceipt='.r-amount-val{top:258px;left:113px;width:291px;height:30px;font-size:8.6px!important;line-height:10px;white-space:normal;overflow-wrap:anywhere}';
 let common=0,durar=0,hail=0,receipt=0;
 function patch(s){
  s=s.replace(/(<script\b[^>]*\btype=["']text\/plain["'][^>]*>)([A-Za-z0-9+/=\s]+)(<\/script>)/g,(all,start,encoded,end)=>{
   const decoded=Buffer.from(encoded.replace(/\s/g,''),'base64').toString('utf8');
   if(!/<html\b/i.test(decoded.slice(0,1500)))return all;
   const result=patch(decoded);return result===decoded?all:start+Buffer.from(result).toString('base64')+end;
  });
  s=s.replaceAll(old,()=>{common++;return next;});s=s.replaceAll(oldDu,()=>{durar++;return newDu;});s=s.replaceAll(oldHail,()=>{hail++;return newHail;});s=s.replaceAll(oldReceipt,()=>{receipt++;return newReceipt;});return s;
 }
 const output=patch(source);if(common!==9||durar!==1||hail!==1||receipt!==1)throw Error('Money formatter patch anchor mismatch: '+JSON.stringify({common,durar,hail,receipt}));return output;
};
