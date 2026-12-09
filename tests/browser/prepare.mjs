// Local-only deterministic UI scenarios. Never included in the published dist.
import {mkdirSync,copyFileSync,writeFileSync,symlinkSync,rmSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url)),dist=join(root,'dist'),before=join(dist,'qa-before');
const clean=()=>{for(const name of ['qa21.html','qa21-fixtures.json','qa-before'])rmSync(join(dist,name),{force:true,recursive:true});};
if(process.argv.includes('--clean')){clean();process.exit(0);}
clean();mkdirSync(before,{recursive:true});
copyFileSync(new URL('./qa21.html',import.meta.url),join(dist,'qa21.html'));
copyFileSync(new URL('./fixtures.json',import.meta.url),join(dist,'qa21-fixtures.json'));
const sha='5f0854c189db2c04e7a260a1ae425003003d1b8a';
const files=execFileSync('git',['ls-tree','-r','--name-only',sha,'dist'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(p=>/^dist\/[^/]+$/.test(p));
for(const p of files)writeFileSync(join(before,p.slice(5)),execFileSync('git',['show',`${sha}:${p}`],{cwd:root}));
for(const folder of ['assets','vendor'])symlinkSync('../'+folder,join(before,folder),'dir');
console.log('Local QA: /qa21.html. Start sites-preview, load a scenario through its visible controls. Clean with node tests/browser/prepare.mjs --clean before packaging.');
