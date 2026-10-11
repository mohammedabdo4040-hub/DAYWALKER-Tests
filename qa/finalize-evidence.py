"""Assemble final illustrated artifacts only from a completed, passing Windows run."""
import json,sys,subprocess,hashlib,zipfile
from pathlib import Path
import fitz
from PIL import Image,ImageOps,ImageDraw
from weasyprint import HTML
root=Path(sys.argv[1]);dest=Path(sys.argv[2]);run=sys.argv[3];dest.mkdir(exist_ok=True,parents=True)
r=json.loads((root/'results.json').read_text());assert r['failed']==0 and not r.get('fatal')
qa=Path(__file__).parent
version=r['version']
if (root/'print-update/printed-documents.json').exists():subprocess.run([sys.executable,str(qa/'print-pdf-audit.py'),str(root)],check=True)
subprocess.run([sys.executable,str(qa/'pdf-audit.py'),str(root)],check=True)
audit=json.loads((root/'pdf-audit.json').read_text())
extra=root/'discount-pdfs'
if extra.exists():
 subprocess.run([sys.executable,str(qa/'pdf-audit.py'),str(extra)],check=True)
 for item in json.loads((extra/'pdf-audit.json').read_text()):
  item['file']='discount-pdfs/'+item['file'];audit.append(item)
 (root/'pdf-audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2))
fig=root/'report-figures';fig.mkdir(exist_ok=True)
for p in fig.glob('*.png'):p.unlink()
thumbs=[];figure_map={};document_titles={}
company_names={'binkhamash':'بن خماش','dorar':'درر','hail':'بيت هايل'}
kind_names={'invoice':'فاتورة','voucher':'سند قبض','statement':'كشف فواتير'}
for folder in [root,extra,root/'print-update']:
 if not (folder/'printed-documents.json').exists():continue
 for index,job in enumerate(json.loads((folder/'printed-documents.json').read_text()),1):
  filename=f'{index:02d}-'+job['path'].replace('\\','/').rsplit('/',1)[-1];record=(job.get('records')or[{}])[0]
  title=kind_names.get(record.get('kind'),'مستند')+' — '+company_names.get(record.get('company'),'اختبار')
  if folder==extra:title+=' — بعد الخصم'
  if folder==root/'print-update':title=('سندات' if record.get('kind')=='voucher' else 'فواتير')+' مجموعات الشركات — إعدادات الطباعة' 
  if folder==root/'print-update':filename=f'{index:02d}-'+job['path'].replace('\\','/').rsplit('/',1)[-1]
  document_titles[str(folder/filename)]=title
document_titles[str(root/'print-update/original-preview.pdf')]='معاينة الفواتير المجمعة — المقاس الأصلي'
for n,f in enumerate(sorted(root.glob('*.pdf'))+sorted(extra.glob('*.pdf'))+sorted((root/'print-update').glob('*.pdf')),1):
 doc=fitz.open(f)
 for i,page in enumerate(doc,1):
  label=f'{n:02d}-Page-{i}';figure_map[label]={'title':document_titles.get(str(f),'اختبار محرك الطباعة')+' • صفحة '+str(i)+' من '+str(len(doc)),'file':f.relative_to(root).as_posix()};pix=page.get_pixmap(matrix=fitz.Matrix(1.3,1.3));pix.save(fig/(label+'.png'))
  im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples);im=ImageOps.contain(im,(290,390));tile=Image.new('RGB',(310,420),'#ddd');tile.paste(im,((310-im.width)//2,10));ImageDraw.Draw(tile).text((8,403),label,fill='black');thumbs.append(tile)
(root/'pdf-figure-map.json').write_text(json.dumps(figure_map,ensure_ascii=False,indent=2))
for start in range(0,len(thumbs),9):
 im=Image.new('RGB',(930,1260),'white')
 for i,t in enumerate(thumbs[start:start+9]):im.paste(t,((i%3)*310,(i//3)*420))
 im.save(dest/f'print-review-{start//9+1}.jpg')
subprocess.run([sys.executable,str(qa/'build-report.py'),str(root),str(dest),run],check=True)
pdf=dest/'DAYWALKER_Windows_QA_AR.pdf';HTML(filename=str(dest/'DAYWALKER_Windows_QA_AR.html')).write_pdf(pdf)
doc=fitz.open(pdf)
for i in sorted(set([0,1,10,min(60,len(doc)-1),len(doc)-1])):doc[i].get_pixmap(matrix=fitz.Matrix(1.2,1.2)).save(dest/f'report-review-{i+1}.png')
subprocess.run([sys.executable,str(qa/'package-release.py'),str(root),str(dest),run],check=True)
with zipfile.ZipFile(dest/'DAYWALKER_QA_Evidence.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for p in sorted(root.rglob('*')):
  if p.is_file()and p.suffix.lower()in ['.png','.json','.pdf','.csv','.log','.txt','.md','.zip']and 'report-figures'not in p.parts:
   z.write(p,'Windows/'+p.relative_to(root).as_posix(),compress_type=zipfile.ZIP_STORED if p.suffix=='.zip' else zipfile.ZIP_DEFLATED)
 z.write(dest/'DAYWALKER_Control_Coverage.csv','DAYWALKER_Control_Coverage.csv')
 z.write(dest/'DAYWALKER_Windows_QA_AR.html','DAYWALKER_Windows_QA_AR.html')
 z.write(dest/('DAYWALKER_Desktop_'+version+'.sha256'),'DAYWALKER_Desktop_'+version+'.sha256')
 for name in ['generator-preservation.json','generator-preservation-5.21.7.json','runtime-component-equivalence.json','customer-import-before.json','hail-time-before.json','hail-time-before.pdf']:
  p=Path('recovered')/name
  if p.exists():z.write(p,'Verification/'+name)
manifest={'run':run,'passed':r['passed'],'failed':r['failed'],'reportPages':len(doc),'printedPages':len(thumbs),'files':{}}
for p in dest.iterdir():
 if p.suffix in ['.zip','.pdf','.html','.csv','.sha256']:manifest['files'][p.name]={'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
(dest/'Delivery_Manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2));print(json.dumps(manifest,indent=2))
