"""Independently decode QR codes from actual Windows PDFs and compare saved data."""
import base64, json, sys
from pathlib import Path
import fitz
import zxingcpp
from PIL import Image

root=Path(sys.argv[1])
backup=json.loads((root/'verified-full-backup.json').read_text(encoding='utf-8'))
jobs=json.loads((root/'printed-documents.json').read_text(encoding='utf-8'))
results=[]
for index,job in enumerate(jobs,1):
    filename=str(index).zfill(2)+'-'+job['path'].split('\\')[-1]
    document=fitz.open(root/filename)
    pages=[]
    for page in document:
        pix=page.get_pixmap(matrix=fitz.Matrix(2,2))
        im=Image.frombytes('RGB',[pix.width,pix.height],pix.samples)
        qr=[]
        for code in zxingcpp.read_barcodes(im):
            binary=base64.b64decode(code.text,validate=True)
            fields={};i=0
            while i<len(binary):
                tag,length=binary[i:i+2]
                fields[str(tag)]=binary[i+2:i+2+length].decode('utf8')
                i+=2+length
            assert i==len(binary),'Malformed TLV'
            qr.append(fields)
        pages.append({'page':page.number+1,'width':page.rect.width,'height':page.rect.height,'qr':qr,'text':page.get_text()})
    expected=[r for r in job.get('records',[]) if r['kind']=='invoice']
    # Statement records describe a statement, not an invoice QR contract.
    is_statement=any(r.get('kind')=='statement' for r in job.get('records',[]))
    decoded=[q for p in pages for q in p['qr']]
    checks=[]
    vouchers=[r for r in job.get('records',[]) if r['kind']=='voucher']
    for record in vouchers:
        voucher=next(x for x in backup['vouchers'][record['company']] if str(x['voucherNo'])==str(record['no']))
        if round(float(voucher['amountNum'])*100)%100:
            assert 'هللة' in ''.join(p['text'] for p in pages),(filename,'Fractional words missing or clipped')
    if expected and not is_statement:
        assert len(decoded)==len(expected),(filename,'QR count',len(decoded),len(expected))
        remaining=decoded[:]
        for record in expected:
            inv=next(x for x in backup['companies'][record['company']]['invoices'] if str(x['invoiceNo'])==str(record['no']))
            matches=[q for q in remaining if abs(float(q['4'])-float(inv['total']))<.01 and abs(float(q['5'])-float(inv['vat']))<.01 and q['3']==inv['issuedAt']]
            assert matches,(filename,record,'No matching QR values',remaining)
            qr=matches[0];remaining.remove(qr)
            assert len(qr['2'])==15 and qr['2'].isdigit(),('Invalid seller VAT text',qr)
            assert str(record['no']) in ''.join(p['text'] for p in pages),('Invoice number missing from PDF',record)
            checks.append({'invoiceNo':record['no'],'total':inv['total'],'vat':inv['vat'],'issuedAt':inv['issuedAt'],'qrMatchesSavedInvoice':True})
    results.append({'file':filename,'pageCount':len(pages),'decodedQrCount':len(decoded),'checks':checks,'pages':pages})
(root/'pdf-audit.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'files':len(results),'pages':sum(x['pageCount']for x in results),'matchedInvoiceQrCodes':sum(len(x['checks'])for x in results)},indent=2))
