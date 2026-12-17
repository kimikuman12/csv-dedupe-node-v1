// Writes the judged entry text: a short Node program (main.mjs) that
// deduplicates CSV rows. Zero dependencies; plain JS in a .ts file.
import { writeFileSync, mkdirSync } from "node:fs";

const entry = `import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
// Fast CSV dedupe: one read/split/pass/join/write, one Set lookup per row.
// Rows compare as whole lines: quoted commas need no parsing.
const ids=process.argv[2]?[process.argv[2]]
 :readdirSync('/input').filter(f=>f.endsWith('.in')).map(f=>f.slice(0,-3));
mkdirSync('/output',{recursive:true});
for(const id of ids){
 let text=readFileSync(\`/input/\${id}.in\`,'utf8');
 if(text.includes('\\r'))text=text.replaceAll('\\r\\n','\\n').replace(/\\r$/,'');
 const lines=text.split('\\n');
 if(lines.at(-1)==='')lines.pop(); // ignore single trailing empty line
 const seen=new Set(),out=lines.slice(0,1); // header once, unchanged
 for(let i=1;i<lines.length;i++){
  const n=seen.size;
  seen.add(lines[i]); // size grows only on a first occurrence
  if(seen.size>n)out.push(lines[i]); // keep it, in original order
 }
 writeFileSync(\`/output/\${id}.out\`,out.length?out.join('\\n')+'\\n':'');
}
`;

const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(dir, { recursive: true });
writeFileSync(dir + "/entry.txt", entry);
