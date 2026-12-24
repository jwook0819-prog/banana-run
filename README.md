# 한 판 더! 바나나런 · Banana Run

눈사람 왕이 훔쳐 간 크리스마스 선물을 되찾는 크리스마스 탄막 러너. NJ Studio.
Verse8 × VARCO Christmas Game Jam 2026 출품 준비작.

- 플레이: https://jwook0819-prog.github.io/banana-run/
- 조작: 드래그로 이동, 대시 버튼이나 두 번 탭(두 번째 손가락 탭)으로 대시. 키보드는 방향키·WASD와 스페이스, P로 일시정지, M으로 소리. 게임패드 지원
- 5개 챕터와 보스, 엔딩, 무한 모드. 한국어·영어

## 폴더
| 경로 | 내용 |
|---|---|
| `js/config.js` | 챕터, 적, 보스, 강화, 캐릭터, 가격. 숫자 조정은 여기서 |
| `js/game.js` | 게임 규칙(화면·소리와 분리) |
| `js/render.js` `js/ui.js` `js/audio.js` | 그리기, 메뉴·HUD, 소리 |
| `js/save.js` `js/i18n.js` `js/main.js` | 저장, 문구, 입력과 연결 |
| `assets/sprites` → `assets/img` | 원본 PNG → 게임용 WebP. 원본을 바꾸면 `python3 tools/build_assets.py` |
| `docs/PLAN.md` `docs/SOUND.md` | 2.0 플랜, 소리 교체 방법 |

## 시험
```
node tools/test.js     # 규칙·저장·문구·파일 자동 시험
node tools/bot.js 40   # 봇으로 난이도 측정
```

1.x 판은 태그 `v1-legacy`에 있다.
