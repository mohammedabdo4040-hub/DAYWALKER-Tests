import json,pathlib,zipfile,hashlib,os,html,base64
root=pathlib.Path.cwd();out=root/'artifacts';dist=root/'node_modules/electron/dist'
identity=json.loads((out/'release-identity.json').read_text())
names=['native-focus-results.json','release-checks.json','variety-edge.json','variety-unit.json','quarter-unit.json','quarter-ui.json']
reports={n:json.loads((out/n).read_text(encoding='utf-8')) for n in names}
for name,r in reports.items():
 assert r['checks'] and not r.get('errors') and not r.get('console') and all(x['passed'] for x in r['checks']),name+' failed'
for name,expected in identity['files'].items():
 assert hashlib.sha256((dist/'resources/app'/name).read_bytes()).hexdigest()==expected,name+' differs from tested release'
assert identity['version']=='5.22.0'
assert b'qa-passive-focus-observer' not in (dist/'resources/app/index.html').read_bytes()
assert hashlib.sha256((dist/'DAYWALKER.exe').read_bytes()).hexdigest()=='44f7f75e8a99c07e323029854f7d2b20bfbf2e21e80ff754c17cb06beb7b45a2'
excluded={'Data','Prints','Backup','Profile','Downloads','default_app.asar','electron.exe','version'}
files=[p for p in dist.rglob('*') if p.is_file() and not any(x in excluded or x.startswith('.') for x in p.relative_to(dist).parts)]
for p in files:assert p.suffix.lower() not in {'.sqlite','.sqlite-wal','.sqlite-shm','.log'},str(p)
readme='DAYWALKER 5.22.0 — النسخة الكاملة\nفك الضغط في مجلد جديد وشغّل DAYWALKER.exe.\nالحزمة نظيفة دون بيانات محفوظة. للاحتفاظ ببياناتك: أغلق البرنامج القديم واحتفظ بنسخة احتياطية من مجلد Data، ثم انسخه كاملًا بجوار البرنامج في المجلد الجديد.\nالإصلاحات: تحديث سعة الأرقام إلى المتوقع × 2، معاينة مباشرة قبل الحفظ، حماية الفواتير والسندات والأرباع المستخدمة، ضبط زر تحديث البيانات وأقسام الإعدادات المتقدمة، تكبير نص تبويبات الشركات وتوسيطه.\nمثال: المتوقع 2000 والبداية 18500 يعطيان سعة 4000 ونهاية 22499. الحفظ يراجع التعارضات؛ المعاينة لا تحفظ شيئًا.\nلم تتغير خوارزمية المولد أو قواعد تنوعه أو معادلاته أو قوالب الطباعة.\nافتح QA_SUMMARY_AR.html للتقرير والصور وحدود الفحص.\n'
manifest={'version':'5.22.0','testedCommit':os.environ.get('GITHUB_SHA'),'files':{str(p.relative_to(dist)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},'checks':{n:len(r['checks']) for n,r in reports.items()},'protected':identity['unchanged']}
checks=reports['release-checks.json'];baseline=json.loads((out/'variety-baseline.json').read_text(encoding='utf-8'))
old={x['name'].replace('baseline-eight-',''):x['evidence']['generationMs'] for x in baseline['checks']}
speed=''.join('<tr><td>'+html.escape(x['name'].replace('eight-invoice-generation-',''))+'</td><td>'+str(old[x['name'].replace('eight-invoice-generation-','')])+'</td><td>'+str(x['evidence']['generationMs'])+'</td><td>'+str(x['evidence']['crossVariety']['changed'])+'/'+str(x['evidence']['crossVariety']['compared'])+'</td></tr>' for x in checks['checks'] if x['name'].startswith('eight-invoice-generation-'))
photos=''.join('<figure><img src="data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()+'"><figcaption>'+html.escape(p.stem)+'</figcaption></figure>' for p in sorted(out.glob('*.png')) if p.name in ['quarter-preview-binkhamash.png','quarter-saved-binkhamash.png','quarter-ui-menu-1500-1.25.png','quarter-ui-settings-top-1500-1.25.png','quarter-ui-settings-bottom-1500-1.25.png','company-tabs-kh.png','company-tabs-du.png','company-tabs-hail.png'])
details=''.join('<tr><td>'+html.escape(name)+'</td><td dir="ltr">'+html.escape(x['name'])+'</td><td>نجح</td><td>'+str(x.get('ms','—'))+'</td></tr>' for name,r in reports.items() for x in r['checks'])
qa_html='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER 5.22.0</title><style>body{font:16px/1.9 Tahoma,Arial;max-width:1050px;margin:35px auto;padding:20px;color:#12313f;background:#f5f8fa}h1,h2{color:#176e69}table{border-collapse:collapse;width:100%;background:white}td,th{border:1px solid #ccd9df;padding:9px;overflow-wrap:anywhere}img{width:100%;border:1px solid #ccd9df}figure{margin:24px 0}code{direction:ltr;display:inline-block}</style><h1>DAYWALKER 5.22.0 — تقرير الفحص</h1>'''
qa_html+='<p>اجتازت النسخة '+str(sum(manifest['checks'].values()))+' تحققًا. تشمل تشغيلًا فعليًا على ويندوز بالماوس ولوحة المفاتيح، واختبارات للمولد والتخزين والواجهة، واختبارات منطقية للمقارنة. ملفات الحزمة تطابق الملفات المختبرة بالبصمة، مع استبعاد بيانات الاختبار.</p>'
qa_html+='<h2>الإصلاحات</h2><p>العدد المتوقع 2000 مع بداية 18500 يعطي سعة 4000 ونهاية 22499. كان البرنامج يحتفظ بالسعة الأكبر السابقة حتى عند خفض التوقع؛ أُزيل هذا القيد مع الإبقاء على حماية المستندات. تتحدث السعة والنهاية مباشرة بمعاينة غير محفوظة. الحفظ يحدّث الأرباع التالية من أساس 2026 Q3، ويُرفض إذا استبعد رقمًا محفوظًا أو حرّك ربعًا لاحقًا مستخدمًا.</p><p>زر تحديث البيانات أصبح بعرض مناسب للنص. صفوف الإعدادات تحتفظ بارتفاع المحتوى مع تمرير النافذة. نص تبويبات الفاتورة والأصناف والعملاء أوضح ومتمركز للشركات الثلاث. التعديل داخل القواعد الحالية دون إضافة ملف تجاوزات.</p>'
qa_html+='<h2>ما اختُبر</h2><p>إعادة إنتاج المشكلة على 5.21.9 قبل الإصلاح؛ خفض وزيادة السعة، الشركات الثلاث، معاينة دون كتابة، حفظ وإعادة تشغيل، ترحيل الأرباع والسنة التالية، منع التعارض مع فاتورة أو سند يدوي أو ربع مستخدم، رفض المدخلات غير الصالحة. فُحصت الواجهة عند عرض 1100 و1500 وبنسبة تكبير 100٪ و125٪، مع فتح وإغلاق جميع أقسام الإعدادات وفحص حدود الحقول. تم تشغيل اختبارات التنوع والمولد والأرشيف والعدادات واستجابة القوائم الأصلية على ويندوز.</p>'
qa_html+='<h2>المولد والطباعة</h2><p>كود المولد الكامل والعمال والحسابات وتخصيص أرقام الفواتير وتواريخها محفوظ حرفيًا مقارنة بالنسخة السابقة. منطق الطباعة لم يتغير؛ تغيّر فقط رقم الإصدار المعلن داخله. التغيير الحسابي محصور في إعداد سعة خطة الربع. بقي التنوع المتوسط كما هو.</p><h2>حدود التقرير</h2><p>تشغيل فعلي على Windows 2022 ببيانات اختبار مستقلة؛ لا تُقرأ بيانات جهاز العميل. النتائج تخص الحالات المذكورة ولا تضمن جميع الأجهزة والبيانات. لم تُختبر طابعة ورقية فعلية.</p>'+photos+'<h2>النتائج التفصيلية</h2><table><tr><th>مجموعة الفحص</th><th>التحقق</th><th>النتيجة</th><th>المدة ms</th></tr>'+details+'</table></html>'
(out/'QA_SUMMARY_AR.html').write_text(qa_html,encoding='utf-8')
zip_path=out/'DAYWALKER_5.22.0_Full.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'DAYWALKER/'+str(p.relative_to(dist)).replace('\\','/'))
 z.writestr('DAYWALKER/START_HERE_AR.txt',readme)
 z.writestr('DAYWALKER/QA_SUMMARY_AR.html',qa_html)
 z.writestr('DAYWALKER/RELEASE.json',json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'package-verification.json').write_text(json.dumps({'file':zip_path.name,'bytes':zip_path.stat().st_size,'sha256':hashlib.sha256(zip_path.read_bytes()).hexdigest(),'manifest':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
print('Packaged verified clean complete release:',zip_path.stat().st_size,'bytes')

