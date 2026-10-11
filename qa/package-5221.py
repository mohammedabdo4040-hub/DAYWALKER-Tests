import json,pathlib,zipfile,hashlib,os,html,base64
root=pathlib.Path.cwd();out=root/'artifacts';dist=root/'node_modules/electron/dist'
identity=json.loads((out/'release-identity.json').read_text())
names=['native-focus-results.json','release-checks.json','variety-edge.json','variety-unit.json','quarter-unit.json','quarter-ui.json','print-folders-unit.json','print-folders-ui.json']
reports={n:json.loads((out/n).read_text(encoding='utf-8')) for n in names}
for name,r in reports.items():
 assert r['checks'] and not r.get('errors') and not r.get('console') and all(x['passed'] for x in r['checks']),name+' failed'
for name,expected in identity['files'].items():assert hashlib.sha256((dist/'resources/app'/name).read_bytes()).hexdigest()==expected,name+' changed after testing'
assert identity['version']=='5.22.1'
assert b'qa-passive-focus-observer' not in (dist/'resources/app/index.html').read_bytes()
assert hashlib.sha256((dist/'DAYWALKER.exe').read_bytes()).hexdigest()=='44f7f75e8a99c07e323029854f7d2b20bfbf2e21e80ff754c17cb06beb7b45a2'
excluded={'Data','Prints','Backup','Profile','Downloads','default_app.asar','electron.exe','version'}
files=[p for p in dist.rglob('*') if p.is_file() and not any(x in excluded or x.startswith('.') for x in p.relative_to(dist).parts)]
for p in files:assert p.suffix.lower() not in {'.sqlite','.sqlite-wal','.sqlite-shm','.log'}
manifest={'version':'5.22.1','testedCommit':os.environ.get('GITHUB_SHA'),'files':{str(p.relative_to(dist)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},'checks':{n:len(r['checks']) for n,r in reports.items()},'protected':identity['unchanged']}
readme='''DAYWALKER 5.22.1 — النسخة الكاملة
فك الضغط في مجلد جديد وشغّل DAYWALKER.exe. الحزمة دون بيانات محفوظة.
للاحتفاظ ببياناتك: أغلق النسخة القديمة واحتفظ بنسخة احتياطية، ثم انسخ مجلد Data كاملًا بجوار البرنامج الجديد. انسخ Prints أيضًا إذا أردت جمع ملفاتك القديمة؛ لا يعاد ترتيب الملفات القديمة تلقائيًا.
الحفظ الجديد: Prints / اسم العميل / YYYY-MM-DD / ملفات PDF.
التاريخ هو يوم تنفيذ الطباعة بتوقيت السعودية وليس تاريخ الفاتورة أو السند.
إنشاء العميل ينشئ مجلده بعد نجاح حفظه. طباعة الفواتير والسندات في اليوم نفسه تحفظهما داخل مجلد واحد. تعدد العملاء ينتج ملفًا لكل عميل مع الحفاظ على ترتيب صفحاته. إعادة الطباعة تحفظ ملفًا جديدًا.
الحفظ تلقائي من نافذة الطباعة دون اختيار مسار. الطباعة الورقية تحفظ نسخة PDF أيضًا.
لم تتغير خوارزمية المولد أو التنوع المتوسط أو خطط الأرباع أو قوالب الفواتير والسندات.
النسخة تتضمن إصلاح السعة السابق. للبيانات القديمة افتح ربع الأساس الثالث 2026 واحفظ العدد المتوقع مجددًا لتطبيق السعة المصححة.
افتح QA_SUMMARY_AR.html للتقرير المصور وحدود الفحص.
'''
details=''.join('<tr><td>'+html.escape(name)+'</td><td dir="ltr">'+html.escape(x['name'])+'</td><td>نجح</td></tr>' for name,r in reports.items() for x in r['checks'])
images=['print-folders-invoices.png','print-folders-vouchers.png','print-folders-mixed.png','print-folders-selected-pages.png','quarter-saved-binkhamash.png','company-tabs-hail.png']
photos=''.join('<figure><img src="data:image/png;base64,'+base64.b64encode((out/n).read_bytes()).decode()+'"><figcaption>'+html.escape(n)+'</figcaption></figure>' for n in images)
qa='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER 5.22.1 — تقرير الفحص</title><style>body{font:16px/1.9 Tahoma,Arial;max-width:1050px;margin:35px auto;padding:20px;color:#12313f;background:#f5f8fa}h1,h2{color:#176e69}table{border-collapse:collapse;width:100%;background:white}td,th{border:1px solid #ccd9df;padding:9px;overflow-wrap:anywhere}img{width:100%;border:1px solid #ccd9df}figure{margin:24px 0}code{direction:ltr;display:inline-block}</style><h1>DAYWALKER 5.22.1 — تقرير الفحص</h1>'''
qa+='<p>نجح '+str(sum(manifest['checks'].values()))+' تحققًا على النسخة الحالية، تشمل تشغيلًا فعليًا على ويندوز وإنتاج ملفات PDF وحفظها، واختبارات منطقية مستقلة.</p><h2>التنظيم الجديد</h2><p><code>DAYWALKER / Prints / اسم العميل / 2026-10-11 / PDF</code></p><p>الفواتير والسندات في مجلد يوم الطباعة نفسه بتوقيت السعودية. في اليوم التالي يُنشأ مجلد جديد داخل العميل نفسه. لا يؤثر تاريخ المستند القديم على مكان الحفظ. يتكون اسم الملف من الشركة والنوع والأرقام ووقت العملية، وتمنع الكتابة الحصرية استبدال أي ملف سابق.</p><p>ينشأ مجلد العميل بعد نجاح حفظ بياناته. تبقى المجلدات السابقة عند حذف العميل أو تغيير اسمه لحماية الملفات القديمة. تُعالج رموز أسماء ويندوز غير المسموحة دون دمج أسماء مختلفة بعد التنظيف.</p><p>عند طباعة عدة عملاء، يحفظ لكل عميل ملف يحتوي صفحاته فقط، مع احترام نطاق الصفحات وترتيب المجموعات. تستمر المعاينة والطباعة الورقية بالترتيب المجمّع. الحفظ تلقائي دون نافذة اختيار مسار. الملفات القديمة لا تُنقل تلقائيًا.</p>'
qa+='<h2>ما اختُبر</h2><p>إضافة عميل وحفظ مجلده، فواتير مولدة وسندات للشركات الثلاث داخل مجلد عميل واحد، طباعة فردية وإعادة الطباعة دون تغيير الملف السابق، عميلان وصفحات متداخلة، نطاق صفحات ومقاس A5، إلغاء العملية، واتساق مسار الفحص مع الطباعة العادية. اختُبرت حدود منتصف الليل بتوقيت الرياض وتغير السنة وأسماء ويندوز والمعاملة الملغاة ومنع الحفظ المختلط.</p><h2>حماية السلوك السابق</h2><p>كود المولد والعمال وقواعد الأرباع محفوظ دون تغيير؛ أُعيدت اختبارات التنوع والحسابات والسعة والأرشيف والعدادات واستجابة قوائم ويندوز. قوالب الفواتير والسندات لم تتغير؛ التعديل في تنظيم ملفات الطباعة وبيانات ربط الصفحات بالعملاء.</p><h2>حدود الفحص</h2><p>الاختبار على Windows 2022 ببيانات مستقلة. ملفات PDF أُنتجت فعلًا، ولم تستخدم طابعة ورقية فعلية. لا تضمن النتائج جميع الطابعات أو أجهزة العملاء. يرفض الحفظ المتعدد إذا تعذرت مطابقة الصفحات بدل وضع صفحات عميل في مجلد عميل آخر.</p><h2>النسخة المختبرة</h2><p><code>'+str(manifest['testedCommit'])+'</code></p>'+photos+'<h2>النتائج التفصيلية</h2><table><tr><th>المجموعة</th><th>التحقق</th><th>النتيجة</th></tr>'+details+'</table></html>'
(out/'QA_SUMMARY_AR.html').write_text(qa,encoding='utf-8')
target=out/'DAYWALKER_5.22.1_Full.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'DAYWALKER/'+str(p.relative_to(dist)).replace('\\','/'))
 z.writestr('DAYWALKER/START_HERE_AR.txt',readme);z.writestr('DAYWALKER/QA_SUMMARY_AR.html',qa);z.writestr('DAYWALKER/RELEASE.json',json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'package-verification.json').write_text(json.dumps({'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'bytes':target.stat().st_size,'manifest':manifest},indent=2),encoding='utf-8')
print('Packaged tested clean 5.22.1:',target.stat().st_size,'bytes')
