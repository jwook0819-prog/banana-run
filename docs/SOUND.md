# 소리 안내

기본 소리는 전부 `js/audio.js`가 즉석에서 합성한다(음원 파일 없음). VARCO Sound로 만든 파일을 넣으면 같은 이름의 소리가 그 파일로 바뀐다.

## 파일 넣는 법
1. 파일을 `assets/audio/`에 넣는다(mp3 권장, 효과음은 1초 안팎, 환경음·음악은 이어지는 반복 음원).
2. `assets/audio/manifest.json`에 `"이름": "파일명"`을 적는다. 적지 않은 소리는 합성음 그대로 나온다.
```json
{ "step_snow": "step_snow.mp3", "amb_wind": "amb_wind.mp3", "bgm_jingle": "bgm_jingle.mp3" }
```

## VARCO Award용 우선순위와 프롬프트
심사 기준은 효과음과 환경음이고 음악은 가산 요소다. 위에서부터 바꾸는 것이 효과가 크다.

| 이름 | 쓰이는 곳 | 프롬프트 |
|---|---|---|
| `amb_wind` | 1챕터 눈꽃 마을 | Seamless loop ambience of a snowy Christmas village: soft cold wind, faint distant sleigh bells |
| `amb_night` | 5챕터 눈사람 왕의 밤 | Seamless loop ambience of a magical frozen night: low icy wind, shimmering ice crystals, distant eerie howl |
| `amb_waves` | 3챕터 해변 | Seamless loop ambience of gentle waves under a wooden boardwalk, a few seagulls |
| `amb_birds` | 2챕터 벚꽃 길 | Seamless loop ambience of a spring path with light breeze and small birds chirping |
| `amb_leaves` | 4챕터 단풍 숲 | Seamless loop ambience of an autumn forest, dry leaves rustling and swirling |
| `amb_fire` | 타이틀 | Seamless loop ambience of a crackling fireplace with faint snow wind outside the window |
| `step_snow` | 눈길 발소리 | One very short crisp boot step crunching on fresh snow, dry, no reverb |
| `step_wood` `step_grass` `step_leaf` | 땅마다 발소리 | One very short cartoon footstep on a wooden boardwalk / soft grass / dry autumn leaves |
| `gift` | 선물 상자 열기 | Christmas gift box being unwrapped: paper rip, lid pop, magical sparkle chime |
| `tree` | 트리 점등 | A big Christmas tree lighting up: rising sparkle, warm bells, short joyful shimmer |
| `sleigh` | 산타 썰매 | Santa's sleigh flying past from left to right with jingling sleigh bells, 2.5 seconds |
| `bosswarn` | 보스 경고 | Playful but ominous horn warning for a giant evil snowman, 1.7 seconds |
| `bossdown` | 보스 처치 | Giant snowman crumbling into snow, followed by a triumphant bell flourish |
| `roll` | 눈덩이 굴러옴 | A huge snowball rolling fast downhill, heavy rumble, 1.5 seconds |
| `ultready` `fever` | 필살기 준비, 발동 | Bright charged-up chime / Epic magical burst with sleigh bells |
| `shatter` `meteorfall` `pop` | 민트 필살기 마무리, 황금 바나나 비, 폭죽 | Huge ice shattering / Golden meteor impact / Tiny firecracker pop |
| `beamwarn` `beamfire` | 최종보스 빛기둥 예고, 발사 | Short warning beeps / Massive energy beam blast |
| `hurt` `block` | 피격, 실드 | Cartoon bonk with a soft thud / Ice shield shattering, bright and short |
| `coin` `near` `kill` | 코인, 아슬, 처치 | Tiny bright coin chime / tiny glass ping whoosh / soft snowball pop |
| `item_heart` `item_star` `item_candy` `item_clock` `item_cocoa` | 아이템별 사용 소리 | Warm heartbeat and chime / Magic ice shield forming / Sugary power-up / Clock ticking then time slowing down / Hot cocoa bubbling, cozy |
| `poke` `bondup` | 캐릭터를 톡 누름, 정이 깊어짐 | Tiny cute squeak / Warm heartfelt bell rise |
| `buffend` | 지속 효과 끝 | Very short soft power-down |
| `evolve` | 합체 강화 | Magical fusion power-up: rising sparkle, deep boom, bright bells |
| `reveal` `jackpot` | 행운 상자 공개, 대박 | Single bright reveal chime / Joyful jackpot fanfare with sleigh bells, 1.5 seconds |
| `goldin` `goldkill` | 황금 몬스터 등장, 처치 | Twinkling golden arrival / Shower of gold sparkles |
| `levelup` `streak` | 레벨 업, 연속 처치 | Short cheerful level-up chime / Quick rising bell combo |
| `bell` | 징글벨 강화 | One clear golden hand bell ring with a soft shockwave |
| `bgm_jingle` `bgm_boss` 외 | 음악 | 음악 이름: jingle, deck, wish, rest, carol, silent, boss |

## 음악 출처
Jingle Bells(1857), Deck the Halls(민요), We Wish You a Merry Christmas(민요), God Rest Ye Merry, Gentlemen(민요), Carol of the Bells(M. Leontovych, 1916, 악기 연주만 사용), Silent Night(1818). 저작권 보호 기간이 끝난 가락을 코드로 직접 편곡했다. 다른 사람의 녹음이나 편곡은 쓰지 않았다.
