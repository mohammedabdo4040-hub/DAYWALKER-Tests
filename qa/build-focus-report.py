"""Build an Arabic diagnostic report from captured native Windows evidence."""
import base64, html, json, pathlib, shutil, sys, zipfile
root=pathlib.Path(__file__).resolve().parents[2]
before_dir=root/'focus-evidence/run3'
after_dir=root/'focus-evidence/run4'
out=root/'delivery-focus';out.mkdir(exist_ok=True)
before=json.loads((before_dir/'native-focus-results.json').read_text())
after=json.loads((after_dir/'native-focus-results.json').read_text())
assert not after['errors'] and not after['checksFailed'], 'Do not issue a successful repair report after failed checks'
def get(r,name): return next(x for x in r['checks'] if x['name']==name)
def popup(r,prefix):
    a=next(x for x in r['actions'] if x['type']=='screenshot' and x['name']==prefix+'-customer-popup')
    return bool([w for w in a['windows'] if w['class']=='Chrome_WidgetWin_1' and not w['title']])
def status(x):return '<span class="pass">يعمل</span>' if x else '<span class="fail">متعطل</span>'
scenarios=[('01-startup','بداية التشغيل'),('03-after-generation-before-dialog','بعد توليد 8 فواتير وقبل رسالة التأكيد'),('06-after-save-confirm','بعد الموافقة على حفظ المجموعة'),('07-dorar-after-save','الانتقال إلى درر بعد الحفظ'),('08-hail-after-save','الانتقال إلى بيت هايل بعد الحفظ'),('11-after-cancel-new-group','بعد إلغاء رسالة مجموعة جديدة'),('13-after-accept-new-group','بعد الموافقة على مجموعة جديدة'),('15-after-products-modal','بعد فتح وإغلاق نافذة الأصناف')]
rows=''.join('<tr><td>'+label+'</td><td>'+status(get(before,prefix+'-count-native-entry')['passed'])+'</td><td>'+status(popup(before,prefix))+'</td><td>'+status(get(after,prefix+'-count-native-entry')['passed'])+'</td><td>'+status(popup(after,prefix))+'</td></tr>' for prefix,label in scenarios)
def photo(folder,name,caption):
    data=base64.b64encode((folder/(name+'.png')).read_bytes()).decode()
    return '<figure><img src="data:image/png;base64,'+data+'"><figcaption>'+caption+'</figcaption></figure>'
photos=''.join([photo(before_dir,'03-after-generation-before-dialog-customer-popup','قبل رسالة التأكيد: قائمة العملاء مفتوحة فعلًا بالنقر.'),photo(before_dir,'06-after-save-confirm-customer-popup','بعد إغلاق رسالة التأكيد: النقر يصل إلى العميل، لكن القائمة لا تظهر.'),photo(before_dir,'09-after-window-switch-recovery-customer-popup','بعد الانتقال إلى نافذة أخرى والعودة: القائمة والكتابة تعملان مجددًا دون إعادة تشغيل.'),photo(after_dir,'06-after-save-confirm-customer-popup','مع الإصلاح التجريبي: تظهر قائمة العملاء بعد رسالة اعتماد المجموعة.'),photo(after_dir,'13-after-accept-new-group-customer-popup','مع الإصلاح التجريبي: تظهر القائمة بعد الموافقة على بدء مجموعة جديدة.')])
repair=after['repair'];codeproof=html.escape(json.dumps(repair,ensure_ascii=False,indent=2))
text='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER — تشخيص تعطل لوحة المولد</title><style>
body{font:16px/1.9 Tahoma,Arial,sans-serif;background:#f2f5f7;color:#183341;margin:0}main{max-width:1150px;margin:auto;background:white;padding:36px}h1{color:#09555d;margin:0}h2{border-bottom:2px solid #d7e2e7;padding-bottom:8px}.lead{background:#e8f4f1;border-right:5px solid #137964;padding:20px}.note{background:#fff4dd;padding:14px}table{width:100%;border-collapse:collapse;font-size:14px}th,td{border:1px solid #c9d6de;padding:10px;text-align:right}th{background:#173e4b;color:white}.pass{color:#14724b;font-weight:bold}.fail{color:#b03b36;font-weight:bold}img,video{width:100%;border:1px solid #ccd7dd}figure{margin:28px 0}figcaption{font-weight:bold}pre{direction:ltr;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;background:#f1f5f7;font-size:11px;padding:14px}a{color:#075e81}@media print{body{background:white}main{padding:0}figure{break-inside:avoid}video{display:none}}
</style><main><h1>تشخيص تعطل لوحة المولد</h1><p>DAYWALKER 5.21.7 | 11 أكتوبر 2026 | فحص على Windows Server 2022</p>
<div class="lead"><b>السبب الذي أُعيد إنتاجه:</b> بعد إغلاق رسالة التأكيد النظامية، تفقد واجهة Electron تركيز الإدخال. تظل نافذة البرنامج أمام المستخدم وتصلها النقرات، لكن الكتابة لا تغيّر الحقول وقائمة العملاء لا تظهر بالماوس. يتكرر ذلك عند الحفظ وعند الموافقة أو الإلغاء في «مجموعة جديدة».</div>
<h2>كيف ثبت السبب؟</h2><ol><li>عمل إدخال العدد وفتح قائمة العميل قبل الرسائل وبعد توليد 8 فواتير.</li><li>تعطلت الكتابة والقائمة مباشرة بعد تأكيد حفظ المجموعة، واستمر العطل عند الانتقال إلى درر وبيت هايل.</li><li>كانت الحقول مفعلة، والنقر يصل إلى العنصر الصحيح، ولا توجد طبقة حوار مفتوحة تعترضه. بقيت نافذة البرنامج هي نافذة ويندوز الأمامية، لكن document.hasFocus() أصبح false.</li><li>انتقلت التجربة إلى المفكرة ثم عادت إلى البرنامج: اشتغلت الحقول والقائمة دون إعادة تشغيل. هذه تجربة استعادة مقصودة بعد توثيق العطل.</li><li>أعيد اختبار المسار بعد تعديل استعادة التركيز عند انتهاء الحوار، بما يشمل زرّي الموافقة والإلغاء.</li></ol>
<h2>النتائج قبل الإصلاح وبعده</h2><table><thead><tr><th>الخطوة</th><th>الكتابة قبل</th><th>فتح العملاء بالماوس قبل</th><th>الكتابة بعد</th><th>فتح العملاء بالماوس بعد</th></tr></thead><tbody>'''+rows+'''</tbody></table>
<p>بحث الأصناف: قبل الإصلاح '''+status(get(before,'product-search-native-entry')['passed'])+'؛ وبعد الإصلاح '+status(get(after,'product-search-native-entry')['passed'])+'''.</p>
<h2>التعديل الذي جرى اختباره</h2><p>أضيفت معالجة مركزية لاستعادة تركيز نافذة ويندوز ومحتوى الواجهة بعد رجوع رسائل alert/confirm. تنفذ عند انتهاء الرسالة فقط، وتحافظ على نتيجة الموافقة أو الإلغاء. تقتصر على التطبيق المكتبي وويندوز والنافذة الظاهرة النشطة؛ لا يوجد مؤقت يعيد التركيز أثناء استخدام البرنامج.</p>
<p>لم يتغير كود المولد أو حساباته أو الترقيم أو بيانات العملاء. تحقق الفحص من تطابق كود متحكم المولد بالكامل وملفي العامل قبل التعديل وبعده بالبصمة الرقمية.</p>
<p class="note"><b>نطاق النتيجة:</b> نجح الإصلاح التجريبي في الحالات المذكورة على بيئة الاختبار وبيانات اصطناعية. هذا تشخيص وإصلاح مختبر للعطل المحدد، وليس شهادة بخلو البرنامج كله من الأخطاء. الإصلاح موجود في فرع الاختبار ولم يُدمج بعد في إصدار تسليم جديد. لا يشمل هذا الفحص طابعة ورقية أو قاعدة بيانات جهاز المستخدم.</p>
<h2>لماذا فات العطل على الاختبارات السابقة؟</h2><p>تعبئة الحقول واختيار قيمة برمجيًا لا تثبت أن النقر والكتابة يعملان من نظام التشغيل. وحتى تغيير العميل بالمفاتيح نجح في التجربة رغم أن قائمته لم تفتح بالماوس. لذلك اعتمد هذا الفحص على النقر والكتابة من ويندوز، وصورة القائمة، ووجود نافذة القائمة الأصلية نفسها. لا توجد أدوات تطوير أو Playwright أو اعتراض آلي لرسائل التأكيد أثناء التشغيل.</p>
<h2>الصور المقارنة</h2>'''+photos+'''
<h2>تسجيل التجربتين</h2><p><a href="before.mp4">التشغيل قبل الإصلاح</a> · <a href="after.mp4">التشغيل بعد الإصلاح</a></p><video controls src="before.mp4"></video><video controls src="after.mp4"></video>
<h2>المراجع والملفات الفنية</h2><p><a href="https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38131838147">تشغيل إعادة إنتاج المشكلة</a> · <a href="https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38132207013">تشغيل الإصلاح التجريبي</a>. توجد مشكلة مماثلة موثقة لدى Electron في <a href="https://github.com/electron/electron/issues/41602">41602</a> و<a href="https://github.com/electron/electron/issues/31917">31917</a>؛ الاستنتاج هنا يعتمد على التجربة المسجلة، وليس على البلاغات وحدها.</p>
<p>أدلة ما قبل التعديل وما بعده، أحداث الإدخال وحالة الحقول وبصمات الكود مرفقة في مجلدي before وafter.</p><details><summary>بصمات الملفات ونطاق التعديل</summary><pre>'''+codeproof+'''</pre></details></main></html>'''
(out/'REPORT.html').write_text(text,encoding='utf-8')
for label,folder in [('before',before_dir),('after',after_dir)]:
    shutil.copy2(folder/'native-input-screen.mp4',out/(label+'.mp4'))
    sub=out/label;sub.mkdir(exist_ok=True)
    for name in ['native-focus-results.json','native-events.json','identity.json','focus-repair-identity.json']:
        if (folder/name).exists():shutil.copy2(folder/name,sub/name)
zip_path=out/'DAYWALKER_Focus_Diagnosis.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED) as z:
    for f in out.rglob('*'):
        if f.is_file() and f!=zip_path:z.write(f,f.relative_to(out))
print(json.dumps({'path':str(zip_path),'bytes':zip_path.stat().st_size,'afterChecks':len(after['checks']),'afterFailures':after['checksFailed']}))
