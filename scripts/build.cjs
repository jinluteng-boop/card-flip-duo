const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src');
const scripts = ['model.js', 'art.js', 'audio.js', 'fun.js', 'ui.js', 'scenes/feed.js', 'scenes/detail.js', 'app.js'];
const assets = {
  'assets/card-sans.ttf': 'font/ttf',
  'assets/slap.mp3': 'audio/mpeg',
  'assets/land.mp3': 'audio/mpeg',
  'assets/success.mp3': 'audio/mpeg',
  'assets/bgm.mp3': 'audio/mpeg'
};
let html = fs.readFileSync(path.join(source, 'shell.html'), 'utf8');
if (!html.includes('<!-- GAME_SCRIPTS -->')) throw new Error('Missing script insertion point');
html = html.replace('<!-- GAME_SCRIPTS -->', scripts.map(name => '<script>\n' + fs.readFileSync(path.join(source, name), 'utf8').trim() + '\n</script>').join('\n'));
for (const [name, mime] of Object.entries(assets)) {
  if (!html.includes(name)) throw new Error('Expected bundled asset was not used: ' + name);
  html = html.replaceAll(name, 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, name)).toString('base64'));
}
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('Built self-contained game:', Buffer.byteLength(html), 'bytes');
