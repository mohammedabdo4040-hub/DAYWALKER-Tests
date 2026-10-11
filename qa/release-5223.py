import pathlib,re,json,hashlib
root=pathlib.Path('node_modules/electron/dist/resources/app')
sha=lambda b:hashlib.sha256(b).hexdigest()
before={p.name:sha(p.read_bytes()) for p in root.iterdir() if p.is_file()}
assert before['index.html']=='684c6f7843dcbfca2be4a34b005ab53985d58bfd1b01b42188becdec7007a118','Requires exact 5.22.2'
assert json.loads((root/'package.json').read_text())['version']=='5.22.2'
s=(root/'index.html').read_text(encoding='utf-8');original=s
def replace(old,new):
 global s
 assert s.count(old)==1,(old[:100],s.count(old))
 s=s.replace(old,new)
def rule(selector,body):
 global s
 pattern=re.escape(selector)+r'\{[^{}]*\}'
 s,n=re.subn(pattern,lambda m:selector+'{'+body+'}',s,count=1)
 assert n,selector

# Edit the existing desktop frame stylesheet, retaining the current theme engine.
p=s.index('const paletteCSS=')+len('const paletteCSS=');palette,n=json.JSONDecoder().raw_decode(s[p:])
old=palette.splitlines()[1]
navigation='''  html[data-dw-theme] #controlPanel .dw-tabs, html[data-dw-theme] #hhParityTabs {display:flex!important;align-items:stretch!important;gap:6px!important;padding:8px!important;height:auto!important;min-height:58px!important;flex:0 0 auto!important;margin:0!important;box-sizing:border-box!important;border-bottom:1px solid var(--ui-line,#385c6b)!important;position:relative!important;top:auto!important}
  html[data-dw-theme] #controlPanel .dw-tab, html[data-dw-theme] #hhParityTabs > button {flex:1 1 0!important;min-width:0!important;min-height:40px!important;height:auto!important;padding:8px 5px!important;border:1px solid var(--ui-line,#385c6b)!important;border-radius:8px!important;box-shadow:none!important;font:600 13px/1.5 "Segoe UI",Tahoma,Arial!important;text-align:center!important;white-space:normal!important;overflow-wrap:normal!important;word-break:normal!important;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box!important}
  html[data-dw-theme] #controlPanel .dw-tab.active, html[data-dw-theme] #hhParityTabs > button.active {background:#168489!important;border-color:#249e9e!important;color:#fff!important}
  html.dw-desktop-nested[data-dw-theme] .shell {grid-template-rows:auto minmax(0,1fr)!important}
  html.dw-desktop-nested[data-dw-theme] .bar {gap:8px!important;padding:8px 12px!important;min-height:58px!important;height:auto!important;box-sizing:border-box!important;flex-wrap:wrap!important}
  html.dw-desktop-nested[data-dw-theme] .bar button {min-height:40px!important;min-width:128px!important;padding:8px 16px!important;border-radius:8px!important;display:inline-flex;align-items:center;justify-content:center;font:600 13px/1.5 "Segoe UI",Tahoma,Arial!important;box-sizing:border-box!important}
  html.dw-desktop-nested[data-dw-theme] .bar button.active {background:#168489!important;border-color:#249e9e!important;color:#fff!important}
  html[data-dw-theme] :is(#controlPanel .dw-tab,#hhParityTabs>button,.bar button):focus-visible {outline:2px solid #e6bf65!important;outline-offset:2px!important}'''
palette=palette.replace(old,navigation,1);s=s[:p]+json.dumps(palette,ensure_ascii=False)+s[p+n:]

# Remove the two superseded light-only tab geometry rules from their original literal.
start=s.index('s.textContent="@media screen{\\n:root')+len('s.textContent=')
light,size=json.JSONDecoder().raw_decode(s[start:])
lines=light.splitlines()
light='\n'.join(line for line in lines if not ('#controlPanel .dw-tabs{' in line or '#controlPanel :is(.dw-tab,.dw-tabs button){' in line))+'\n'
s=s[:start]+json.dumps(light,ensure_ascii=False)+s[start+size:]

# The generator toolbar uses a regular button grid; no new event handlers or overlays.
rule('.sv4-topbar','min-height:76px;height:auto;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 18px;border-bottom:1px solid #213d49;background:#071b25;flex-wrap:wrap;box-sizing:border-box')
rule('.sv4-top-actions','display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;gap:8px;flex:0 1 640px;width:100%;max-width:100%')
rule('.sv4-btn','min-height:40px;height:auto;border:1px solid #294a57;border-radius:8px;background:#0c2732;color:#d5e3e7;padding:9px 12px;font:600 12px/1.5 "Segoe UI",Tahoma,Arial;cursor:pointer;white-space:normal;display:inline-flex;align-items:center;justify-content:center;text-align:center;gap:6px;box-sizing:border-box')
rule('.sv4-title-copy b','display:block;font-size:17px;color:#f3f7f8;line-height:1.5')
rule('.sv4-title-copy small','display:block;margin-top:3px;color:#78949e;font-size:11px;line-height:1.5')
rule('.sv4-mark','width:40px;height:40px;flex:0 0 40px;display:grid;place-items:center;border:1px solid #8c6b24;border-radius:10px;background:#0c2832;color:#ebc45a;font-size:12px;font-weight:800;letter-spacing:.4px')
replace("topActions.append(profilesBtn,numberBtn,newGroupBtn,more)","topActions.append(newGroupBtn,profilesBtn,numberBtn,more)")
replace("wrap('button','sv4-btn danger sv4-essential','＋ مجموعة جديدة')","wrap('button','sv4-btn primary sv4-essential','＋ مجموعة جديدة')")
replace("wrap('button','sv4-btn primary sv4-essential','إعداداتي المحفوظة')","wrap('button','sv4-btn sv4-essential','إعداداتي المحفوظة')")
# Add sizing in the existing 'more' menu rule, replacing that rule in place.
rule('.sv4-more','position:relative;min-width:0;display:flex')
rule('.sv4-more summary','list-style:none;cursor:pointer;width:100%;height:100%;min-height:40px;box-sizing:border-box')

# Rebuild only the archive filter markup; preserve every input ID and its listeners.
a=s.index('<div class="arc-filter-fields">');b=s.index('\n      <div class="arc-total-card">',a)
old=s[a:b]
fields={}
for m in re.finditer(r'<div class="arc-field">[\s\S]*?</div>',old):
 id=re.search(r'<label for="([^"]+)"',m[0])[1];fields[id]=m[0]
assert len(fields)==8
def field(id,full=False):return fields[id].replace('class="arc-field"','class="arc-field'+(' arc-field-wide' if full else '')+'"',1)
new='<div class="arc-filter-fields">'
new+='<fieldset class="arc-filter-section"><legend>نطاق المستندات</legend>'+field('dwpArcCompany')+field('dwpArcQuarter')+field('dwpArcCustomer',True)+field('dwpArcGroup',True)+'</fieldset>'
new+='<fieldset class="arc-filter-section"><legend>فترة الإصدار</legend>'+field('dwpArcFrom')+field('dwpArcTo')+'</fieldset>'
new+='<fieldset class="arc-filter-section"><legend>ترتيب النتائج</legend>'+field('dwpArcSortBy')+field('dwpArcSortDirection')+'</fieldset></div>'
s=s[:a]+new+s[b:]
rule('#dwpOverlay .dw-archive-modern .arc-filter-fields','display:flex;flex-direction:column;gap:14px;min-width:0')
replace('#dwpOverlay .dw-archive-modern .arc-field:has(#dwpArcCustomer),#dwpOverlay .dw-archive-modern .arc-field:has(#dwpArcGroup),#dwpOverlay .dw-archive-modern .arc-date-filter{grid-column:1/-1}', '''#dwpOverlay .dw-archive-modern .arc-filter-section{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0;margin:0;padding:10px;border:1px solid var(--arc-border);border-radius:9px}
#dwpOverlay .dw-archive-modern .arc-filter-section:nth-child(2){grid-template-columns:repeat(2,minmax(0,1fr))}
#dwpOverlay .dw-archive-modern .arc-filter-section legend{padding:0 6px;font-size:12px;font-weight:600;color:inherit}
#dwpOverlay .dw-archive-modern .arc-field-wide{grid-column:1/-1}
#dwpOverlay .dw-archive-modern .arc-field :is(input,select){box-sizing:border-box;min-width:0;max-width:100%;height:40px;line-height:1.5}
#dwpOverlay .dw-archive-modern .arc-field label{line-height:1.5;margin:0}
#dwpOverlay .dw-archive-modern .arc-field select{padding-inline:9px 22px;text-overflow:ellipsis}''')
for x in ['#dwpOverlay .dw-archive-modern .arc-date-filter{grid-template-columns:1fr 1fr}', '#dwpOverlay .dw-archive-modern .arc-date-filter>.arc-field-label{grid-column:1/-1}', '#dwpOverlay .dw-archive-modern .arc-date-filter .arc-field{display:flex}']:
 replace(x,'')
# Extend the existing narrow-width toolbar rule, rather than adding another stylesheet.
replace('@media(max-width:600px){.sv4-form{','@media(max-width:600px){.sv4-top-actions{grid-template-columns:repeat(2,minmax(0,1fr))}.sv4-form{')
replace('#dwSmartProfilesMainBtn{max-width:138px;overflow:hidden;text-overflow:ellipsis}','#dwSmartProfilesMainBtn{max-width:100%;white-space:normal}')

# All embedded company templates and engine scripts must remain exactly unchanged.
scripts=lambda text:{m[1]:m[2] for m in re.finditer(r'<script[^>]*id="([^"]+)"[^>]*>([\s\S]*?)</script>',text)}
old_scripts,new_scripts=scripts(original),scripts(s)
changed=[k for k in old_scripts if old_scripts[k]!=new_scripts[k]]
assert set(changed)=={'dw-desktop-workspace','dw-smart-rebuilt-js'},changed
for id in fields:assert len(re.findall(r'\bid="'+id+'"',s))==1,id
(root/'index.html').write_text(s,encoding='utf-8',newline='')
(root/'package.json').write_text((root/'package.json').read_text().replace('5.22.2','5.22.3'),newline='')
files={p.name:sha(p.read_bytes()) for p in root.iterdir() if p.is_file()}
assert [n for n in files if files[n]!=before[n]]==['index.html','package.json'] or set(n for n in files if files[n]!=before[n])=={'index.html','package.json'}
out=pathlib.Path('artifacts');previous=json.loads((out/'release-identity.json').read_text())
(out/'release-identity.json').write_text(json.dumps({'version':'5.22.3','files':files,'unchanged':previous.get('unchanged',{}),'changedFiles':['index.html','package.json'],'changedScripts':changed},indent=2))
print('5.22.3 navigation layout integrated; company source templates and generator logic unchanged.')
