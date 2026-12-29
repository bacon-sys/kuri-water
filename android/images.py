#!/usr/bin/env python3
"""用 web/kuri.js 畫出小工具和通知要用的栗子圖。改了畫法後執行：python3 android/images.py（要有 playwright、Pillow）"""
import base64, io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; OUT = R / 'android/res/drawable-nodpi'
POSES = {'sit': 'pose:0', 'sip': 'pose:12', 'happy': 'pose:10', 'wave': 'pose:4', 'sleep': 'pose:0,asleep:true'}
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(device_scale_factor=2); g.set_content('<body></body>'); g.add_script_tag(path=str(R / 'web/kuri.js'))
    def grab(n, js, mx, crop=True):
        u = g.evaluate("()=>{const c=document.createElement('canvas');" + js + ";return c.toDataURL('image/png')}"); im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
        if crop: im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox())
        if n.startswith('k_head'): s = max(im.size); q = Image.new('RGBA', (s, s)); q.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); im = q
        im.thumbnail((mx, mx), Image.LANCZOS); im.save(OUT / f'{n}.webp', quality=86, method=6); print(n, im.size)
    for w in ['', 'scarf', 'shades', 'hat']:
        for n, d in POSES.items(): grab(f'k_{n}' + (w and '_' + w), "Kuri.draw(c,{seeds:0,%s%s})" % (d, w and f',{w}:true'), 420)
        if w != 'scarf': grab('k_head' + (w and '_' + w), "c.style.width=c.style.height='220px';document.body.append(c);Kuri.icon(c,{%s});c.remove()" % (w and f'{w}:true'), 432)
    for d in ['plant', 'lantern', 'wheel', 'hut']: grab('d_' + d, f"Kuri.prop(c,'{d}')", 250, False)
    b.close()
