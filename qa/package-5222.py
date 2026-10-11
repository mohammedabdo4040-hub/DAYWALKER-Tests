import json,pathlib,zipfile,hashlib,os,html
out=pathlib.Path('artifacts');dist=pathlib.Path('node_modules/electron/dist');identity=json.loads((out/'release-identity.json').read_text())
names=['release-checks.json','print-folders-ui.json','print-names-unit.json','print-names-windows.json']
reports={n:json.loads((out/n).read_text(encoding='utf-8')) for n in names}
for n,r in reports.items():assert r['checks'] and all(x['passed'] for x in r['checks']) and not r.get('errors') and not r.get('console'),n
for n,h in identity['files'].items():assert hashlib.sha256((dist/'resources/app'/n).read_bytes()).hexdigest()==h,n
assert identity['version']=='5.22.2'
assert b'qa-passive-focus-observer' not in (dist/'resources/app/index.html').read_bytes()
assert hashlib.sha256((dist/'DAYWALKER.exe').read_bytes()).hexdigest()=='44f7f75e8a99c07e323029854f7d2b20bfbf2e21e80ff754c17cb06beb7b45a2'
excluded={'Data','Prints','Backup','Profile','Downloads','default_app.asar','electron.exe','version'}
files=[p for p in dist.rglob('*') if p.is_file() and not any(x in excluded or x.startswith('.') for x in p.relative_to(dist).parts)]
for p in files:assert p.suffix.lower() not in {'.sqlite','.sqlite-wal','.sqlite-shm','.log'}
manifest={'version':'5.22.2','testedCommit':os.environ.get('GITHUB_SHA'),'files':{str(p.relative_to(dist)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},'checks':{n:len(r['checks']) for n,r in reports.items()},'changedFiles':identity['changedFiles']}
readme='''DAYWALKER 5.22.2 — النسخة الكاملة
فك الضغط في مجلد جديد وشغّل DAYWALKER.exe. النسخة دون بيانات محفوظة.
للاحتفاظ ببياناتك: أغلق النسخة القديمة وخذ نسخة احتياطية ثم انسخ Data كاملًا بجوار البرنامج الجديد. انسخ Prints أيضًا للاحتفاظ بالطباعة السابقة.
الفاتورة المفردة: اسم العميل - رقم الفاتورة.pdf
مجموعة أو عدة مجموعات من شركة واحدة أو أكثر: اسم العميل - YYYY-MM-DD.pdf
السند المفرد يتبع رقم السند، ومجموعة السندات تتبع تاريخ يوم الطباعة.
التاريخ بتوقيت السعودية. الحفظ داخل Prints / اسم العميل / تاريخ يوم الطباعة.
إذا تكرر الاسم، يضاف -2 ثم -3 لحماية الملفات السابقة. لا اسم شركة أو نوع مستند أو وقت ضمن الاسم.
لم تتغير وظيفة المولد أو تنوعه أو خطط الأرباع أو قوالب الطباعة. لا يعاد تسمية ملفاتك القديمة تلقائيًا.
افتح QA_SUMMARY_AR.html لنتائج الفحص.
'''
details=''.join('<tr><td>'+html.escape(n)+'</td><td dir="ltr">'+html.escape(x['name'])+'</td><td>نجح</td></tr>' for n,r in reports.items() for x in r['checks'])
examples=''.join('<tr><td dir="ltr">'+html.escape(x['name'])+'</td><td dir="ltr">'+'<br>'.join(html.escape(f.replace('\\','/')) for f in x['evidence'])+'</td></tr>' for x in reports['print-names-windows.json']['checks'])
qa='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER 5.22.2</title><style>body{font:16px/1.9 Tahoma,Arial;max-width:1080px;margin:30px auto;padding:20px;background:#f5f8fa;color:#143443}h1,h2{color:#146d68}table{border-collapse:collapse;width:100%;background:white}td,th{border:1px solid #c9d9df;padding:10px;overflow-wrap:anywhere}code{direction:ltr;display:inline-block}</style><h1>DAYWALKER 5.22.2 — تسمية ملفات الطباعة</h1>'''
qa+='<p>اكتمل '+str(sum(manifest['checks'].values()))+' تحققًا لهذا التعديل، تشمل توليد المجموعات وحفظها، والتعامل مع نافذة الطباعة على ويندوز، وإنتاج PDF وفحص أسمائه الفعلية. الاختبارات مركزة على التسمية والمسارات ووظائفها المرتبطة؛ ليست إعادة لجميع اختبارات الإصدار السابق.</p><h2>القاعدة المطلوبة</h2><table><tr><th>الحالة</th><th>الاسم</th></tr><tr><td>فاتورة مفردة</td><td>اسم العميل - رقم الفاتورة.pdf</td></tr><tr><td>مجموعة، أو عدة مجموعات من شركة واحدة أو أكثر</td><td>اسم العميل - تاريخ يوم الطباعة.pdf</td></tr><tr><td>سند مفرد / مجموعة سندات</td><td>اسم العميل - رقم السند / تاريخ يوم الطباعة.pdf</td></tr></table><p>التاريخ كامل مثل 2026-10-11 وبتوقيت السعودية. الأسماء لا تتضمن الشركة أو نوع المستند أو الوقت. يضاف -2 ثم -3 فقط عند تكرر الاسم. مجلد الحفظ كما هو: Prints / اسم العميل / يوم الطباعة.</p><h2>نطاق التغيير</h2><p>التعديل داخل دالة اسم الملف فقط، مع حذف التسميات التي لم تعد مستخدمة وتحديث رقم إصدار الحزمة. ملف الواجهة الكامل والمولد والعمال وخطط الأرباع وقوالب الطباعة وباقي ملفات التطبيق تطابق الإصدار 5.22.1 حرفيًا. لم تستخدم طابعة ورقية فعلية؛ إنتاج ملفات PDF والحفظ على ويندوز فعليان.</p><h2>أسماء الملفات المحفوظة على ويندوز</h2><table><tr><th>التحقق</th><th>المسار الفعلي</th></tr>'+examples+'</table><h2>النسخة المختبرة</h2><p><code>'+str(manifest['testedCommit'])+'</code></p><h2>النتائج التفصيلية</h2><table><tr><th>المجموعة</th><th>التحقق</th><th>النتيجة</th></tr>'+details+'</table></html>'
(out/'QA_SUMMARY_AR.html').write_text(qa,encoding='utf-8')
target=out/'DAYWALKER_5.22.2_Full.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'DAYWALKER/'+str(p.relative_to(dist)).replace('\\','/'))
 z.writestr('DAYWALKER/START_HERE_AR.txt',readme);z.writestr('DAYWALKER/QA_SUMMARY_AR.html',qa);z.writestr('DAYWALKER/RELEASE.json',json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'package-verification.json').write_text(json.dumps({'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'bytes':target.stat().st_size,'manifest':manifest},indent=2),encoding='utf-8')
print('Packaged tested clean 5.22.2:',target.stat().st_size,'bytes')
