import pathlib,re,json,base64,hashlib
root=pathlib.Path('node_modules/electron/dist/resources/app');sha=lambda b:hashlib.sha256(b).hexdigest()
before={p.name:sha(p.read_bytes()) for p in root.iterdir() if p.is_file()}
assert json.loads((root/'package.json').read_text())['version']=='5.22.3'
s=(root/'index.html').read_text(encoding='utf-8');original=s
css=pathlib.Path('qa/unified-editor.css').read_text(encoding='utf-8')
# Retire the old light-only save-button color after the shared editor mounts.
legacy='html[data-dw-invoice-preview][data-dw-theme=light] #controlPanel :is(#saveInvoice,#saveAndPrint,.invoice-action-dock .primary,.invoice-action-dock .good)'
assert s.count(legacy)==1
s=s.replace(legacy,legacy.replace('html[','html:not([data-dw-unified])[',1))

# A single screen stylesheet is appended to the existing desktop stylesheet, and one shared mount owns the DOM layout.
assert s.count('s.textContent+=paletteCSS;d.head?.appendChild(s)')==1
s=s.replace('s.textContent+=paletteCSS;d.head?.appendChild(s)','s.textContent+=paletteCSS+'+json.dumps(css,ensure_ascii=False)+';d.head?.appendChild(s);window.DAYWALKER_UNIFIED_EDITOR.install(frame)')
assert s.count('<script id="dw-desktop-workspace">')==1
s=s.replace('<script id="dw-desktop-workspace">','<script src="unified-editor.js"></script>\n<script id="dw-desktop-workspace">')
# Publish summary updates from the existing Hail render path; no financial calculation is duplicated.
def decode(text,id):
 m=re.search(r'(<script[^>]*id="'+id+r'"[^>]*>)([\s\S]*?)(</script>)',text);assert m,id;return m,base64.b64decode(m[2]).decode()
def encode(text,m,value):return text[:m.start(2)]+base64.b64encode(value.encode()).decode()+text[m.end(2):]
m,outer=decode(s,'src-hail');n,inv=decode(outer,'srcInv');old_inv=inv
assert inv.count('function render() {')==1
inv=inv.replace('function render() {','function render() {\n  if(window.DAYWALKER_UNIFIED_SUMMARY)window.DAYWALKER_UNIFIED_SUMMARY();',1)
outer=encode(outer,n,inv);s=encode(s,m,outer)
(root/'index.html').write_text(s,encoding='utf-8',newline='')
(root/'unified-editor.js').write_text(pathlib.Path('qa/unified-editor.js').read_text(encoding='utf-8'),encoding='utf-8',newline='')
(root/'package.json').write_text((root/'package.json').read_text().replace('5.22.3','5.22.4'),newline='')
# Assert every other embedded engine remains unchanged, including generation, numbering and printing.
scripts=lambda t:{m[1]:m[2] for m in re.finditer(r'<script[^>]*id="([^"]+)"[^>]*>([\s\S]*?)</script>',t)}
a,b=scripts(original),scripts(s);changed=[k for k in a if a[k]!=b[k]];assert set(changed)=={'dw-desktop-workspace','src-hail'},changed
files={p.name:sha(p.read_bytes()) for p in root.iterdir() if p.is_file()}
out=pathlib.Path('artifacts');out.mkdir(exist_ok=True)
(out/'release-identity.json').write_text(json.dumps({'version':'5.22.4','files':files,'changedFiles':['index.html','unified-editor.js','package.json'],'changedScripts':changed,'hailOnlyChange':'Existing render notifies shared summary; calculations and print markup unchanged.'},indent=2))
print('Unified invoice editor 5.22.4 integrated. Engine and template integrity checked.')
