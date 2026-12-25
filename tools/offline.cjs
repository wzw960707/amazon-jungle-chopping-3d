// Run in the project root with node tools/offline.cjs [output.html].
const fs=require('node:fs')
const esbuild=require('esbuild')
const read=path=>fs.readFileSync(path,'utf8')
const out=esbuild.buildSync({entryPoints:['src/main.ts'],bundle:true,format:'iife',platform:'browser',target:'es2022',
  loader:{'.webp':'dataurl','.woff2':'dataurl'},outfile:'forest.js',minify:true,write:false})
const css=out.outputFiles.find(f=>f.path.endsWith('.css')).text
const js=out.outputFiles.find(f=>f.path.endsWith('.js')).text
const notes=read('public/FONT-LICENSE.txt')+'\n\n'+read('node_modules/three/LICENSE')
const page=read('index.html')
  .replace('</head>',()=>'<style>'+css+'</style>\n</head>')
  .replace('<script type="module" src="/src/main.ts"></script>',()=>'<script>'+js.replaceAll(/<\/script/ig,'<\\/script')+'</script>\n<!--\n'+notes.replaceAll('--','—')+'\n-->')
fs.writeFileSync(process.argv[2]||'amazon-forest.html',page)
console.log('offline page',Buffer.byteLength(page),'bytes')
