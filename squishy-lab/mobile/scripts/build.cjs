const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const mobile=path.join(root,'mobile');
const {version}=JSON.parse(fs.readFileSync(path.join(mobile,'package.json'),'utf8'));
if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Invalid browser release version');
const publicPath='web/'+version;
const files=['package.json','web.js','core.js','model.js','catalog.js','geometry.js','engine.js','crust.js','view.js','archive.js','audio.js','scenes/feed.js','scenes/detail.js','assets/squishy-sans.ttf','assets/bgm.mp3','assets/plop.mp3','assets/crack.mp3','assets/FONT_LICENSE.txt'];
for(const file of files){
  const source=path.join(mobile,file);
  if(!fs.existsSync(source))throw new Error('Missing local resource: '+file);
  const target=path.join(root,publicPath,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target);
}
const html=fs.readFileSync(path.join(mobile,'web-shell.html'),'utf8')
  .replaceAll('./mobile/assets/','./'+publicPath+'/assets/')
  .replace(/\.\/mobile\/web\.js(?:\?v=[^"']+)?/g,'./'+publicPath+'/web.js');
fs.writeFileSync(path.join(root,'index.html'),html);
console.log('Built portrait browser edition '+version+' with versioned local assets. Official Douyin packaging is separate.');
