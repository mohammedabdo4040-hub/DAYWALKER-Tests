"""Independent audit of grouped invoice/voucher PDFs and selected paper dimensions."""
import sys,json,base64
from pathlib import Path
import fitz,zxingcpp
from PIL import Image
root=Path(sys.argv[1])/'print-update'
jobs=json.loads((root/'printed-documents.json').read_text(encoding='utf-8'))
backup=json.loads((root/'verified-full-backup.json').read_text(encoding='utf-8'))
expected=json.loads((root/'expected-order.json').read_text(encoding='utf-8'))['expected']
checks=[]
for n,job in enumerate(jobs,1):
 p=root/(f'{n:02d}-'+job['path'].replace('\\','/').rsplit('/',1)[-1]);doc=fitz.open(p)
 dims=job['options']['paperMM'];count=0;numbers=[]
 for page in doc:
  assert page.get_text().strip(),(p.name,page.number+1,"Blank or rasterized page")
  assert abs(page.rect.width-dims[0]*72/25.4)<1,(p.name,'paper width',page.rect.width,dims)
  assert abs(page.rect.height-dims[1]*72/25.4)<1,(p.name,'paper height',page.rect.height,dims)
  if n==2:
   assert len(doc)==len(expected),'One page per voucher required'
   record=job['records'][page.number];assert record['no'] in page.get_text(),('Voucher order',record)
  else:
   pix=page.get_pixmap(matrix=fitz.Matrix(3,3));im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
   for code in zxingcpp.read_barcodes(im):
    raw=base64.b64decode(code.text,validate=True);qr={};i=0
    while i<len(raw):tag,length=raw[i:i+2];qr[str(tag)]=raw[i+2:i+2+length].decode();i+=2+length
    record=job['records'][count];inv=next(x for x in backup['companies'][record['company']]['invoices']if str(x['invoiceNo'])==record['no'])
    assert abs(float(qr['4'])-inv['total'])<.01 and abs(float(qr['5'])-inv['vat'])<.01 and qr['3']==inv['issuedAt'],('QR order/values',record,qr)
    assert record['no'] in page.get_text(),('Invoice page order',record)
    numbers.append(record['company']+'|'+record['no']);count+=1
 if n==1:assert numbers==expected,(numbers,expected)
 if n==3:assert len(doc)==2 and numbers==expected[:2]
 checks.append({'file':p.name,'pages':len(doc),'paperMM':dims,'matchedInvoiceQrCodes':count,'orderMatches':True})
assert len(jobs)==3
(root/'print-pdf-audit.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(checks))
