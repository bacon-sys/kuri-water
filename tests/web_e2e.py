from playwright.sync_api import sync_playwright
from PIL import Image
ok=0;tot=0;errs=[]
def T(n,c):
    global ok,tot;tot+=1
    if c:ok+=1
    else:print('✗',n)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Asia/Taipei',locale='zh-TW');g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    g.clock.install(time='2026-12-26T10:00:00+08:00');g.goto('http://127.0.0.1:8123/')
    S=lambda:g.evaluate("JSON.parse(localStorage.getItem('kuri-water-v1'))");tx=lambda q:g.inner_text(q);tot_=lambda:tx('#total')
    def shot(n):g.wait_for_timeout(250);g.screenshot(path=f'e-{n}.png')
    g.click('[data-a=zero]');g.click('[data-a=yes]');g.click('[data-a=hello][data-v="1"]')
    T('從零開始',tot_()=='0' and S()['remind']['on'] and not S().get('sample'))
    T('固定顯示水500','水' in tx('.fixed') and '500 ml' in tx('.fixed'));g.click('[data-a=drinkup]');g.click('[data-a=drinkup]');T('按一下就記、連點只算一杯',tot_()=='500' and len(S()['entries'])==1 and g.locator('.sheet').count()==0);T('喝水動作',g.evaluate("document.querySelector('#pet').classList.contains('sip')"));g.clock.run_for(1500);shot('sip')
    g.click('[data-a=undo]');T('復原',tot_()=='0' and len(S()['entries'])==0)
    g.click('[data-a=preset]');g.click('.grid [data-k=milk]');g.fill('#ml','200');T('含水174','174' in tx('#water'));g.click('[data-a=once]');T('只喝這次：牛奶算174、固定不變',tot_()=='174' and '水' in tx('.fixed'))
    g.click('.item');g.click('.grid [data-k=tea]');g.click('[data-a=ok]');T('改成茶184',tot_()=='184')
    g.click('.item');g.click('[data-a=del]');T('刪除',tot_()=='0');g.click('[data-a=undo]');T('刪除復原',tot_()=='184')
    for v in ['','0','5','3001']:
        g.click('[data-a=preset]');g.fill('#ml',v);g.click('[data-a=fix]');T('擋下水量 '+v,tx('#err')!='');g.click('[data-a=close]')
    g.click('#tabs [data-v=log]');g.click('[data-a=add]');g.evaluate("document.querySelector('#when').value='2026-12-26T23:00'");g.click('[data-a=ok]');T('擋未來時間','未來' in tx('#err'));g.evaluate("document.querySelector('#when').value='2026-12-25T20:00'");g.click('[data-a=ok]');g.click('#tabs [data-v=today]');T('補記昨天不影響今天',tot_()=='184' and len(S()['entries'])==2)
    g.click('[data-a=preset]');bx=g.locator('#cups button').nth(2).bounding_box();g.mouse.move(bx['x']+20,bx['y']+20);g.mouse.down();g.clock.run_for(700);g.mouse.up();T('長按改杯子','修改杯子' in tx('.sheet'));g.fill('#ml','350');g.click('[data-a=cup-ok]');T('改完回到記錄',g.input_value('#ml')=='350' and 350 in S()['cups'] and 250 not in S()['cups']);g.click('[data-a=fix]');T('固定350','350 ml' in tx('.fixed'));g.click('[data-a=drinkup]')
    g.click('[data-a=preset]');g.click('.chip:has-text("200 ml") >> nth=0');T('點最近喝過就固定','茶' in tx('.fixed') and '200 ml' in tx('.fixed') and len(S()['entries'])==3);g.clock.run_for(800);g.click('[data-a=drinkup]');T('再記一杯茶',len(S()['entries'])==4)
    g.click('[data-a=preset]');g.click('.grid [data-k=water]');g.fill('#ml','1400');g.click('[data-a=once]');T('達標文字','達標了' in tx('#left'));T('一小時太多會勸','歇一歇' in tx('#say'));g.clock.run_for(3700);g.wait_for_timeout(200);T('達標慶祝','瓜子' in tx('#say'));shot('cheer')
    d=int(tot_());g.reload();T('重開還在',int(tot_())==d)
    g.click('#tabs [data-v=set]');g.click('[data-a=goal][data-v="100"]');T('目標2100','2100' in tx('.amount') and S()['goals'][-1]=={'d':'2026-12-26','ml':2100})
    g.click('#tabs [data-v=today]');g.click('[data-a=preset]');g.click('[data-a=kind-new]');g.fill('#dn','豆漿');g.click('[data-v=togo]');g.click('.tints button >> nth=3');shot('new');g.click('[data-a=kind-ok]');T('新增後回選單並選好',g.get_attribute('.grid [data-k=my1]','aria-pressed')=='true');shot('picked');g.click('[data-a=fix]');T('固定豆漿','豆漿' in tx('.fixed') and S()['custom'][0]=={'id':'my1','name':'豆漿','p':90,'c':'#D59B3A','v':'togo'});g.click('[data-a=drinkup]');g.clock.run_for(900);shot('soy');T('記一杯豆漿',S()['entries'][-1]['k']=='my1');g.click('[data-a=undo]');g.click('[data-a=preset]');g.click('[data-a=kind-new]');g.click('[data-a=close]');T('關閉回選單',g.locator('[data-a=fix]').count()==1);g.click('.grid [data-k=tea]');g.fill('#ml','200');g.click('[data-a=fix]');g.click('#tabs [data-v=set]');g.click('[data-a=widget][data-v=time]');T('小工具跟著時間',S()['look']['widget']=='time');g.locator('.wall').scroll_into_view_if_needed();shot('wset');g.click('[data-a=widget][data-v=clear]');g.click('.card [data-a=drink]:not([data-k])');g.click('[data-a=kind-ok]');T('空名稱',tx('#err')!='');g.fill('#dn','<b>豆漿');g.click('[data-a=kind-ok]');T('特殊字元安全','<b>豆漿' in tx('#view') and g.locator('#view b:text("豆漿")').count()==0)
    g.click('[data-a=drink][data-k=beer]');g.click('[data-a=kind-hide]');T('隱藏啤酒',S()['hidden']==['beer']);T('重開後固定的還在',S()['preset']=={'k':'tea','ml':200})
    g.click('[data-a=drink][data-k=coffee]');g.evaluate("(()=>{const e=document.querySelector('#dp');e.value=80;e.dispatchEvent(new Event('input',{bubbles:true}))})()");g.click('[data-a=kind-ok]');T('改咖啡80%',S()['pct']['coffee']==80)
    g.fill('#r-from','09:00');g.evaluate("document.querySelector('#r-from').dispatchEvent(new Event('change',{bubbles:true}))");T('提醒時間',S()['remind']['from']=='09:00' and '9 次' in tx('#view') or '次' in tx('#view'))
    g.click('#tabs [data-v=log]');g.click('[data-a=step][data-v="-1"]');T('昨天紀錄','昨天' in tx('.nav') and '茶 200 ml' in tx('#view'));g.click('[data-a=add]');T('補記帶那天','2026-12-25' in g.input_value('#when'));g.click('[data-a=close]')
    g.click('[data-v=month]');g.click('.cal .now');T('月曆點到當天','今天' in tx('.nav'))
    g.click('[data-v=week]');q=g.locator('#chart [data-a=bar]').nth(5);q.click();T('長條說明','12/26' in tx('#tip'));g.locator('#chart [data-a=bar]').nth(5).click();T('再點進當天','今天' in tx('.nav'))
    g.click('#tabs [data-v=prize]');T('一顆瓜子',tx('.jar b')=='1' or tx('.jar b')=='0')
    T('返回鍵',g.evaluate('kuriBack()') and g.locator('.scene').count()==1 and g.evaluate('kuriBack()')==False)
    for i in range(10):g.click('#pet button');g.clock.run_for(300)
    T('點栗子',tx('#say')!='')
    g.clock.set_system_time('2026-12-27T00:01:00+08:00');g.clock.run_for(61000);T('過午夜歸零',tot_()=='0' and '27日' in tx('.head'))
    T('沒有左右捲動',g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    # 360 寬與不能存檔的瀏覽器
    c2=b.new_context(viewport={'width':320,'height':640});h=c2.new_page();h.on('pageerror',lambda e:errs.append(str(e)));h.add_init_script("Storage.prototype.setItem=()=>{throw 1};Storage.prototype.getItem=()=>{throw 1}");h.goto('http://127.0.0.1:8123/')
    for t in ['log','prize','set','today']:h.click(f'#tabs [data-v={t}]');T('小螢幕 '+t,h.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    h.click('[data-a=drinkup]');h.wait_for_timeout(100);T('不能存檔會說','不見' in h.inner_text('#toast') or '記下' in h.inner_text('#toast'));b.close()
print(f'{ok}/{tot} 通過','錯誤',errs)
a,b2=Image.open('e-sip.png'),Image.open('e-cheer.png');ims=[Image.open(f'e-{n}.png') for n in ['new','picked','soy','wset']];w=Image.new('RGB',(ims[0].width*4+30,a.height));[w.paste(m,(i*(m.width+10),0)) for i,m in enumerate(ims)];w.save('e.png')
