#!/usr/bin/env python3
"""assets/sprites/*.png(원본) -> assets/img/*.webp(게임이 읽는 파일).
원본 그림을 바꾸면 다시 실행한다:  python3 tools/build_assets.py   (필요: pillow)"""
import glob
import os

from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = ROOT + '/assets/sprites/', ROOT + '/assets/img/'
os.makedirs(OUT, exist_ok=True)

# 길 배경: 밝기 배수, 색 진하기, 섞을 빛 색, 섞는 비율
ROAD = {
    'winter': (2.02, 1.0, (240, 248, 255), .34),
    'spring': (2.05, 1.6, (255, 226, 236), .24),
    'summer': (2.1, 1.6, (255, 240, 205), .22),
    'autumn': (2.1, 1.35, (255, 226, 180), .20),
}
SKIP = {'hud_star', 'hud_heart', 'hud_shield', 'hud_candy', 'hud_coin', 'hud_dash', 'title_emblem', 'item_pad', 'item_peel'}


FINAL = {'boss_titan', 'boss_dragon', 'boss_krampus'}   # 화면 폭보다 크게 그리는 최종보스


def size_of(name):
    if name in FINAL:
        return 894
    if name.startswith('boss_'):
        return 512
    if name.startswith('item_'):
        return 192
    if name.startswith('player_') and name.endswith('_front'):
        return 480
    return 352


total = 0
for f in sorted(glob.glob(SRC + '*.png')):
    n = os.path.basename(f)[:-4]
    if n in SKIP:
        continue
    im = Image.open(f)
    if n.startswith('bg_road_'):
        b, c, tint, mix = ROAD[n[8:]]
        im = im.convert('RGB')
        im = ImageEnhance.Brightness(im).enhance(b)
        im = ImageEnhance.Color(im).enhance(c)
        im = Image.blend(im, Image.new('RGB', im.size, tint), mix)
        q = 80
    elif n == 'title_keyart':
        im, q = im.convert('RGB'), 86
    else:
        s = size_of(n)
        im = im.convert('RGBA').resize((s, s), Image.LANCZOS)
        q = 84
    im.save(OUT + n + '.webp', quality=q, method=6)
    total += os.path.getsize(OUT + n + '.webp')
print('files', len(glob.glob(OUT + '*.webp')), 'KB', total // 1024)
