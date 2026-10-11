import json,pathlib,zipfile,hashlib,os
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
files=[p for p in dist.rglob('*') if p.is_file() and not any(x in excluded for x in p.relative_to(dist).parts)]
for p in files:assert p.suffix.lower() not in {'.sqlite','.sqlite-wal','.sqlite-shm','.log'},str(p)
readme='''DAYWALKER 5.21.8 — النسخة الكاملة\n\nفك الضغط في مجلد جديد ثم شغّل DAYWALKER.exe.\nلا تشغّل البرنامج من داخل ملف ZIP. الحزمة نظيفة، دون بيانات اختبار أو بيانات عملاء.\nللاحتفاظ ببياناتك: أغلق النسخة القديمة واحتفظ بنسخة احتياطية من مجلد Data؛ انسخه كاملًا بجوار DAYWALKER.exe في المجلد الجديد قبل تشغيله.\n\nالتغييرات: إصلاح فقدان استجابة القوائم بعد رسائل التأكيد، تأكيد الإغلاق، عدّادات الأصناف والعملاء، ترتيب مجموعات الأرشيف.\nخوارزمية المولد وترتيب الطباعة لم يتغيرا في هذا الإصدار.\n'''
zip_path=out/'DAYWALKER_5.21.8_Full.zip'
manifest={'version':'5.21.8','testedCommit':os.environ.get('GITHUB_SHA'),'files':{str(p.relative_to(dist)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},'checks':{n:len(json.loads((out/n).read_text())['checks']) for n in ['native-focus-results.json','release-checks.json']}}
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'DAYWALKER/'+str(p.relative_to(dist)).replace('\\','/'))
 z.writestr('DAYWALKER/START_HERE_AR.txt',readme)
 z.writestr('DAYWALKER/RELEASE.json',json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'package-verification.json').write_text(json.dumps({'file':zip_path.name,'bytes':zip_path.stat().st_size,'sha256':hashlib.sha256(zip_path.read_bytes()).hexdigest(),'manifest':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
print('Packaged verified clean complete release:',zip_path.stat().st_size,'bytes')
