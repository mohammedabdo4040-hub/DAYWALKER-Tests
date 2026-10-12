'use strict';
const fs=require('node:fs'),path=require('node:path');const dir=process.argv[2]||path.resolve('node_modules/electron/dist/resources/app');const file=path.join(dir,'company-documents.js');let s=fs.readFileSync(file,'utf8');
const start=s.indexOf("function header(c,kind='invoice')"),end=s.indexOf('function invoice(c)',start);if(start<0||end<0)throw Error('Header source unavailable');
const header=`function header(c,kind='invoice'){
 if(c.key!=='sarh')return art(c,kind,'header','companyBrandHeader')+logo(c,kind);
 const a=assets[c.key][kind],inv=kind==='invoice',m=inv?36.53:28.4,lw=inv?82:58,lh=inv?79:57,y=inv?24:18,right=a.width-m;
 const original=assets.sarh.invoice.parts.header,scale=inv?1.2:1;
 function crop(x,top,w,h,left,destTop,k){return '<div class="letterhead-crop" style="position:absolute;overflow:hidden;'+box(left,destTop,w*k,h*k)+'"><img alt="" aria-hidden="true" src="'+original.src+'" style="position:absolute;max-width:none;'+box(-x*k,-top*k,assets.sarh.invoice.width*k,original.height*k)+'"></div>'}
 return logo(c,kind,[m,y,m+lw,y+lh])+'<div id="companyBrandHeader" aria-label="'+esc(c.sellerName)+'">'+crop(198,132,200,23,right-200*scale,y+8,scale)+crop(163,152,269,17,right-269,y+45,1)+'</div>';
}
`;
s=s.slice(0,start)+header+s.slice(end);
s=s.replace(/\.sarh-letterhead\{[^}]*\}\.sarh-company\{[^}]*\}\.sarh-registration\{[^}]*\}\.sarh-address\{[^}]*\}/,'');
s=s.replace('${box(175,365,140,82)}','${box(183,355,124,76)}');
fs.writeFileSync(file,s);
