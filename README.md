# 한 판 더! 바나나런 · Banana Run

눈사람 왕이 훔쳐 간 크리스마스 선물을 되찾는 크리스마스 탄막 러너. NJ Studio.
Verse8 × VARCO Christmas Game Jam 2026 출품 준비작.

- 플레이: https://jwook0819-prog.github.io/banana-run/
- 조작: 드래그로 이동, 게이지가 차면 오른쪽 아래 버튼이나 두 번 탭(두 번째 손가락 탭)으로 필살기. 키보드는 방향키·WASD와 스페이스, P로 일시정지, M으로 소리. 게임패드 지원
- 5개 챕터와 보스, 엔딩, 무한 모드, 캐릭터별 필살기, 난이도별 초대형 최종보스, 합체 강화 5종, 행운 상자, 오늘의 도전, 세계 랭킹(Verse8). 한국어·영어

## 폴더
| 경로 | 내용 |
|---|---|
| `js/config.js` | 챕터, 적, 보스, 강화, 캐릭터, 가격. 숫자 조정은 여기서 |
| `js/game.js` | 게임 규칙(화면·소리와 분리) |
| `js/render.js` `js/ui.js` `js/audio.js` | 그리기, 메뉴·HUD, 소리 |
| `js/save.js` `js/i18n.js` `js/main.js` | 저장, 문구, 입력과 연결 |
| `assets/sprites` → `assets/img` | 원본 PNG → 게임용 WebP. 원본을 바꾸면 `python3 tools/build_assets.py` |
| `docs/PLAN.md` `docs/SOUND.md` | 2.0 플랜, 소리 교체 방법 |

## 난이도와 최종보스
- 쉬움을 깨면 보통, 보통을 깨면 어려움이 열린다(`save.clearLv`). 산타 공방의 높은 단계도 같은 값으로 열린다(`BR.SHOP`의 `gate`)
- 최종보스 그림(`boss_titan`, `boss_dragon`, `boss_krampus`)은 Canva의 AI 이미지 생성으로 만들고 배경을 지웠다. 원본은 `assets/sprites/*.png`(894px)

## 무한 모드의 바퀴
- 챕터 5개가 한 바퀴. 바퀴별 난이도와 보스 색은 `BR.LAPS` 한 곳에서 정한다. 2바퀴 맹독, 3바퀴 용암, 4바퀴부터 심연
- 4바퀴부터는 3바퀴 숫자에 `BR.LAP_UP`을 한 바퀴마다 더한다. 갑자기 뛰는 곳 없이 오르다가 결국 깰 수 없게 된다. 5바퀴부터는 필살기 게이지가 차는 속도(`ult`)도 바퀴마다 절반이 된다(없으면 판의 90%가 무적이라 끝나지 않는다)

## 강화가 쌓이는 방식
- 공방(`BR.SHOP`)에서 올린 값이 기본 능력치이고, 판 안에서 고른 카드(`BR.UPS`)는 그 값 위에 더 쌓인다. 산타 공격력 10, 공방 5단계 14, 공격력 카드 한 장마다 +3.5(14의 25%)
- 실드는 공방만 올려도 저절로 다시 생기고 카드가 더 줄인다(`BR.guardSec`). 하트는 시작 하트보다 세 개까지 더 늘어난다

## 거대 변신과 깜짝 이벤트
- 오너먼트 5개를 모으면 `BR.MEGA` 동안 커져서 나무·눈덩이·적을 몸으로 부순다(`goMega`, `megaStep`, `smash`)
- 챕터마다 한 번 코인 비나 꼬마 행렬(`party`), 보스 뒤에는 코인 러시(`rushT`)가 끝난 다음 선물이 나온다

## 정(애착)
- 캐릭터마다 이름, 정(10단계), 꾸미기, 속마음, 추억이 따로 쌓인다. 숫자는 `js/config.js`의 `BR.BOND`, 대사는 `js/lines.js`
- 정은 줄지 않고 능력치에도 영향이 없다. 설계 이유는 `docs/PLAN-3.0-UX.md`
- 저장: 기기 저장(`js/save.js`)에 더해, 게임 번호(`BR.VERSE`)가 있으면 Verse8 서버에도 저장한다(`js/cloud.js`, `server.js`의 `loadSave`·`putSave`). 두 기록이 다르면 마지막으로 같았던 때부터 달라진 만큼만 합친다. 번호가 없는 공개 주소에서는 이 기기의 브라우저에만 저장되어, 브라우저 기록을 지우면 사라진다

## 세계 랭킹
- 서버: `server.js`(Verse8 Agent8 GameServer 2.x), 연결: `js/rank.js`, SDK 묶음: `js/vendor/gameserver.js`(@agent8/gameserver 2.0.1)
- `js/verse.js`의 게임 번호가 비어 있으면 서버에 붙지 않고 "연결되지 않았어요"를 보여 준다. `.env`에 `VITE_AGENT8_VERSE`가 있으면 `npm run build`가 `dist/`에 번호를 채운다
- 홈 위쪽 트로피 옆 숫자는 무한 모드 내 순위다(무한 모드를 열기 전에는 안 보이고, 기록이 없으면 -)
- 게시판: 쉬움, 보통, 어려움, 무한 모드. 무한 모드는 어려움을 깨야 열리고, 그때 전 세계 랭킹 탭도 나온다. 오늘의 도전은 순위를 매기지 않는다
- 점수는 기기에서 계산한다. 서버는 출발 기록·시간·초당 점수로 불가능한 값만 거른다

## 시험
```
node tools/test.js     # 규칙·저장·문구·파일 자동 시험
node tools/bot.js 40   # 봇으로 난이도 측정
```

1.x 판은 태그 `v1-legacy`에 있다.
