const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const repo=path.resolve(root,'..');
let html=fs.readFileSync(path.join(root,'src/shell.html'),'utf8');
if(!html.includes('<!-- STYLES -->')||!html.includes('<!-- SCRIPTS -->'))throw new Error('Missing build insertion marker');
html=html.replace('<!-- STYLES -->','<style>\n'+fs.readFileSync(path.join(root,'src/styles.css'),'utf8')+'\n</style>');
const scripts=[path.join(root,'src/catalog.js'),path.join(root,'src/engine.js'),path.join(repo,'src/audio.js'),path.join(root,'src/app.js')];
html=html.replace('<!-- SCRIPTS -->',scripts.map(p=>'<script>\n'+fs.readFileSync(p,'utf8')+'\n</script>').join('\n'));
const assets=[['assets/squishy-sans.ttf',path.join(root,'assets/squishy-sans.ttf'),'font/ttf'],['../assets/bgm.mp3',path.join(repo,'assets/bgm.mp3'),'audio/mpeg']];
for(const [key,file,mime] of assets){if(!html.includes(key))throw new Error('Bundled asset not referenced: '+key);html=html.replaceAll(key,'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64'));}
const license=fs.readFileSync(path.join(repo,'FONT_LICENSE.txt'),'utf8');
html=html.replace('</body>','<script type="text/plain" id="font-license">'+license.replaceAll('</script','< /script')+'</script>\n</body>');
fs.writeFileSync(path.join(root,'index.html'),html);
console.log('Built squishy-lab/index.html:',Buffer.byteLength(html),'bytes');
