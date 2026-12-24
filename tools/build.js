#!/usr/bin/env node
/* Verse8 배포본 만들기: 필요한 파일만 dist/로 복사하고 .env의 게임 번호를 넣는다 */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'dist');
const env = fs.existsSync(path.join(ROOT, '.env')) ? fs.readFileSync(path.join(ROOT, '.env'), 'utf8') : '';
const verse = (process.env.VITE_AGENT8_VERSE || (env.match(/^VITE_AGENT8_VERSE=(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
if (verse && !/^[\w.\-]+$/.test(verse)) throw new Error('VITE_AGENT8_VERSE 값이 이상합니다');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
for (const f of ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets/img', 'assets/fonts', 'assets/icons', 'assets/audio']) fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
fs.writeFileSync(path.join(OUT, 'js/verse.js'), "BR.VERSE = '" + verse + "';\n");
console.log('dist 완성, 랭킹 서버:', verse || '없음');
