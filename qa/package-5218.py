import json,pathlib,zipfile,hashlib,os,html,base64
root=pathlib.Path.cwd();out=root/'artifacts';dist=root/'node_modules/electron/dist'
identity=json.loads((out/'release-identity.json').read_text())
for name in ['native-focus-results.json','release-checks.json']:
 r=json.loads((out/name).read_text(encoding='utf-8'))
 assert r['checks'] and not r.get('errors') and all(x['passed'] for x in r['checks']),name+' failed'
for name,expected in identity['files'].items():
 assert hashlib.sha256((dist/'resources/app'/name).read_bytes()).hexdigest()==expected,name+' differs from tested release'
assert b'qa-passive-focus-observer' not in (dist/'resources/app/index.html').read_bytes()
assert hashlib.sha256((dist/'DAYWALKER.exe').read_bytes()).hexdigest()=='44f7f75e8a99c07e323029854f7d2b20bfbf2e21e80ff754c17cb06beb7b45a2'
excluded={'Data','Prints','Backup','Profile','Downloads','default_app.asar','electron.exe','version'}
files=[p for p in dist.rglob('*') if p.is_file() and not any(x in excluded or x.startswith('.') for x in p.relative_to(dist).parts)]
for p in files:assert p.suffix.lower() not in {'.sqlite','.sqlite-wal','.sqlite-shm','.log'},str(p)
readme='''DAYWALKER 5.21.8 — النسخة الكاملة\n\nفك الضغط في مجلد جديد ثم شغّل DAYWALKER.exe.\nلا تشغّل البرنامج من داخل ملف ZIP. الحزمة نظيفة، دون بيانات اختبار أو بيانات عملاء.\nللاحتفاظ ببياناتك: أغلق النسخة القديمة واحتفظ بنسخة احتياطية من مجلد Data؛ انسخه كاملًا بجوار DAYWALKER.exe في المجلد الجديد قبل تشغيله.\n\nالتغييرات: إصلاح فقدان استجابة القوائم بعد رسائل التأكيد، تأكيد الإغلاق، عدّادات الأصناف والعملاء، ترتيب مجموعات الأرشيف.\nخوارزمية المولد وترتيب الطباعة لم يتغيرا في هذا الإصدار.\n'''
zip_path=out/'DAYWALKER_5.21.8_Full.zip'
manifest={'version':'5.21.8','testedCommit':os.environ.get('GITHUB_SHA'),'files':{str(p.relative_to(dist)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},'checks':{n:len(json.loads((out/n).read_text())['checks']) for n in ['native-focus-results.json','release-checks.json']}}
native=json.loads((out/'native-focus-results.json').read_text(encoding='utf-8'));checks=json.loads((out/'release-checks.json').read_text(encoding='utf-8'))
comparisons=''.join('<tr><td>'+html.escape(' / '.join(c['companies']))+'</td><td>'+('متطابقة' if c['sameDates'] else 'مختلفة')+'</td><td>'+('متطابقة' if c['sameCompositions'] else 'مختلفة')+'</td></tr>' for c in checks['comparisons'])
photos=''.join('<figure><img src="data:image/png;base64,'+base64.b64encode((out/n).read_bytes()).decode()+'"><figcaption>'+html.escape(label)+'</figcaption></figure>' for n,label in [('16-window-close-confirm.png','رسالة تأكيد الإغلاق على ويندوز'),('archive-groups-full.png','المجموعات في الأرشيف الموحد'),('archive-selected-group.png','عرض فواتير مجموعة واحدة')] if (out/n).exists())
qa_html='<html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER 5.21.8</title><style>body{font:16px/1.9 Tahoma,Arial;max-width:1000px;margin:35px auto;padding:20px;color:#12313f;background:#f5f8fa}h1,h2{color:#176e69}table{border-collapse:collapse;width:100%;background:white}td,th{border:1px solid #ccd9df;padding:10px}img{width:100%;border:1px solid #ccd9df}figure{margin:24px 0}code{direction:ltr;display:inline-block}</style><h1>DAYWALKER 5.21.8 — نتيجة فحص الإصدار</h1><p>اجتازت النسخة '+str(len(native['checks'])+len(checks['checks']))+' تحققًا على ويندوز. الحزمة المرفقة هي نفس ملفات التطبيق التي اجتازت الفحص، دون بيانات الاختبار.</p><ul><li>عادت استجابة القوائم بعد رسائل التأكيد في السيناريو الذي أعاد إنتاج العطل سابقًا.</li><li>زر الإغلاق يعرض موافق / لا. إلغاء الإغلاق يبقي الإدخال والتوليد والتخزين يعملون.</li><li>عدادا الأصناف والعملاء يتحدثان عند الإضافة والحذف؛ العميل المشترك يحتسب مرة واحدة.</li><li>مجموعات الأرشيف ظاهرة مع البحث والتصفية والتنقل للفواتير والسندات.</li><li>كود التوليد والعمال وترتيب الطباعة محفوظ دون تغيير.</li></ul><h2>مقارنة المولد بين الشركات</h2><p>اختبار بيانات صناعية: 8 فواتير، مبلغ 100000 قبل الضريبة، 2 إلى 4 أصناف، الفترة من يوليو إلى سبتمبر 2026. نُقلت نفس الإعدادات والبذرة بين الشركات، مع حفظ كل مجموعة قبل الانتقال.</p><table><tr><th>الشركتان</th><th>التواريخ</th><th>تركيبات الأصناف</th></tr>'+comparisons+'</table><p>تطابق الإعدادات لا يضمن اختلاف المجموعات. البذرة تنتقل مع الإعدادات وذاكرة التكرار تخص كل شركة. زر مجموعة جديدة يغيّر البذرة، لكن اختلافها لا يمنع تقاطع بعض الأصناف أو الأيام. لم يُضف في هذا الإصدار منع تكرار شامل بين الشركات.</p><h2>حدود الفحص</h2><p>تم التشغيل الفعلي على ويندوز مع الماوس ولوحة المفاتيح، وفحص وظائف الإصدار آليًا ببيانات صناعية. هذا لا يعني ضمان خلو كل حالات البرنامج أو قواعد البيانات الفعلية من الأخطاء. لم تُختبر طابعة ورقية فعلية.</p>'+photos+'</html>'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'DAYWALKER/'+str(p.relative_to(dist)).replace('\\','/'))
 z.writestr('DAYWALKER/START_HERE_AR.txt',readme)
 z.writestr('DAYWALKER/QA_SUMMARY_AR.html',qa_html)
 z.writestr('DAYWALKER/RELEASE.json',json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'package-verification.json').write_text(json.dumps({'file':zip_path.name,'bytes':zip_path.stat().st_size,'sha256':hashlib.sha256(zip_path.read_bytes()).hexdigest(),'manifest':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
print('Packaged verified clean complete release:',zip_path.stat().st_size,'bytes')
