import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const optional=(cmd,args)=>{try{return execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return null}};
const b=await chromium.launch();let browser;try{browser=b.version()}finally{await b.close()}
const font=optional('fc-match',['-f','%{family}|%{style}|%{file}','Arial']);
const file=font?.split('|').at(-1);
const report={version:1,node:process.version,npm:optional('npm',['--version']),platform:process.platform,arch:process.arch,runnerImage:process.env.ImageVersion??null,runnerOS:process.env.ImageOS??null,browser,applicationLock:sha('package-lock.json'),lighthouseLock:sha('tools/lighthouse/package-lock.json'),font:font?{match:font,sha256:file&&fs.existsSync(file)?sha(file):null}:null,scope:'recorded environment, not hermetic build attestation'};
fs.writeFileSync('toolchain-evidence.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
