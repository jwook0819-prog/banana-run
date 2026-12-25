#!/usr/bin/env node
/* Verse8 배포본 만들기: 필요한 파일만 dist/로 복사하고 .env의 게임 번호를 넣는다.
   index.html 말고는 모두 내용에서 뽑은 이름의 폴더(v-xxxxxxxx/)에 넣는다. Verse8은 같은 주소의 파일을 하루까지 옛것으로 내보내므로, 주소가 바뀌어야 새 버전이 바로 나온다 */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'dist');
const env = fs.existsSync(path.join(ROOT, '.env')) ? fs.readFileSync(path.join(ROOT, '.env'), 'utf8') : '';
const verse = (process.env.VITE_AGENT8_VERSE || (env.match(/^VITE_AGENT8_VERSE=(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
if (verse && !/^[\w.\-]+$/.test(verse)) throw new Error('VITE_AGENT8_VERSE 값이 이상합니다');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
const TMP = path.join(OUT, 'tmp'), walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]).sort();
for (const f of ['css', 'js', 'assets/img', 'assets/fonts', 'assets/icons', 'assets/audio']) fs.cpSync(path.join(ROOT, f), path.join(TMP, f), { recursive: true });
fs.writeFileSync(path.join(TMP, 'js/verse.js'), "BR.VERSE = '" + verse + "';\n");
const h = crypto.createHash('sha1'); for (const f of walk(TMP)) h.update(path.relative(TMP, f)).update(fs.readFileSync(f)); const V = 'v-' + h.digest('hex').slice(0, 8);
fs.renameSync(TMP, path.join(OUT, V));
const move = s => s.replace(/(['"])((?:assets|js|css)\/)/g, '$1' + V + '/$2');
for (const f of ['index.html', 'manifest.webmanifest']) fs.writeFileSync(path.join(OUT, f), move(fs.readFileSync(path.join(ROOT, f), 'utf8')));
for (const f of fs.readdirSync(path.join(OUT, V, 'js')).filter(f => f.endsWith('.js'))) { const p = path.join(OUT, V, 'js', f); fs.writeFileSync(p, move(fs.readFileSync(p, 'utf8'))); }
console.log('dist 완성', V, '랭킹 서버:', verse || '없음');
