import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
await build({stdin:{contents:"import {createRoot} from 'react-dom/client';import Page from './app/page';createRoot(document.getElementById('app')).render(<Page/>)",loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',minify:true,legalComments:'eof',outfile:'public/lennuleid.js',define:{'process.env.NODE_ENV':'"production"'}})
writeFileSync('public/lennuleid.css',readFileSync('app/globals.css','utf8').replaceAll('url(/','url(./'))
