const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
for(const file of ['mobile/core.js','mobile/model.js','mobile/engine.js','mobile/view.js','mobile/archive.js','mobile/audio.js','mobile/scenes/feed.js','mobile/scenes/detail.js','mobile/assets/squishy-sans.ttf','mobile/assets/bgm.mp3','mobile/assets/plop.mp3']){
  if(!fs.existsSync(path.join(root,file)))throw new Error('Missing local resource: '+file);
}
fs.copyFileSync(path.join(root,'mobile/web-shell.html'),path.join(root,'index.html'));
console.log('Built portrait browser edition. Official Douyin packaging remains a separate authenticated CLI step.');
