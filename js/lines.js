/* 캐릭터의 성격: 상황별 대사와 속마음. [한국어, 영어] */
'use strict';
(function (g) {
  const BR = g.BR;
  BR.LINES = {
    "santa": {
      "meet": [
        "안녕! 트리의 별을 찾으러 갈 건데, 같이 가 줄래? 먼저, 내 이름을 지어 줘!",
        "Hi! I'm off to find the tree star. Come with me? First, give me a name!"
      ],
      "named": [
        "{n}! 듣기만 해도 힘이 나는걸?",
        "{n}! That name makes me feel brave."
      ],
      "hi": [
        "왔구나! 신발 끈 다 묶어 놨어.",
        "There you are! My laces are tied."
      ],
      "day": [
        "새로운 하루야! 오늘도 같이 달리자.",
        "A new day! Let's run together."
      ],
      "miss": [
        "와, 반가워! 그동안 잘 지냈어?",
        "So good to see you! How have you been?"
      ],
      "after": [
        "같이 달리니까 역시 좋다!",
        "Running with you is the best!"
      ],
      "poke1": [
        "하하, 간지러워!",
        "Haha, that tickles!"
      ],
      "poke2": [
        "배에 힘 줬어. 티 나?",
        "I'm flexing. Can you tell?"
      ],
      "poke3": [
        "네가 있으면 든든해.",
        "I feel safe with you around."
      ],
      "lose": [
        "괜찮아, 다친 덴 없어. 한 번 더 갈까?",
        "I'm fine, really. One more try?"
      ],
      "close": [
        "거의 다 이겼는데! 다음엔 꼭 잡자.",
        "We nearly had it! Next time for sure."
      ],
      "best": [
        "우리 신기록이야! 너 정말 대단해!",
        "Our new record! You're amazing!"
      ],
      "win": [
        "해냈어! 우리가 크리스마스를 구했어!",
        "We did it! We saved Christmas!"
      ],
      "start": [
        "가 보자!",
        "Let's go!"
      ],
      "boss": [
        "내 뒤에 있어!",
        "Stay behind me!"
      ],
      "last": [
        "아직 달릴 수 있어!",
        "I can still run!"
      ],
      "down": [
        "우리가 이겼어!",
        "We won!"
      ],
      "gold": [
        "저거 잡자!",
        "Let's get it!"
      ],
      "s1": [
        "사실 난 달리기가 느려서 놀림받던 바나나였어. 그래도 네가 날 골라 줬지.",
        "I used to be teased for being slow. But you picked me anyway."
      ],
      "s2": [
        "이 모자는 산타 할아버지가 준 거야. '포기하지 않는 아이에게'라고 적혀 있어.",
        "Santa gave me this hat. Inside it says: for the one who never gives up."
      ],
      "s3": [
        "선물을 다 찾으면 뭘 받고 싶냐고? 난 이미 받았어. 너라는 친구.",
        "What present do I want? I already have it. A friend like you."
      ],
      "ult": [
        "선물 받아라!",
        "Special delivery!"
      ]
    },
    "rudolph": {
      "meet": [
        "저, 저기... 나도 같이 달려도 돼? 길은 내가 밝혀 줄게! 나를 뭐라고 부를래?",
        "Um... may I run with you? I can light the way! What will you call me?"
      ],
      "named": [
        "{n}... 헤헤, 코가 더 빨개졌어.",
        "{n}... hehe, my nose just got redder."
      ],
      "hi": [
        "앗, 왔다! 기다리는 동안 코 닦아 놨어.",
        "Oh, you're here! I polished my nose."
      ],
      "day": [
        "오늘도 와 줬네! 코가 반짝거려.",
        "You came today too! My nose is glowing."
      ],
      "miss": [
        "와아, 진짜 너야? 정말 반가워!",
        "Wow, is it really you? I'm so happy!"
      ],
      "after": [
        "나, 아까 좀 멋있었지?",
        "Was I a little bit cool back there?"
      ],
      "poke1": [
        "앗, 코는 눌러도 소리 안 나!",
        "Eek, my nose doesn't beep!"
      ],
      "poke2": [
        "뿔은 살살 만져 줘.",
        "Gentle with the antlers, please."
      ],
      "poke3": [
        "너랑 있으면 덜 떨려.",
        "I'm less nervous with you."
      ],
      "lose": [
        "조금 무서웠지만... 또 할 수 있어!",
        "A bit scary... but I can go again!"
      ],
      "close": [
        "조금만 더였는데! 나 이제 안 무서워.",
        "So close! I'm not scared anymore."
      ],
      "best": [
        "우리가 이렇게 멀리 왔어?!",
        "We made it this far?!"
      ],
      "win": [
        "내 코가 길을 밝혔어! 우리가 해냈어!",
        "My nose lit the way! We did it!"
      ],
      "start": [
        "따, 따라와!",
        "F-follow me!"
      ],
      "boss": [
        "안 무서워, 안 무서워!",
        "Not scared, not scared!"
      ],
      "last": [
        "조금만 더 힘내자!",
        "Just a little more!"
      ],
      "down": [
        "내가 해냈어?!",
        "I did it?!"
      ],
      "gold": [
        "반짝거려!",
        "It's shiny!"
      ],
      "s1": [
        "다들 내 코를 보고 웃었어. 그래서 밤에만 달렸지.",
        "Everyone laughed at my nose. So I only ran at night."
      ],
      "s2": [
        "안개 낀 날, 처음으로 누가 '네 빛이 필요해'라고 했어. 그날부터 이 코가 좋아.",
        "One foggy day someone said: we need your light. I've loved my nose since."
      ],
      "s3": [
        "이젠 낮에도 달려. 네가 내 빛을 예쁘다고 해 줬으니까.",
        "I run in daylight now. You make me proud of my light."
      ],
      "ult": [
        "빛나라, 내 코!",
        "Shine, my nose!"
      ]
    },
    "mint": {
      "meet": [
        "흠, 네가 새 파트너야? 뭐, 나쁘지 않네. 이름 정도는 짓게 해 줄게.",
        "Hm, so you're my new partner? Not bad. Fine, you may name me."
      ],
      "named": [
        "{n}? ...뭐, 꽤 괜찮네.",
        "{n}? ...Okay, not terrible."
      ],
      "hi": [
        "왔어? 딱히 기다린 건 아니야.",
        "Oh, you. I wasn't waiting or anything."
      ],
      "day": [
        "오늘도 왔네. 몸은 풀어 놨어.",
        "Here again today. I'm warmed up."
      ],
      "miss": [
        "어, 왔네! ...흠, 반갑긴 하네.",
        "Oh, it's you! ...Fine, I'm glad."
      ],
      "after": [
        "방금 건 좀 호흡이 맞았어.",
        "We were pretty in sync just now."
      ],
      "poke1": [
        "목도리 구겨지거든?",
        "You'll wrinkle my scarf."
      ],
      "poke2": [
        "시원하지? 민트라서 그래.",
        "Cool, right? It's the mint."
      ],
      "poke3": [
        "...한 번 더 눌러도 돼.",
        "...You can poke me again."
      ],
      "lose": [
        "이번 건 연습이야. 다시.",
        "That was practice. Again."
      ],
      "close": [
        "다 잡은 거였는데. 바로 다시 가.",
        "That was ours. Go again, now."
      ],
      "best": [
        "신기록? 당연하지. ...잘했어.",
        "New record? Naturally. ...Well done."
      ],
      "win": [
        "끝났네. 너랑이라서 된 거야.",
        "It's done. It worked because of you."
      ],
      "start": [
        "늦지 마.",
        "Keep up."
      ],
      "boss": [
        "얼려 줄게.",
        "Time to freeze."
      ],
      "last": [
        "이 정도쯤이야.",
        "This is nothing."
      ],
      "down": [
        "시시하네.",
        "Too easy."
      ],
      "gold": [
        "놓치지 마.",
        "Don't miss it."
      ],
      "s1": [
        "혼자 달리는 게 편했어. 실망할 일이 없으니까.",
        "Running alone was easier. No one to let me down."
      ],
      "s2": [
        "이 목도리, 예전 친구가 떠 준 거야. 추위를 안 타는데도 매일 하고 다녀.",
        "An old friend knitted this scarf. I don't feel cold, but I wear it every day."
      ],
      "s3": [
        "인정할게. 너랑 달리는 게 혼자보다 좋아. 두 번은 말 안 해.",
        "I admit it. Running with you beats running alone. I won't say it twice."
      ],
      "ult": [
        "전부 얼어라.",
        "Freeze. All of you."
      ]
    },
    "gold": {
      "meet": [
        "눈이 부시지? 이 몸이 바로 황금 바나나! 왕에게 어울리는 이름을 바쳐라!",
        "Dazzled? I am the Golden Banana! Offer me a name fit for a king!"
      ],
      "named": [
        "{n}! 왕국에 널리 알리도록 하지!",
        "{n}! Let it be known across the kingdom!"
      ],
      "hi": [
        "오, 나의 벗! 왕관은 이미 닦아 두었다.",
        "Ah, my friend! The crown is polished."
      ],
      "day": [
        "새 아침이로다! 짐이 앞장서지.",
        "A new morning! I shall lead."
      ],
      "miss": [
        "드디어 왔구나! 잔치를 열어야겠다!",
        "At last! This calls for a feast!"
      ],
      "after": [
        "짐의 달리기, 훌륭했지? 너도 훌륭했다.",
        "Was I not splendid? You were too."
      ],
      "poke1": [
        "무엄하... 아니, 시원하구나.",
        "How dare... oh, that's nice."
      ],
      "poke2": [
        "망토는 비단이다. 진짜다.",
        "The cape is silk. Truly."
      ],
      "poke3": [
        "너만은 특별히 허락하지.",
        "Only you may do that."
      ],
      "lose": [
        "왕도 가끔은 넘어지는 법.",
        "Even kings trip sometimes."
      ],
      "close": [
        "거의 무릎 꿇렸거늘! 다시 가자!",
        "It almost knelt! Once more!"
      ],
      "best": [
        "역사에 남을 기록이다! 우리 둘의!",
        "A record for history! Ours!"
      ],
      "win": [
        "크리스마스를 온 백성에게 돌려주노라!",
        "I return Christmas to the people!"
      ],
      "start": [
        "짐을 따르라!",
        "Follow me!"
      ],
      "boss": [
        "왕은 하나면 된다!",
        "One king is enough!"
      ],
      "last": [
        "왕은 쓰러지지 않는다!",
        "Kings don't fall!"
      ],
      "down": [
        "보았느냐!",
        "Behold!"
      ],
      "gold": [
        "황금은 내 것!",
        "Gold is mine!"
      ],
      "s1": [
        "비밀인데, 이 금빛은 노란 물감이었어. 처음엔.",
        "A secret: this gold was yellow paint. At first."
      ],
      "s2": [
        "모두가 날 믿는 척해 줬어. 그래서 진짜로 빛나고 싶어졌지.",
        "Everyone pretended to believe me. So I wanted to truly shine."
      ],
      "s3": [
        "이제 물감은 다 지워졌는데도 빛나. 네가 믿어 줘서 그런가 봐.",
        "The paint is long gone, and I still shine. Maybe because you believed."
      ],
      "ult": [
        "황금 비를 내려라!",
        "Let gold rain!"
      ]
    }
  };
  BR.NAMES = {"santa": [["나나", "Nana"], ["바니", "Barney"], ["몽이", "Sunny"]], "rudolph": [["반짝이", "Sparky"], ["코코", "Coco"], ["루루", "Lulu"]], "mint": [["민이", "Minty"], ["쿨이", "Frost"], ["하루", "Haru"]], "gold": [["킹이", "King"], ["금동이", "Goldie"], ["레오", "Leo"]]};
  const at = a => a[BR.lang === 'en' ? 1 : 0];
  BR.nameOf = i => BR.save.d.bond[i].name || BR.t('c_' + BR.CHARS[i].id);
  BR.line = (i, k) => at(BR.LINES[BR.CHARS[i].id][k]).split('{n}').join(BR.nameOf(i));
  BR.names = i => BR.NAMES[BR.CHARS[i].id].map(at);
})(typeof window !== 'undefined' ? window : globalThis);
