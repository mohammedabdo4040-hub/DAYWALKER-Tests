import json,pathlib,zipfile,hashlib,os,html,base64
root=pathlib.Path.cwd();out=root/'artifacts';dist=root/'node_modules/electron/dist'
identity=json.loads((out/'release-identity.json').read_text())
names=['native-focus-results.json','release-checks.json','variety-edge.json','variety-unit.json']
reports={n:json.loads((out/n).read_text(encoding='utf-8')) for n in names}
for name,r in reports.items():
 assert r['checks'] and not r.get('errors') and not r.get('console') and all(x['passed'] for x in r['checks']),name+' failed'
for name,expected in identity['files'].items():
 assert hashlib.sha256((dist/'resources/app'/name).read_bytes()).hexdigest()==expected,name+' differs from tested release'
assert identity['version']=='5.21.9'
assert b'qa-passive-focus-observer' not in (dist/'resources/app/index.html').read_bytes()
assert hashlib.sha256((dist/'DAYWALKER.exe').read_bytes()).hexdigest()=='44f7f75e8a99c07e323029854f7d2b20bfbf2e21e80ff754c17cb06beb7b45a2'
excluded={'Data','Prints','Backup','Profile','Downloads','default_app.asar','electron.exe','version'}
files=[p for p in dist.rglob('*') if p.is_file() and not any(x in excluded or x.startswith('.') for x in p.relative_to(dist).parts)]
for p in files:assert p.suffix.lower() not in {'.sqlite','.sqlite-wal','.sqlite-shm','.log'},str(p)
readme='''DAYWALKER 5.21.9 — النسخة الكاملة

فك الضغط في مجلد جديد ثم شغّل DAYWALKER.exe. لا تشغّله من داخل ZIP.
الحزمة نظيفة، دون بيانات اختبار أو عملاء أو خطط أرباع محفوظة.
للاحتفاظ ببياناتك: أغلق النسخة القديمة واحتفظ بنسخة احتياطية من مجلد Data؛ انسخه كاملًا بجوار DAYWALKER.exe في المجلد الجديد قبل تشغيله.

التعديل الجديد: اختلاف متوسط بين مجموعات الشركات. تظل إعدادات العميل والمبلغ والفترة والأصناف كما اخترتها، مع بداية عشوائية جديدة لكل توليد. يكفي اختلاف صنف أو عدد البنود، والتواريخ المشتركة مسموحة. المقارنة مع آخر مجموعة بنفس عدد الفواتير في شركة أخرى. لا يوجد منع دائم للأصناف.
المحاولات داخل الميزانية السابقة؛ بعد أول حل صالح تُجرّب محاولة إضافية واحدة فقط عند الحاجة. التشابه الجزئي مسموح، لكن نسخ المجموعة كاملة يُرفض برسالة واضحة. إذا كانت اختياراتك لا تسمح بأي اختلاف، وسّع الأصناف أو نطاق عدد البنود بنفسك.
قواعد الحساب والأسعار والكميات، العمال، التواريخ وترقيم الأرباع، القوالب والطباعة لم تتغير. إصلاحات الاستجابة والإغلاق والعدادات والأرشيف من 5.21.8 موجودة.
افتح QA_SUMMARY_AR.html للتقرير المصور وقياسات السرعة وحدود الاختبار.
'''
manifest={'version':'5.21.9','testedCommit':os.environ.get('GITHUB_SHA'),'files':{str(p.relative_to(dist)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},'checks':{n:len(r['checks']) for n,r in reports.items()},'protected':identity['unchanged']}
checks=reports['release-checks.json'];baseline=json.loads((out/'variety-baseline.json').read_text(encoding='utf-8'))
old={x['name'].replace('baseline-eight-',''):x['evidence']['generationMs'] for x in baseline['checks']}
speed=''.join('<tr><td>'+html.escape(x['name'].replace('eight-invoice-generation-',''))+'</td><td>'+str(old[x['name'].replace('eight-invoice-generation-','')])+'</td><td>'+str(x['evidence']['generationMs'])+'</td><td>'+str(x['evidence']['crossVariety']['changed'])+'/'+str(x['evidence']['crossVariety']['compared'])+'</td></tr>' for x in checks['checks'] if x['name'].startswith('eight-invoice-generation-'))
photos=''.join('<figure><img src="data:image/png;base64,'+base64.b64encode((out/n).read_bytes()).decode()+'"><figcaption>'+html.escape(label)+'</figcaption></figure>' for n,label in [('generator-binkhamash.png','مجموعة خماش'),('generator-dorar.png','مجموعة درر بنفس الإعدادات'),('generator-hail.png','مجموعة بيت هايل بنفس الإعدادات'),('variety-one-item-change.png','قبول اختلاف صنف واحد مع نفس المبلغ واليوم'),('variety-limited-pool.png','رسالة واضحة عند استحالة الاختلاف'),('variety-save-recheck.png','التحقق مجددًا قبل الحفظ'),('16-window-close-confirm.png','تأكيد الإغلاق على ويندوز'),('archive-width-1500.png','الأرشيف الموحد')] if (out/n).exists())
details=''.join('<tr><td>'+html.escape(name)+'</td><td dir="ltr">'+html.escape(x['name'])+'</td><td>نجح</td><td>'+str(x.get('ms','—'))+'</td></tr>' for name,r in reports.items() for x in r['checks'])
qa_html='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER 5.21.9</title><style>body{font:16px/1.9 Tahoma,Arial;max-width:1050px;margin:35px auto;padding:20px;color:#12313f;background:#f5f8fa}h1,h2{color:#176e69}table{border-collapse:collapse;width:100%;background:white}td,th{border:1px solid #ccd9df;padding:9px;overflow-wrap:anywhere}img{width:100%;border:1px solid #ccd9df}figure{margin:24px 0}code{direction:ltr;display:inline-block}</style><h1>DAYWALKER 5.21.9 — تقرير الفحص</h1>'''
qa_html+='<p>اجتازت النسخة '+str(sum(manifest['checks'].values()))+' تحققًا. تشمل تشغيلًا فعليًا على ويندوز بالماوس ولوحة المفاتيح، واختبارات للمولد والتخزين والواجهة، واختبارات منطقية للمقارنة. ملفات الحزمة تطابق الملفات المختبرة بالبصمة، مع استبعاد بيانات الاختبار.</p>'
qa_html+='<h2>ما تغير</h2><p>بداية عشوائية جديدة لكل مجموعة، مع مقارنة خفيفة بآخر مجموعة بنفس عدد الفواتير في شركة أخرى. تغيير صنف واحد أو عدد البنود كافٍ. لا يُطلب تغيير معظم الأصناف أو جميع الأيام، ولا يُمنع الصنف من الاستخدام مستقبلًا. تبقى إعدادات العميل والمبلغ والفترة واختيار الأصناف كما هي.</p><p>بعد أول حل صالح، محاولة إضافية واحدة كحد أقصى ضمن ميزانية المحاولات السابقة. التشابه الجزئي مقبول للحفاظ على الشروط والسرعة. المجموعة المطابقة بالكامل، حتى بعد تبديل ترتيب فواتيرها، لا تُحفظ؛ تظهر رسالة واضحة عند ضيق الخيارات. يُعاد التحقق من أحدث مجموعة قبل أي كتابة.</p>'
qa_html+='<h2>الحسابات والوظائف المحفوظة</h2><p>تمت حماية كود الحسابات والعمال وحل الفاتورة وتخطيط التواريخ والأرقام والطباعة ببصمات ومقارنة حرفية. تبقى قواعد الأسعار والكميات والضريبة وترقيم الأرباع والقوالب كما كانت. شملت الاختبارات استمرار استجابة القوائم بعد الحفظ والتنقل ورسائل التأكيد، وعدادات العملاء والأصناف، والأرشيف وترتيب طباعة المجموعات.</p>'
qa_html+='<h2>مقارنة السرعة</h2><p>نفس جهاز ويندوز ونفس بيانات الاختبار: 8 فواتير، 100000 قبل الضريبة، 2–4 بنود، يوليو–سبتمبر 2026. الأرقام بالمللي ثانية من ساعة المولد الداخلية، من بدء العمل إلى تجهيز المعاينة. وهي قياسات لهذه الجولة وليست ضمانًا لزمن ثابت مع كل قاعدة بيانات. أول شركة لا توجد لها مجموعة سابقة للمقارنة.</p><table><tr><th>الشركة</th><th>5.21.8</th><th>5.21.9</th><th>فواتير تغيرت / المقارنة</th></tr>'+speed+'</table>'
qa_html+='<h2>حالات الحدود</h2><p>تم اختبار صنف واحد ويوم واحد ومبلغ ثابت، والرفض السريع للنسخ الحتمي دون كتابة فواتير، وقبول تغيير صنف واحد مع نفس المبلغ واليوم، واستمرار المقارنة بعد إعادة تحميل التطبيق، وعدم الحظر الدائم للأصناف القديمة، والتحقق من تعديل المجموعة المرجعية قبل الحفظ.</p><h2>حدود التقرير</h2><p>البيانات صناعية مع تشغيل فعلي على ويندوز. لا يعني نجاح الحالات ضمان خلو كل بيانات العملاء والأجهزة من الأخطاء. لم تُختبر طابعة ورقية فعلية. لا تُفرض مغايرة لكل الأرشيف؛ المقارنة المتوسطة تتعمد الاقتصار على آخر مجموعة مماثلة في العدد لتقليل القيود.</p>'+photos+'<h2>تفاصيل الاختبارات</h2><table><tr><th>مجموعة الفحص</th><th>التحقق</th><th>النتيجة</th><th>المدة ms</th></tr>'+details+'</table></html>'
(out/'QA_SUMMARY_AR.html').write_text(qa_html,encoding='utf-8')
zip_path=out/'DAYWALKER_5.21.9_Full.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'DAYWALKER/'+str(p.relative_to(dist)).replace('\\','/'))
 z.writestr('DAYWALKER/START_HERE_AR.txt',readme)
 z.writestr('DAYWALKER/QA_SUMMARY_AR.html',qa_html)
 z.writestr('DAYWALKER/RELEASE.json',json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'package-verification.json').write_text(json.dumps({'file':zip_path.name,'bytes':zip_path.stat().st_size,'sha256':hashlib.sha256(zip_path.read_bytes()).hexdigest(),'manifest':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
print('Packaged verified clean complete release:',zip_path.stat().st_size,'bytes')
