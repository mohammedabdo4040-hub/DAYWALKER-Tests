"""Diagnostic only. Native OS input; no Playwright, CDP or DevTools."""
import ctypes, hashlib, json, os, pathlib, re, subprocess, threading, time, traceback
import pyautogui as pg
import win32api, win32con, win32gui, win32process
from PIL import ImageGrab
import imageio_ffmpeg

ROOT=pathlib.Path.cwd(); OUT=ROOT/'artifacts'; OUT.mkdir(exist_ok=True)
APP=ROOT/'node_modules/electron/dist/resources/app'; EXE=APP.parent.parent/'DAYWALKER.exe'
LOG=OUT/'native-electron.log'; REPORT=OUT/'native-focus-results.json'
report={'started':time.time(),'method':'Native Windows mouse/keyboard without Playwright/CDP/DevTools. Passive observation and isolated synthetic fixture injected into hash-verified release 5.22.0.','checks':[],'actions':[],'errors':[]}
process=None; stop=threading.Event(); main_hwnd=None; parsed=[]; log_offset=0; pending=''
ctypes.windll.user32.SetProcessDPIAware()
pg.PAUSE=.15; pg.FAILSAFE=False

def persist(): REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
def read_events():
    global log_offset,pending
    if not LOG.exists(): return
    with LOG.open('rb') as f:
        f.seek(log_offset); chunk=f.read();log_offset=f.tell()
    pending+=chunk.decode('utf-8',errors='replace')
    lines=pending.split('\n');pending=lines.pop()
    for line in lines:
        if 'DWDIAG:' not in line: continue
        tail=line.split('DWDIAG:',1)[1]
        try: obj=json.JSONDecoder().raw_decode(tail)[0];parsed.append(obj)
        except Exception: pass
def state():
    read_events()
    return next((x for x in reversed(parsed) if x.get('type')=='state'),{})
def wait_for(fn,label,seconds=35):
    deadline=time.monotonic()+seconds
    while time.monotonic()<deadline:
        s=state()
        err=next((e for e in parsed if e.get('type')=='fixture-error'),None)
        if err: raise RuntimeError(str(err))
        if fn(s): return s
        time.sleep(.25)
    shot('timeout-'+label)
    raise RuntimeError('Timeout '+label+'; last status '+str(state().get('status')))
def windows():
    result=[]
    def enum(h,_):
        if win32gui.IsWindowVisible(h):
            _,pid=win32process.GetWindowThreadProcessId(h)
            if process and pid==process.pid:
                children=[]
                def child(ch,_):
                    children.append({'hwnd':ch,'class':win32gui.GetClassName(ch),'text':win32gui.GetWindowText(ch),'rect':win32gui.GetWindowRect(ch),'enabled':bool(win32gui.IsWindowEnabled(ch))})
                win32gui.EnumChildWindows(h,child,None)
                result.append({'hwnd':h,'class':win32gui.GetClassName(h),'title':win32gui.GetWindowText(h),'rect':win32gui.GetWindowRect(h),'enabled':bool(win32gui.IsWindowEnabled(h)),'children':children})
    win32gui.EnumWindows(enum,None); return result
def shot(name):
    safe=re.sub('[^a-zA-Z0-9_-]','-',name)
    ImageGrab.grab().save(OUT/(safe+'.png'))
    report['actions'].append({'type':'screenshot','name':safe,'at':time.time(),'state':state(),'windows':windows(),'foreground':win32gui.GetForegroundWindow()});persist()
def click(selector):
    s=wait_for(lambda s:s.get('controls',{}).get(selector,{} ) and s['controls'][selector]['visible'],'visible-'+selector)
    el=s['controls'][selector];r=el['rect']
    origin=win32gui.ClientToScreen(main_hwnd,(0,0))
    x,y=round(origin[0]+r['x']),round(origin[1]+r['y'])
    report['actions'].append({'type':'native-click','selector':selector,'x':x,'y':y,'before':el,'at':time.time()})
    pg.click(x,y);time.sleep(.6)
def key(*keys):
    report['actions'].append({'type':'native-keys','keys':keys,'at':time.time()})
    if len(keys)>1:pg.hotkey(*keys)
    else:pg.press(keys[0])
def type_count(value):
    click('#dwpCount');key('ctrl','a');pg.write(str(value),interval=.15);key('tab');time.sleep(1.3)
    return state().get('controls',{}).get('#dwpCount',{}).get('value')
def check(name,ok,evidence):
    report['checks'].append({'name':name,'passed':bool(ok),'evidence':evidence,'at':time.time()});print(('PASS ' if ok else 'FAIL ')+name,flush=True);persist()
def probe(label):
    before=state();old=before['controls']['#dwpCount']['value'];want='9' if old!='9' else '8'
    got=type_count(want);shot(label+'-count')
    check(label+'-count-native-entry',got==want,{'before':old,'expected':want,'actual':got,'state':state()})
    if got==want:type_count(old)
    current=state()['controls']['#dwpCustomerSelect'];options=current.get('options',[])
    desired=options[-1]['value'] if current['value']!=options[-1]['value'] else options[1]['value']
    click('#dwpCustomerSelect');time.sleep(.6);shot(label+'-customer-popup')
    native_popups=[w for w in windows() if w['hwnd']!=main_hwnd and w['class']=='Chrome_WidgetWin_1' and not w['title']]
    check(label+'-customer-popup-opens-by-mouse',bool(native_popups),{'nativePopups':native_popups,'state':state()})
    if desired==options[-1]['value']:key('end')
    else:key('home');key('down')
    key('enter');time.sleep(1.2)
    s=state();opts=s['controls']['#dwpCustomerSelect'].get('options',[]);v=s['controls']['#dwpCustomerSelect']['value']
    check(label+'-customer-native-choice',v==desired,{'selected':v,'expected':desired,'state':s})
    return got==want
def dismiss_confirm(label,accept=True):
    deadline=time.monotonic()+12; dialog=None
    while time.monotonic()<deadline:
        ws=windows();dialog=next((w for w in ws if w['class']=='#32770'),None)
        if dialog:break
        time.sleep(.2)
    shot(label+'-native-confirm')
    if not dialog:raise RuntimeError('No native confirm dialog. Windows: '+str(windows()))
    buttons=[c for c in dialog['children'] if c['class']=='Button' and c['enabled']]
    # Standard Windows IDs: IDOK=1, IDCANCEL=2. Match ID rather than locale text.
    wanted=1 if accept else 2
    chosen=next((b for b in buttons if win32gui.GetDlgCtrlID(b['hwnd'])==wanted),None)
    if not chosen:chosen=next((b for b in buttons if b['text'].replace('&','').lower()==('ok' if accept else 'cancel')),None)
    if not chosen:raise RuntimeError('Missing native dialog button '+str(buttons))
    l,t,r,b=chosen['rect'];pg.click((l+r)//2,(t+b)//2)
    report['actions'].append({'type':'native-confirm-button','accepted':accept,'dialog':dialog,'at':time.time()});time.sleep(2)
def record():
    size=ImageGrab.grab().size
    writer=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size[0]}x{size[1]}','-r','4','-i','-','-an','-c:v','libx264','-preset','ultrafast','-crf','27','-pix_fmt','yuv420p',str(OUT/'native-input-screen.mp4')],stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=(OUT/'recording.log').open('wb'))
    try:
        while not stop.is_set():
            ts=time.monotonic();writer.stdin.write(ImageGrab.grab().convert('RGB').tobytes());stop.wait(max(0,.25-(time.monotonic()-ts)))
    except Exception as e:report['errors'].append('Recording: '+str(e))
    finally:writer.stdin.close();writer.wait(timeout=30)

def run():
    global process,main_hwnd
    mode=win32api.EnumDisplaySettings(None,win32con.ENUM_CURRENT_SETTINGS)
    mode.PelsWidth=1920;mode.PelsHeight=1080
    report['displayChangeResult']=win32api.ChangeDisplaySettings(mode,0);time.sleep(1)
    index=APP/'index.html';original=index.read_bytes();report['baselineIndexSHA256']=hashlib.sha256(original).hexdigest()
    expected=json.loads((ROOT/'qa/candidate.json').read_text())['candidateIndexSha256']
    repair_file=OUT/'focus-repair-identity.json'
    if repair_file.exists():
        report['repair']=json.loads(repair_file.read_text())
        expected=report['repair']['files']['index.html']['after']
    release_file=OUT/'release-identity.json'
    if release_file.exists():
        report['release']=json.loads(release_file.read_text());expected=report['release']['files']['index.html']
    if report['baselineIndexSHA256']!=expected:raise RuntimeError('Unexpected production baseline')
    observer=(ROOT/'qa/focus-observer.js').read_text(encoding='utf-8')
    index.write_bytes(original+b'\n<script id="qa-passive-focus-observer">\n'+observer.encode()+b'\n</script>')
    report['observerSHA256']=hashlib.sha256(observer.encode()).hexdigest()
    env=dict(os.environ,DAYWALKER_TEST_DATA=str(ROOT/'qa-native-focus-data'))
    process=subprocess.Popen([str(EXE),'--enable-logging=file','--log-file='+str(LOG)],cwd=EXE.parent,env=env)
    recorder=threading.Thread(target=record,daemon=True);recorder.start()
    try:
        wait_for(lambda s:s.get('ready'),'fixture-ready',90)
        ws=windows();main_hwnd=next(w['hwnd'] for w in ws if w['class'].startswith('Chrome_WidgetWin'))
        win32gui.MoveWindow(main_hwnd,40,30,1740,1010,True)
        win32gui.SetForegroundWindow(main_hwnd);time.sleep(2);shot('00-ready')
        if not probe('01-startup'):raise RuntimeError('Native input baseline failed')
        # Baseline group creation, no native dialog yet.
        click('#dwpGenerate');wait_for(lambda s:s.get('resultCount')==8 and not s.get('progress',{}).get('busy'),'first-generation',110);shot('02-generated')
        check('generation-completed',True,{'state':state()})
        probe('03-after-generation-before-dialog')
        # Changing input invalidated preview. Regenerate before saving.
        click('#dwpGenerate');wait_for(lambda s:s.get('resultCount')==8 and not s.get('controls',{}).get('#dwpSaveBatch',{}).get('disabled',True),'regenerated-save-ready',110)
        click('#dwpSaveBatch');dismiss_confirm('04-save',True)
        time.sleep(2);shot('05-after-native-save-confirm')
        after_save=probe('06-after-save-confirm')
        click('[data-dwp-company="dorar"]');wait_for(lambda s:s.get('company')=='dorar' and not s.get('controls',{}).get('#dwpGenerate',{}).get('disabled',True),'dorar-ready')
        after_switch=probe('07-dorar-after-save')
        click('[data-dwp-company="hail"]');wait_for(lambda s:s.get('company')=='hail' and not s.get('controls',{}).get('#dwpGenerate',{}).get('disabled',True),'hail-ready')
        probe('08-hail-after-save')
        if not after_save or not after_switch:
            # Explicit controlled recovery experiment; never done before failure evidence.
            other=subprocess.Popen(['notepad.exe']);time.sleep(1.5)
            pg.click(60,42);time.sleep(1.5)
            report['actions'].append({'type':'recovery-experiment','method':'switch to Notepad then click DAYWALKER titlebar','at':time.time()})
            probe('09-after-window-switch-recovery')
            other.terminate()
        click('#dwpGenerate');wait_for(lambda s:s.get('resultCount')==8 and not s.get('progress',{}).get('busy'),'hail-generated',110)
        click('#dwSmartNewGroupBtn');dismiss_confirm('10-new-group',False)
        probe('11-after-cancel-new-group')
        click('#dwSmartNewGroupBtn');dismiss_confirm('12-new-group',True)
        wait_for(lambda s:s.get('resultCount')==0,'new-group-cleared')
        probe('13-after-accept-new-group')
        click('.sv4-products-row button');shot('14-products-modal');click('#dwpProdSearch');pg.write('native-test',interval=.1);time.sleep(1.5)
        check('product-search-native-entry',state()['controls']['#dwpProdSearch']['value']=='native-test',state())
        click('.sv4-products-modal .sv4-close');probe('15-after-products-modal')
        # Real window close control: No and Escape must preserve native focus and storage.
        l,t,r,b=win32gui.GetWindowRect(main_hwnd);pg.click(r-24,t+24);time.sleep(1)
        shot('16-window-close-confirm')
        dialog=next((w for w in windows() if w['class']=='#32770'),None)
        check('window-X-shows-confirmation-with-Arabic-buttons',bool(dialog) and {'موافق','لا'}.issubset({c['text'].replace('&','').strip() for c in dialog['children'] if c['class']=='Button'}),dialog)
        def close_button(text):
            d=next(w for w in windows() if w['class']=='#32770')
            button=next(c for c in d['children'] if c['class']=='Button' and c['text'].replace('&','').strip()==text)
            l,t,r,b=button['rect'];pg.click((l+r)//2,(t+b)//2);time.sleep(2)
        close_button('لا');check('close-No-keeps-process-running',process.poll() is None,{})
        probe('17-after-declining-close')
        key('alt','f4');time.sleep(1);key('esc');time.sleep(2)
        check('Alt-F4-Escape-keeps-process-running',process.poll() is None,{})
        click('#dwpGenerate');wait_for(lambda s:s.get('resultCount')==8 and not s.get('progress',{}).get('busy'),'generation-after-declining-close',110)
        check('storage-and-generator-work-after-declining-close',True,state());shot('18-generator-after-close-cancel')
        key('alt','f4');time.sleep(1);close_button('موافق');process.wait(timeout=15)
        check('close-Yes-exits-application',process.poll() is not None,{'exitCode':process.returncode})

    finally:
        shot('99-final');stop.set();recorder.join(timeout=35)
        if process and process.poll() is None:process.terminate();process.wait(timeout=20)
        index.write_bytes(original)
        read_events();(OUT/'native-events.json').write_text(json.dumps(parsed,ensure_ascii=False,indent=2),encoding='utf-8')
        report['finished']=time.time();report['checksFailed']=sum(not x['passed'] for x in report['checks']);persist()

try:run()
except Exception as e:
    report['errors'].append(traceback.format_exc());persist();print(traceback.format_exc(),flush=True)
    raise

if report['errors'] or any(not x['passed'] for x in report['checks']):raise SystemExit(1)

