# 소리 안내

주요 효과음 20개와 챕터 환경음 5개는 VARCO Sound로 만든 파일(`assets/audio/varco/`), 나머지 효과음은 `js/audio.js`의 합성음, 배경음악은 파일이다. `manifest.json`에서 이름을 지우면 그 소리는 합성음으로 돌아간다.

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

## 배경음악
2026-12-25부터 파일을 쓴다(대표 지시). 곡, 라이선스, 원본 주소는 `assets/audio/CREDITS.md`에 있고 게임 안에서는 설정 > 소리 출처에 보인다. 출처 표기가 의무라 이 화면을 지우면 안 된다.
- `manifest.json`의 `"bgm_이름": { "f": "bgm/파일.mp3", "loop": [시작초, 끝초] }`에서 loop 구간만 반복하고, 그 앞은 처음 한 번만 나온다. 반복 구간 뒤에 앞부분을 조금 더 붙여 두어 MP3의 앞뒤 여백이 들리지 않는다
- 곡을 바꾸면 `CREDITS.md`와 `js/config.js`의 `BR.BGM_CREDITS`도 같이 고친다
- 파일 크기는 -25 LUFS 안팎으로 맞췄다. 더 키우면 작은 효과음이 묻힌다
- 파일을 못 받으면 `js/audio.js`의 합성 캐럴(저작권이 끝난 가락)이 대신 나온다
