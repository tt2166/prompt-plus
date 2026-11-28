import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const findings = [];

function filesUnder(path) {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((name) => filesUnder(join(path, name)));
}

const files = ['src', 'examples'].flatMap((folder) => filesUnder(join(root, folder))).filter((file) => file.endsWith('.ts') || file.endsWith('.css'));
const note = (file, line, message) => findings.push(`${relative(root, file)}:${line}  ${message}`);

for (const file of files) {
  const isCss = file.endsWith('.css');
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
    const at = index + 1;
    const code = line.replace(/https?:\/\/\S+/g, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''");
    if (/\/\*/.test(code)) note(file, at, 'block comment');
    if (!isCss && /\/\//.test(code)) note(file, at, 'line comment');
    if (!isCss && /[:<,|&=(]\s*any\b|\bas\s+any\b|\bany\s*[\[\]|&>,)]/.test(code)) note(file, at, 'any type');
    if (isCss && /!important/.test(line)) note(file, at, '!important');
    if (isCss && /:active\b/.test(line)) note(file, at, ':active does not fire for touches in iOS Safari');
  });
}

if (findings.length) {
  console.log(findings.join('\n'));
  console.log(`\n${findings.length} finding(s) in ${files.length} file(s)`);
  process.exit(1);
}
console.log(`ok: ${files.length} file(s)`);
