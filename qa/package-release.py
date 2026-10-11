"""Package the clean candidate only after an actual Windows suite passes."""
import hashlib,json,sys,zipfile
from pathlib import Path
results=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
report=json.loads((results/'results.json').read_text());identity=json.loads((results/'identity.json').read_text(encoding='utf-8-sig'))
assert report['failed']==0 and not report.get('fatal'),'Do not package a failed candidate as a passed release'
for folder in [results,results/'discount-pdfs']:
 audit=json.loads((folder/'pdf-audit.json').read_text())
 assert audit and any(x.get('checks')for x in audit),'Independent PDF audit is required'
 assert all(c.get('qrMatchesSavedInvoice')is True for x in audit for c in x.get('checks',[]))
if identity.get('extraFiles'):
 updated=json.loads((results/'print-update/print-pdf-audit.json').read_text())
 assert len(updated)==3 and all(x['orderMatches'] for x in updated),'Grouped PDF audit required'
version=report['version']
base=Path('runtime-app/DAYWALKER Desktop');candidate=Path('candidate-'+version)
if not candidate.exists():candidate=Path('candidate-app')
for name,digest in identity.get('extraFiles',{}).items():assert hashlib.sha256((candidate/name).read_bytes()).hexdigest()==digest
assert hashlib.sha256((candidate/'index.html').read_bytes()).hexdigest()==identity['candidateIndexSha256']
assert hashlib.sha256((candidate/'package.json').read_bytes()).hexdigest()==identity['candidatePackageSha256']
assert hashlib.sha256((base/'DAYWALKER.exe').read_bytes()).hexdigest()==identity['exeSha256']
manifest={'version':version,'windowsRun':sys.argv[3],'passedCases':report['passed'],'failedCases':report['failed'],'allCommandsCertified':False,'cleanPackage':True,'files':{}}
target=dest/('DAYWALKER_Desktop_'+version+'.zip')
exclude={'Release_Manifest.json','Release_Report_AR.html','READ_ME_FIRST_AR.txt','Update_Existing_DAYWALKER.cmd'}
readme=f'''DAYWALKER {version} — نسخة نظيفة

أغلق جميع نوافذ DAYWALKER القديمة أولًا.
استخرج المجلد كاملًا إلى مكان جديد قابل للكتابة، ثم شغّل DAYWALKER.exe.
لا تشغّل البرنامج من داخل ملف ZIP.

الطباعة: تظهر نافذة معاينة PDF وخيارات الورق والطابعة. الحفظ يجمع المستندات في PDF واحد بترتيب مجموعات التوليد؛ سندات المجموعة تتبع ترتيب فواتيرها. اختر A4/رأسي للطباعة المكتبية، أو مقاس القالب الأصلي للحفاظ على مقاسات النماذج.

لا تحتوي هذه النسخة على بيانات الاختبار أو بيانات عميل أو خطط أرباع محفوظة.
عند أول تشغيل، اضبط خطط الأرباع من القسم المخصص؛ المرجع الثابت هو الربع الثالث 2026.

نسخة المراجعة اجتازت الحالات المحددة في تقرير Windows المرفق منفصلًا.
راجع نطاق التقرير وحدوده قبل اعتماد التسليم. الاختبار لا يمثل شهادة بأن كل أمر أو كل طابعة أو كل جهاز قد اختُبر.

إذا لديك بيانات سابقة، احتفظ بمجلدها ونسخة احتياطية كاملة. لا تستبدل مجلد Data ببيانات اختبار.
هذه حزمة تشغيل نظيفة، وليست ترقية آلية فوق نسخة موجودة.
'''
with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for p in sorted(base.rglob('*')):
  if not p.is_file():continue
  rel=p.relative_to(base).as_posix()
  if rel in exclude or any(part.startswith('.')for part in p.relative_to(base).parts):continue
  if any(part in ['Data','Profile','Prints','Backup','qa-data','artifacts']for part in p.relative_to(base).parts):raise AssertionError('Runtime data in package')
  data=(candidate/p.name).read_bytes()if rel in ['resources/app/index.html','resources/app/package.json']or rel=='resources/app/'+p.name and p.name in identity.get('extraFiles',{})else p.read_bytes()
  manifest['files'][rel]=hashlib.sha256(data).hexdigest();z.writestr('DAYWALKER Desktop/'+rel,data)
 for name in identity.get('extraFiles',{}):
  rel='resources/app/'+name
  if rel not in manifest['files']:
   data=(candidate/name).read_bytes();manifest['files'][rel]=hashlib.sha256(data).hexdigest();z.writestr('DAYWALKER Desktop/'+rel,data)
 z.writestr('DAYWALKER Desktop/READ_ME_FIRST_AR.txt',readme.encode('utf-8-sig'))
 z.writestr('DAYWALKER Desktop/Release_Manifest.json',json.dumps(manifest,ensure_ascii=False,indent=2).encode())
with zipfile.ZipFile(target)as z:
 assert z.testzip()is None
 assert not any('/Data/'in n or '/qa-data/'in n for n in z.namelist())
 assert hashlib.sha256(z.read('DAYWALKER Desktop/resources/app/index.html')).hexdigest()==identity['candidateIndexSha256']
digest=hashlib.sha256(target.read_bytes()).hexdigest();(dest/('DAYWALKER_Desktop_'+version+'.sha256')).write_text(digest+'  '+target.name+'\n')
print(json.dumps({'file':str(target),'bytes':target.stat().st_size,'sha256':digest,'files':len(manifest['files'])},indent=2))
