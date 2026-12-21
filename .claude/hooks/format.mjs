// Hook PostToolUse: pasa Prettier al archivo de código que Claude acaba de editar.
// Claude Code envía los datos de la edición en JSON por la entrada estándar.
import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const CODE = new Set(['.ts', '.js', '.mjs', '.json', '.html', '.css']);
const file = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path;

if (file && CODE.has(extname(file))) {
  const root = resolve(import.meta.dirname, '../..');
  // .prettierignore decide qué archivos se dejan intactos.
  const result = spawnSync(
    process.execPath,
    [resolve(root, 'node_modules/prettier/bin/prettier.cjs'), '--write', '--ignore-unknown', file],
    { cwd: root, encoding: 'utf8' },
  );
  if (result.status !== 0) {
    console.error(`Prettier no pudo formatear ${file}:\n${result.stderr}`);
    process.exit(2); // El código 2 hace que Claude vea el mensaje.
  }
}
