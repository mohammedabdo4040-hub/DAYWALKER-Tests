'use strict';
const fs=require('node:fs'),path=require('node:path');
const dir=process.argv[2]||path.resolve('node_modules/electron/dist/resources/app');
const input=process.argv[3]||path.resolve('qa/stamp-assets');
const file=path.join(dir,'company-documents.js');let s=fs.readFileSync(file,'utf8');
const stamps={};
for(const [key,view] of Object.entries({sarh:'25 275 1200 755',anan:'12 255 1228 780'})){
 const png=fs.readFileSync(path.join(input,key+'.png')).toString('base64');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(key==='sarh'?1200:1228)+'" height="'+(key==='sarh'?755:780)+'" viewBox="'+view+'"><image width="1254" height="1254" href="data:image/png;base64,'+png+'"/></svg>';
 stamps[key]='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
}
s=s.replace(/const stamps=\{[^\n]+\};/,'const stamps='+JSON.stringify(stamps)+';');
const start=s.indexOf("function header(c,kind='invoice')"),end=s.indexOf('function invoice(c)',start);
if(start<0||end<0)throw Error('Header missing');
const header=`function header(c,kind='invoice'){
 if(c.key!=='sarh')return art(c,kind,'header','companyBrandHeader')+logo(c,kind);
 const a=assets[c.key][kind],inv=kind==='invoice',m=inv?36.53:28.4,y=inv?23:17,right=a.width-m,lw=inv?76:57,lh=inv?74:55;
 const original=assets.sarh.invoice.parts.header,nameScale=inv?1.3:1.07,detailScale=inv?1.12:1;
 function crop(x,top,w,h,left,destTop,k){return '<div class="letterhead-crop" style="position:absolute;overflow:hidden;'+box(left,destTop,w*k,h*k)+'"><img alt="" aria-hidden="true" src="'+original.src+'" style="position:absolute;max-width:none;'+box(-x*k,-top*k,assets.sarh.invoice.width*k,original.height*k)+'"></div>'}
 return logo(c,kind,[m,y,m+lw,y+lh])+'<div id="companyBrandHeader" aria-label="'+esc(c.sellerName)+'">'+crop(198,132,200,23,right-200*nameScale,y,nameScale)+crop(219,153,213,14,right-213*detailScale,y+(inv?34:28),detailScale)+crop(164,153,51,14,right-51*detailScale,y+(inv?53:44),detailScale)+'</div><div aria-hidden="true" style="position:absolute;'+box(m,y+lh+11,a.width-2*m,.6)+';background:#a8a8a8"></div>';
}
`;
s=s.slice(0,start)+header+s.slice(end);
// Match the first edition's stamp box; object-fit keeps each oval undistorted.
s=s.replace(".replace('STAMP_BASE_W=191.84, STAMP_BASE_H=103.60','STAMP_BASE_W=192, STAMP_BASE_H='+ (id==='sarh'?'118':'116'))",'');
s=s.replace('${box(244,690,144,86)}','${box(244,690,143.88,77.70)}');
s=s.replace('${box(183,355,124,76)}','${box(184.25,355,121.5,74.5)}');
s=s.replace('box(x,y,125,77)','box(x,y,143.88,77.70)');
fs.writeFileSync(file,s);
// Remove only the two QR frame paths from the vector artwork.
const assetFile=path.join(dir,'company-document-assets.js');let a=fs.readFileSync(assetFile,'utf8');
const prefix=a.slice(0,a.indexOf('={')+1),data=JSON.parse(a.slice(a.indexOf('={')+1).trim().replace(/;$/,''));
for(const [key,shape] of Object.entries({sarh:'M639.5 681.5H744.5V785.5H639.5Z',anan:'M624.5 536.5H744.5V656.5H624.5Z'})){
 const part=data[key].invoice.parts.totals;let svg=Buffer.from(part.src.split(',')[1],'base64').toString('utf8');
 const before=svg;svg=svg.replace(/<path\b[^>]*\/>/g,p=>p.includes('d="'+shape+'"')?'':p);
 if(svg===before)throw Error('Expected QR frame absent: '+key);
 part.src='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
}
const h=data.sarh.invoice.parts.header;
h.src='data:image/svg+xml;base64,'+Buffer.from(Buffer.from(h.src.split(',')[1],'base64').toString('utf8').replaceAll('#7a1f1f','#292929')).toString('base64');
fs.writeFileSync(assetFile,prefix+JSON.stringify(data)+';\n');
