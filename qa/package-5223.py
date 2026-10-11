import json,pathlib,zipfile,hashlib,os,html
out=pathlib.Path('artifacts');dist=pathlib.Path('node_modules/electron/dist');identity=json.loads((out/'release-identity.json').read_text())
names=['release-checks.json','print-folders-ui.json','print-names-unit.json','print-names-windows.json','menu-layout-windows.json']
reports={n:json.loads((out/n).read_text(encoding='utf-8')) for n in names}
for n,r in reports.items():assert r['checks'] and all(x['passed'] for x in r['checks']) and not r.get('errors') and not r.get('console'),n
for n,h in identity['files'].items():assert hashlib.sha256((dist/'resources/app'/n).read_bytes()).hexdigest()==h,n
assert identity['version']=='5.22.3'
assert b'qa-passive-focus-observer' not in (dist/'resources/app/index.html').read_bytes()
assert hashlib.sha256((dist/'DAYWALKER.exe').read_bytes()).hexdigest()=='44f7f75e8a99c07e323029854f7d2b20bfbf2e21e80ff754c17cb06beb7b45a2'
excluded={'Data','Prints','Backup','Profile','Downloads','default_app.asar','electron.exe','version'}
files=[p for p in dist.rglob('*') if p.is_file() and not any(x in excluded or x.startswith('.') for x in p.relative_to(dist).parts)]
for p in files:assert p.suffix.lower() not in {'.sqlite','.sqlite-wal','.sqlite-shm','.log'}
manifest={'version':'5.22.3','testedCommit':os.environ.get('GITHUB_SHA'),'files':{str(p.relative_to(dist)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},'checks':{n:len(r['checks']) for n,r in reports.items()},'changedFiles':identity['changedFiles']}
readme="""DAYWALKER 5.22.3 — النسخة الكاملة
فك الضغط في مجلد جديد وشغّل DAYWALKER.exe. النسخة دون بيانات محفوظة.
للاحتفاظ ببياناتك: أغلق النسخة القديمة وخذ نسخة احتياطية ثم انسخ Data كاملًا بجوار البرنامج الجديد. انسخ Prints أيضًا للاحتفاظ بالطباعة السابقة.
توحيد تبويبات الشركات، ترتيب شريط المولد، وتجميع مرشحات الأرشيف.
لم تتغير حسابات المولد أو تنوعه أو الترقيم أو قوالب المستندات أو تسمية ملفات الطباعة.
افتح QA_SUMMARY_AR.html لمشاهدة الصور ونتائج الفحص على ويندوز.
"""
import base64
checks=''.join('<tr><td>'+html.escape(n)+'</td><td dir="ltr">'+html.escape(x['name'])+'</td><td>نجح</td></tr>' for n,r in reports.items() for x in r['checks'])
labels={'kh':'تبويبات بن خماش','du':'تبويبات درر مساغ','hail':'تبويبات بيت هايل','batch':'شريط أدوات المولد','archive':'أقسام الأرشيف'}
images=''
for theme,width in [('dark',1500),('light',1100)]:
 for key,label in labels.items():
  image=out/('menus-'+key+'-'+theme+'-'+str(width)+'.png')
  assert image.is_file(),image
  images+='<figure><figcaption>'+label+' — '+('ليلي' if theme=='dark' else 'نهاري')+' — '+str(width)+'</figcaption><img src="data:image/png;base64,'+base64.b64encode(image.read_bytes()).decode()+'"></figure>'
qa='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER 5.22.3</title><style>body{font:16px/1.9 Tahoma,Arial;max-width:1200px;margin:30px auto;padding:20px;background:#f5f8fa;color:#143443}h1,h2{color:#146d68}table{border-collapse:collapse;width:100%;background:white}td,th{border:1px solid #c9d9df;padding:10px;overflow-wrap:anywhere}figure{margin:24px 0;background:white;padding:12px;border:1px solid #c9d9df;border-radius:12px}img{width:100%;height:auto}figcaption{font-weight:bold;margin-bottom:10px}</style><h1>DAYWALKER 5.22.3 — تنظيم القوائم</h1>'
qa+='<p>تم توحيد تبويبات الشركات بحيث تستخدم الأزرار الظاهرة المساحة بالتساوي، وتوسيط النصوص وإظهار الاختيار النشط بوضوح. أزرار المولد متساوية الارتفاع والمسافات، مع زر واضح لمجموعة جديدة. فلاتر الأرشيف موزعة إلى نطاق المستندات، فترة الإصدار، وترتيب النتائج.</p>'
qa+='<p>نجح '+str(sum(manifest['checks'].values()))+' تحققًا على ويندوز. شمل الفحص المظهر الليلي والنهاري بعرض 1100 و1500، والنقر على تبويبات الشركات وأدوات المولد ومرشحات الأرشيف، وتوليد المجموعات وحفظ PDF والتحقق من أسمائه. الصور التالية التُقطت من التطبيق أثناء الاختبار ببيانات تجريبية.</p>'
qa+='<p>التغييرات داخل تنسيق القوائم وترتيب عناصرها في الكود الحالي؛ مصادر قوالب الشركات والمولد وحساباته وخطط الترقيم والطباعة بقيت مطابقة للإصدار السابق. هذا فحص مركز للتعديل والمسارات المرتبطة، وليس ضمانًا لغياب كل مشكلة في جميع ظروف التشغيل. لم تستخدم طابعة ورقية فعلية.</p><h2>الصور</h2>'+images
qa+='<h2>النتائج</h2><table><tr><th>الفحص</th><th>الحالة</th><th>النتيجة</th></tr>'+checks+'</table><p dir="ltr">Tested commit: '+str(manifest['testedCommit'])+'</p></html>'
(out/'QA_SUMMARY_AR.html').write_text(qa,encoding='utf-8')
target=out/'DAYWALKER_5.22.3_Full.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'DAYWALKER/'+str(p.relative_to(dist)).replace('\\','/'))
 z.writestr('DAYWALKER/START_HERE_AR.txt',readme);z.writestr('DAYWALKER/QA_SUMMARY_AR.html',qa);z.writestr('DAYWALKER/RELEASE.json',json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'package-verification.json').write_text(json.dumps({'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'bytes':target.stat().st_size,'manifest':manifest},indent=2),encoding='utf-8')
print('Packaged tested clean 5.22.3:',target.stat().st_size,'bytes')
