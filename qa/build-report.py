"""Build an Arabic, fully illustrated QA record from executed Windows artifacts."""
import base64,csv,html,json,re,sys,hashlib,zipfile
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
r=json.loads((root/'results.json').read_text());ident=json.loads((root/'identity.json').read_text(encoding='utf-8-sig'))
run_id=sys.argv[3]
link=f'https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/{run_id}'
E=lambda s:html.escape(str(s))
ar={
'01':'تشغيل البرنامج على Windows','02':'بدء تشغيل بلا بيانات سابقة','03':'قائمة الإعدادات وتنظيم الواجهة','04':'إعداد خطط الربع المرجعي','05':'رفض تغيير الربع الحالي مباشرة','06':'تجهيز بيانات اختبار اصطناعية','06b':'الحفاظ على الهللات عند كتابة المبلغ بالحروف','07':'إدخال عدد الفواتير مباشرة','08':'فتح مكتبة الأصناف والبحث والإغلاق','09':'إنشاء أول مجموعة على خماش','10':'إتاحة العميل والأزرار بعد ثلاث فواتير','11':'التنقل بين الشركات مع الاحتفاظ بالإعدادات','12':'عرض الفواتير كشبكة وقائمة','13':'بدء مجموعة جديدة مع الاحتفاظ بالإعدادات','14':'حفظ إعدادات المولد وتحميلها وتحديثها وحذفها','15':'اعتماد المجموعة وبدء مجموعة أخرى','16':'حماية الفواتير الصادرة عند تغيير خطة الربع','17':'تشغيل محرك PDF الفعلي','18':'حصر العناصر والتحقق من أخطاء الواجهة','19':'إعادة تشغيل البرنامج واستمرار البيانات','20':'احتواء المبالغ داخل بطاقاتها','21':'رفض عدد الفواتير غير الصحيح والتعافي','22':'تثبيت فاتورة وإعادة التوزيع والتوليد','23':'إعداد الاختبار لإنتاج PDF بدون طابعة ورقية','24':'طباعة فاتورة خماش محفوظة','25':'إنشاء وحفظ فاتورة درر كثيرة البنود','26':'فصل ختم درر عن الجدول وطباعة الفاتورة','27':'إنشاء وحفظ فواتير هايل','28':'طباعة الأرشيف للشركات الثلاث','29':'إضافة عميل وتعديله والبحث عنه','30':'معاينة كشف الفواتير وطباعته','31':'جمع ملفات PDF الناتجة','32':'مقارنة الهللات في السندات المحفوظة','40':'تصدير نسخة احتياطية والتحقق من محتواها','41':'رفض ملف احتياطي تالف بدون فقد البيانات','42':'رفض نوع نسخة احتياطية غير مدعوم','43':'بحث الأرشيف وتحديده وتصديره','44':'حذف فاتورة وسندها ثم استعادتهما','45':'مسح بيانات الاختبار ثم استعادة النسخة كاملة','46':'تشخيص سلامة البيانات والروابط','47':'حفظ إعدادات مساحة العمل وإعادتها','48':'إنشاء مستخدم للقراءة فقط وتفعيله','49':'منع التعديلات للحساب ذي صلاحية القراءة','50':'التحقق من رمز الدخول عند العودة للمالك','51':'حذف مستخدم الاختبار دون تغيير الفواتير','60':'التحقق من إلزامية اسم الصنف','61':'إضافة صنف ومزامنته بين الشركات','62':'البحث والتصفية وتعديل الصنف والترتيب','63':'حذف الصنف مع الحفاظ على الفواتير السابقة','64':'تكرار التوليد والتنقل 15 دورة','65':'توليد الحد الأقصى: 60 فاتورة','66':'بدء مجموعة بعد توليد الحد الأقصى','67':'تجهيز 2000 عميل و600 صنف لكل شركة','68':'التوليد والتنقل مع مكتبة كبيرة','69':'ترقيم صفحات الأصناف والبحث في مكتبة كبيرة','70':'اختبار نمط تنويع المولد','71':'تعديل كمية في المعاينة وحذف فاتورة وإعادة الترقيم','72':'إيقاف التوليد ثم التعافي','80':'تكبير ومعاينة وملاءمة الفاتورة','81':'تعديل فاتورة محفوظة وتحديث سندها','82':'إنشاء فاتورة وإضافة صفوف وتبديل العرض','83':'إنشاء سند مستقل بالواجهة','84':'إضافة عنصر بالمصمم والتراجع والإعادة','85':'التحقق من أخطاء محررات الفواتير'}
ar.update({'90':'تعديل فاتورة هايل وتحديث سندها المرتبط','91':'حفظ خصم كسري والتحقق المستقل من الحسابات','92':'رفض الخصم السالب أو الأكبر من الفاتورة','93':'إنشاء فاتورة هايل وإضافة الصفوف وحذفها','94':'استيراد الملف مرتين دون تكرار السجلات','95':'رفض مفاتيح الاستيراد غير الآمنة دون تغيير البيانات','96':'اشتقاق أرباع 2027 و2028 من أساس 2026 الثابت','99b':'التراجع الكامل عن استيراد عملاء فاشل','99':'دمج عميل جديد مكرر مع الحفاظ على هويته وتوزيعه','98':'طباعة الفواتير بعد الخصم ومطابقة الحسابات','97':'تشخيص السلامة بعد التعديلات والاستيراد','100':'تجهيز 6000 فاتورة تاريخية وسنداتها للاختبار','101':'بحث الأرشيف الكبير والتصفية والتحديد','102':'التوليد والتنقل مع 2000 فاتورة تاريخية لكل شركة','103':'تدقيق سلامة الأرشيف الكبير والسندات المرتبطة'})
ar.update({'104':'توليد مجموعة ثانية لخماش بعد مجموعات الشركات الأخرى','105':'ترتيب الفواتير والسندات حسب المجموعات دون خلط','106':'فتح نافذة الطباعة ومعاينة PDF والإلغاء','107':'حفظ ملف فواتير مجمع على ورق A4 أفقي','108':'حفظ سندات المجموعات على ورق A5 أفقي','109':'ورق مخصص ونطاق صفحات وأبيض وأسود','110':'رفض خيارات الطباعة غير الصالحة والتعافي'})
routes={'dash':'الرئيسية','kh':'فاتورة خماش','du':'فاتورة درر','hail':'فاتورة هايل','vo':'السندات','products':'الأصناف','customers':'العملاء','quarters':'خطط الأرباع','archive':'الأرشيف','statements':'الكشوف','integrity':'التحليل','backup':'النسخ الاحتياطي','recycle':'سلة المحذوفات','designer':'المصمم','about':'عن البرنامج','flags':'الميزات التجريبية','companies':'الشركات المضافة','print-center':'مركز الطباعة'}
def title(t):
 n=t['name']
 if n.startswith('route-'):return 'فتح قسم '+routes.get(n[6:],n[6:])+' وحصر عناصره'
 if n.startswith('export-'):return 'تصدير بيانات القسم بصيغة JSON — '+n[7:]
 return ar.get(n.split('-')[0],n)
def picture(p):
 return 'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
def status(t):return 'نجح'if t['status']=='passed'else'فشل'

# This is a conservative action ledger, not an assertion that every enumerated control worked.
actions=[]
for t in r['tests']:
 for a in r['actions'][t.get('actionStart',0):t.get('actionEnd',0)]:actions.append((t,a))
controls={}
for p in root.glob('inventory-*.json'):
 for f in json.loads(p.read_text()):
  for c in f.get('controls',[]):
   if not c.get('visible'):continue
   key=(f.get('name',''),c['tag'],c.get('id')or json.dumps([c.get('dataset',{}),c.get('text','')],ensure_ascii=False,sort_keys=True))
   item=controls.setdefault(key,{'frame':f.get('name','')or'main','id':c.get('id',''),'tag':c['tag'],'text':c.get('text',''),'dataset':c.get('dataset',{}),'observed_in':set(),'actions':set()})
   item['observed_in'].add(p.stem.replace('inventory-',''))
   for t,a in actions:
    if (a.get('frame','')or'main')!=item['frame']:continue
    sel=a.get('selector','');matched=bool(item['id']and re.search(r'#'+re.escape(item['id'])+r'(?![\w-])',sel))
    for k,v in item['dataset'].items():
     attr='data-'+re.sub(r'([A-Z])',lambda m:'-'+m[1].lower(),k)
     if f'[{attr}="{v}"]'in sel:matched=True
    if matched:item['actions'].add(t['name']+' / '+status(t))
with (dest/'DAYWALKER_Control_Coverage.csv').open('w',encoding='utf-8-sig',newline='')as f:
 w=csv.writer(f);w.writerow(['الإطار','المعرّف','نوع العنصر','النص','خصائص العنصر','أقسام الرصد','اختبارات تضمنت حركة على العنصر'])
 for v in controls.values():w.writerow([v['frame'],v['id'],v['tag'],v['text'],json.dumps(v['dataset'],ensure_ascii=False),' | '.join(sorted(v['observed_in'])),' | '.join(sorted(v['actions']))or'لم تسجل حركة اختبار على العنصر'])

css='''@page{size:A4;margin:15mm 14mm 17mm;@bottom-left{content:"DAYWALKER • WINDOWS QA • 11 OCT 2026";font-size:8px;color:#64748b}@bottom-right{content:counter(page);font-size:9px}}*{box-sizing:border-box}body{font-family:"DejaVu Sans",sans-serif;font-size:12px;line-height:1.8;direction:rtl;color:#162a3b;background:#f5f7fb;margin:0}main{max-width:1100px;margin:auto;background:white;padding:35px}h1{font-size:32px;margin:0 0 12px}h2{font-size:22px;color:#123e57;border-bottom:2px solid #d3a94d;padding-bottom:8px}h3{font-size:17px;margin:10px 0}p{margin:9px 0}.muted{color:#526578}.banner{padding:18px;border-right:5px solid #b54708;background:#fff6e8}.good{color:#137547}.bad{color:#b42318}.stats{display:flex;gap:12px;margin:22px 0}.stat{flex:1;padding:15px;border:1px solid #dbe4ed;background:#f6f9fb}.stat b{display:block;font-size:26px}table{border-collapse:collapse;width:100%;font-size:10px;table-layout:fixed}th,td{border:1px solid #dbe4ed;padding:7px;vertical-align:top;overflow-wrap:anywhere}th{background:#123e57;color:white}tr:nth-child(even){background:#f6f8fb}a{color:#11648b}code,pre,.ltr{direction:ltr;unicode-bidi:embed;font-family:monospace}code{font-size:9px;overflow-wrap:anywhere}pre{white-space:pre-wrap;font-size:8px;background:#f1f5f8;padding:10px;overflow-wrap:anywhere;line-height:1.6}figure{margin:16px 0}img{max-width:100%;height:auto;border:1px solid #dbe4ed}figcaption{font-size:10px;color:#526578}.case{margin:35px 0;border-top:1px solid #dbe4ed;padding-top:15px}.case img{width:100%}.cover{padding-bottom:30px}.finding{border:1px solid #dbe4ed;padding:15px;margin:15px 0}.fine{font-size:10px}.break{break-before:page}@media print{body{background:white;font-size:10px}main{padding:0;max-width:none}h1{font-size:28px}h2{font-size:18px}h3{font-size:14px}.case{break-before:page;margin:0;border:0}.case img{max-height:175mm;object-fit:contain}.case pre{max-height:80mm;overflow:hidden}.stats{gap:6px}.stat{padding:10px}.screen-only{display:none}tr{break-inside:avoid}figure,.finding{break-inside:avoid}}'''
parts=[f'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>DAYWALKER — تقرير اختبار Windows</title><style>{css}</style><main>']
parts.append(f'''<section class="cover"><p class="muted">مراجعة تشغيلية موثقة • 11 أكتوبر 2026</p><h1>DAYWALKER {E(r['version'])}</h1><h2>تقرير اختبار Windows بالصور</h2><p>اختبار فعلي للبرنامج على Windows، باستخدام واجهته وقواعد SQLite وخدمة PDF الحقيقية. جميع العملاء والفواتير المستخدمة في الاختبار اصطناعية.</p><div class="stats"><div class="stat"><b>{r['passed']}</b>حالة ناجحة</div><div class="stat"><b>{r['failed']}</b>حالة فاشلة</div><div class="stat"><b>{len(r['tests'])}</b>حالة منفذة</div></div><div class="banner"><strong>قرار التسليم: لا يمثل هذا التقرير شهادة باختبار كل زر وكل احتمال.</strong><p>نجاح الحالات المسجلة يثبت السلوك ضمن نطاقها فقط. الأوامر غير المغطاة موضحة في هذا التقرير وفي ملف حصر العناصر. لا يعتمد تسليم نهائي شامل قبل إغلاق أي إخفاقات وتغطية الوظائف المطلوبة للعميل.</p></div><p>مرجع التنفيذ: <a href="{link}">تشغيل GitHub Actions رقم {E(run_id)}</a></p><p class="fine">بداية الفحص: <bdi dir="ltr">{E(r['started'])}</bdi> • نهايته: <bdi dir="ltr">{E(r.get('finished',''))}</bdi> • التوقيت UTC.</p></section>''')
recheck_file=root/'windows-pdf-recheck.json'
if recheck_file.exists():
 recheck=json.loads(recheck_file.read_text());audit_link='https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/'+str(recheck['run'])
 parts.append(f'<section><h3>حالة مسار الفحص</h3><p>نجحت الحالات التشغيلية في الجولة 19، ثم توقفت خطوة تحليل PDF بسبب قراءة العربية بترميز Windows الافتراضي داخل أداة الفحص. أُصلح القارئ لاستخدام UTF-8، وأُعيد تحليل نفس الملفات الناتجة على Windows في <a href="{audit_link}">مهمة مستقلة رقم {recheck["run"]}</a> بعد التحقق من بصمة النسخة ونجاح الحالات. نتيجة إعادة تحليل الملفات: <strong>{E(recheck["conclusion"])}</strong>. لا تمثل مشكلة ترميز أداة الفحص عطلًا جديدًا في البرنامج، ولم تُعدّل ملفات PDF الأصلية لتجاوز الفحص.</p></section>')
parts.append('<section><h2>منهج التحقق وحدوده</h2><p>شُغّل DAYWALKER.exe فعليًا على Windows. تحققت بوابة الهوية من مطابقة الملف التنفيذي الأصلي بايتًا ببايت، ثم تحققت من بصمة ملفات النسخة المعدلة قبل التشغيل. بقيت حماية sandbox وcontextIsolation مفعّلتين. استخدم الاختبار بيانات منفصلة عن بيانات المستخدم.</p><p>نُفذت حركات النقر والإدخال من واجهة البرنامج. جرى تجهيز بعض بيانات الاختبار وقراءة النتائج عبر واجهات البرنامج البرمجية؛ لم يُستبدل المولد بمحاكاة. اختبارات PDF تستخدم خدمة الإنتاج مع تعطيل إرسال الورق إلى طابعة فعلية فقط. الحصر لا يساوي اختبارًا وظيفيًا لجميع العناصر.</p>')
parts.append(f'<p>بصمة النسخة المعدلة index.html:</p><pre>{E(ident.get("candidateIndexSha256",""))}</pre><p>بصمة DAYWALKER.exe:</p><pre>{E(ident.get("exeSha256",""))}</pre>')
parts.append('<h3>الحفاظ على وظيفة المولد</h3><p>ملفات عامل التوليد وعميله خضعت لفحص البصمات. تعديل وحدة التحكم اقتصر على مسار المسح الكامل وتجهيز ترتيب الطباعة؛ لم تُعدّل قواعد اختيار الأصناف وتوزيعها. فحوص التنوع المرفقة تتحقق من اختلاف التركيبات وصحة الحسابات، ولا تمثل دراسة إحصائية لكل أوضاع الاستخدام.</p></section>')
parts.append('<section class="break"><h2>العيوب التي كشفها الفحص</h2>')
for head,body in [
('قص مبالغ المولد','ظهرت القيم خارج حدود البطاقات عند عرض 1100 بكسل. عُدل توزيع البطاقات والتفاف العناوين، ويختبر السيناريو 20 حدود العناصر هندسيًا.'),
('أشرطة تمرير داخل PDF هايل','ظهرت أشرطة التمرير في ملفات الفاتورة والسند. عُدلت إطارات الطباعة، ثم أعيد توليد PDF وفحص الصفحات.'),
('إهمال الهللات في المبلغ المكتوب','كان مبلغ مثل 3,392.50 يكتب بالحروف دون الهللات. عُدلت محولات الكلمات في القوالب وأضيفت حالات للصفر والكسور والتقريب والأرقام العربية.'),
('ضيق خانة المبلغ بالحروف في سند هايل','كان النص الكامل موجودًا في المستند المصدر لكنه مقصوص في PDF. وُسعت الخانة وأتيح التفاف النص؛ التحقق النهائي يعتمد على النص المستخرج والصورة المطبوعة.'),
('بطء استيراد العملاء بكميات كبيرة','تجاوز استيراد 2000 عميل لكل شركة دقيقةً بسبب الكتابة سجلًا بسجل. جُمعت التغييرات في دفعات داخل معاملة الاستيراد نفسها مع الحفاظ على كشف التكرار والهويات وعضويات الشركات؛ يثبت الاختبار 94 زمن الإعادة والاختبار 99 دمج العميل الجديد.'),
('اختلاف وقت الإصدار داخل QR هايل بعد التعديل','كشف تحليل PDF المستقل في الجولة 18 أن وقت QR كان 17:30:07 بينما وقت الفاتورة المحفوظ هو 08:00:00. كانت بيانات التاريخ المرئية لا تتزامن مع الفاتورة المحملة؛ أُصلحت مسارات التحميل والحفظ ومسح حالة الفاتورة الجديدة، وأضيفت بوابة مطابقة QR الفعلي قبل اعتماد النتيجة.'),
('تعارض المسح الكامل مع حماية الأرباع','تعذر مسح التشغيل عند وجود فواتير محفوظة، ثم استعاد البرنامج الحالة السابقة. عُدل المسار ليستخدم معاملة الاستعادة المعتمدة ونسخة الأمان، دون تعطيل حراس كتابة البيانات.')]:parts.append(f'<div class="finding"><h3>{head}</h3><p>{body}</p></div>')
parts.append('<p>أخطاء أداة الفحص، مثل اختيار محدد واجهة غير صحيح، أو التحقق قبل انتهاء معاملة السند، أو تصادم أرقام ضريبية داخل بيانات اختبار اصطناعية، عولجت في الاختبارات وأعيد التنفيذ؛ لم تُسجل كإصلاحات في البرنامج.</p></section>')
perf=[t for t in r['tests']if t['name'].startswith(('64-','65-','68-','72-','94-customers-','100-','101-','102-'))]
parts.append('<section><h2>الأداء والتعافي</h2>')
for t in perf:
 evidence=t.get('evidence',t.get('error',''))
 if isinstance(evidence,dict) and 'validation' in evidence:
  evidence={**evidence,'validation':{k:v for k,v in evidence['validation'].items()if k in ['ready','issues','sum','diff']}}
 parts.append(f'<h3>{E(title(t))} — {status(t)}</h3><pre>{E(json.dumps(evidence,ensure_ascii=False,indent=2))}</pre>')
parts.append('<p>في اختبار الأرشيف الكبير، يقيس appSearchMs الزمن داخل الواجهة من إدخال البحث إلى تحديث العرض. وتشمل searchMs وtotalMs خطوات الأتمتة أيضًا. عُطّل تسجيل شجرة الصفحة المتكرر لهذه المرحلة مع الإبقاء على الصور وسجل الإجراءات لتقليل أثر أداة القياس.</p>')
parts.append('<p>هذه الأزمنة تخص جهاز الاختبار وبياناته. لا تثبت غياب جميع أسباب التهنيج على أجهزة أخرى أو عند قواعد بيانات مختلفة.</p></section>')
pa=root/'pdf-audit.json'
if pa.exists():
 audit=json.loads(pa.read_text());parts.append(f'<section><h2>فحص الملفات المطبوعة ورموز QR</h2><p>تم تحليل {len(audit)} ملفات إنتاجية، تضم {sum(x["pageCount"]for x in audit)} صفحة. قورنت {sum(len(x["checks"])for x in audit)} رموز QR بقيم الفواتير المحفوظة: الإجمالي والضريبة ووقت الإصدار. هذا تحقق تقني من التطابق، وليس اعتمادًا تنظيميًا.</p><table><tr><th>الملف</th><th>الصفحات</th><th>الرموز المطابقة</th></tr>')
 for x in audit:parts.append(f'<tr><td>{E(x["file"])}</td><td>{x["pageCount"]}</td><td>{len(x["checks"])}</td></tr>')
 parts.append('</table></section>')
if(root/'print-update/print-pdf-audit.json').exists():
 updated=json.loads((root/'print-update/print-pdf-audit.json').read_text())
 parts.append('<section><h2>تصحيحات جولة الطباعة</h2><p>كشفت الجولة 20 صفحات فارغة عند إعادة تحجيم الملف المجمع، بسبب إعادة تحميل إطارات المستند أثناء نقلها. أُصلح النقل للحفاظ على المستند المحمّل. كذلك عُدل الأبيض والأسود للحفاظ على نص قابل للبحث، وأصبح رفض المقياس غير المقبول برسالة عربية دون خطأ غير معالج.</p><p>صُحح انتظار نتائج قاعدة البيانات في أداة الاختبار: كانت بعض شروط الانتظار غير المتزامنة تُقبل قبل اكتمالها. لا يُعد هذا تصحيحًا لحذف الأصناف في البرنامج. في الجولة 21 نجحت 125 حالة وبقي تحقق تعديل اسم العميل؛ ثبت أن البيانات حُفظت صحيحة في الشركات الثلاث بعد القراءة المبكرة. أُصلح انتظار الحفظ، وأعيدت الجولة 22 كاملة دون تغيير ملفات البرنامج. تعتمد نتائج هذه النسخة على إعادة التشغيل مع انتظار النتيجة الفعلية. يتأكد تحليل PDF المستقل من عدم وجود صفحات فارغة، وبقاء النص، والمقاسات وترتيب الفواتير والسندات.</p></section>')
 parts.append('<section><h2>تحديث الطباعة في 5.21.7</h2><p>أضيف ترتيب حسب مجموعة التوليد، ويطابق ترتيب السندات ترتيب فواتير المجموعة المرتبطة. تعرض نافذة الطباعة معاينة PDF فعلية، والوجهة، والورق والاتجاه والهوامش والمقياس ونطاق الصفحات والألوان والنسخ والوجهين. يمكن فتح خيارات Windows المتقدمة. يبدأ الحفظ بملف PDF واحد؛ لا يتطلب تثبيت برنامج إضافي.</p><p>استخدم اختبار الحفظ مسارًا آليًا بدل حوار اختيار الملف الأصلي فقط، بينما بقيت النافذة والمستندات والتحويل إلى PDF فعلية. لم تُرسل أوراق إلى طابعة فعلية؛ دعم المقاسات المخصصة والوجهين يعتمد على تعريف الطابعة.</p><pre>'+E(json.dumps(updated,ensure_ascii=False,indent=2))+'</pre></section>')
parts.append('<section class="break"><h2>ما لم يثبته هذا الفحص</h2><ul><li>الطباعة الورقية، تعريفات الطابعات، وحوارات نظام Windows الأصلية.</li><li>كل تفاصيل محررات الفواتير الثلاثة، وكل عمليات المصمم المتقدمة واستيراد قوالب الشركات المضافة.</li><li>كل مصفوفة الصلاحيات والأدوار، وجميع حالات تلف القرص أو انقطاع الكهرباء أثناء الكتابة.</li><li>جميع بيانات العملاء الحقيقية، والأجهزة والدقات وأنظمة Windows المحتملة، وتشغيل متواصل لأيام.</li><li>كل زر مدرج في الحصر: وجوده أو فتح قسمه لا يعني أن أمره نُفذ ونجح.</li></ul><p>ملف DAYWALKER_Control_Coverage.csv يربط العناصر المرصودة بالحركات المسجلة في الاختبارات. أي عنصر بلا حركة مسجلة يبقى غير مثبت بالتشغيل.</p></section>')
parts.append('<section><h2>سجل جميع الحالات المنفذة</h2><table><thead><tr><th style="width:8%">رقم</th><th style="width:58%">الحالة</th><th>النتيجة</th><th>الزمن</th></tr></thead><tbody>')
for i,t in enumerate(r['tests'],1):parts.append(f'<tr><td>{i}</td><td><a href="#case-{i}">{E(title(t))}</a><br><code>{E(t["name"])}</code></td><td class="{"good"if t["status"]=="passed"else"bad"}">{status(t)}</td><td>{t["durationMs"]/1000:.2f} ث</td></tr>')
parts.append('</tbody></table></section>')
for i,t in enumerate(r['tests'],1):
 parts.append(f'<section class="case" id="case-{i}"><p class="muted">دليل الحالة {i} / {len(r["tests"])}</p><h2>{E(title(t))}</h2><p><strong class="{"good"if t["status"]=="passed"else"bad"}">{status(t)}</strong> • {t["durationMs"]/1000:.2f} ثانية</p><p><code>{E(t["name"])}</code></p><p class="fine">نطاق التنفيذ: {E(t["scope"])}</p>')
 pics=sorted(root.glob(str(i).zfill(2)+'-*.png'))
 popup={'106':'settings-original-preview','107':'invoices-a4-landscape','108':'vouchers-a5-landscape','109':'custom-range-gray','110':'printer-controls'}.get(t['name'].split('-')[0])
 if popup and (root/'print-update'/(popup+'.png')).exists():pics=[root/'print-update'/(popup+'.png')]
 if pics:parts.append(f'<figure><img src="{picture(pics[0])}"><figcaption>لقطة فعلية من Windows بعد تنفيذ الحالة. الحقول والسجلات المعروضة بيانات اختبار.</figcaption></figure>')
 evidence=t.get('evidence');err=t.get('error')
 if err:parts.append('<h3>سبب الإخفاق</h3><pre>'+E(err[:2600])+'</pre>')
 if evidence is not None:
  text=json.dumps(evidence,ensure_ascii=False,indent=2)
  # Full machine evidence stays in JSON; prevent huge runtime preference dumps in PDF.
  if len(text)>1800:text=text[:1800]+'\n… التفاصيل الكاملة في results.json.'
  parts.append('<h3>النتيجة المسجلة</h3><pre>'+E(text)+'</pre>')
 parts.append('</section>')
figure_map=json.loads((root/'pdf-figure-map.json').read_text())if(root/'pdf-figure-map.json').exists()else{}
for p in sorted((root/'report-figures').glob('*.png'),key=lambda p:tuple(map(int,re.findall(r'\d+',p.stem))))if(root/'report-figures').exists()else[]:
 parts.append(f'<section class="case"><h2>دليل الطباعة — {E(figure_map.get(p.stem,{}).get('title',p.stem))}</h2><figure><img src="{picture(p)}"><figcaption>صورة مرسومة من ملف PDF الناتج عن تشغيل Windows.</figcaption></figure></section>')
parts.append('</main></html>');output=dest/'DAYWALKER_Windows_QA_AR.html';output.write_text(''.join(parts),encoding='utf-8')
for name in ['results.json','identity.json','pdf-audit.json','printed-documents.json']:
 if(root/name).exists():(dest/name).write_bytes((root/name).read_bytes())
print(json.dumps({'html':str(output),'tests':len(r['tests']),'observedControlRecords':len(controls)},ensure_ascii=False))
