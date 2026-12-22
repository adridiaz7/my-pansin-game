// Junta en una carpeta aparte lo que han terminado los agentes y arranca el juego entero.
// `main` no se toca: es un ensayo, y cada vez se empieza de cero desde el último commit de `main`.
//
// Uso: npm run probar                      todas las ramas agente/* sin fusionar
//      npm run probar -- <rama> <rama>     solo esas ramas
//      npm run probar -- --lista           dice qué ramas juntaría, sin hacer nada
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const salir = (mensaje) => {
  console.error(`\n✗ ${mensaje}`);
  process.exit(1);
};

/** Ejecuta git en una carpeta y devuelve si ha ido bien y lo que ha escrito. */
function git(carpeta, ...args) {
  const { status, stdout, stderr } = spawnSync('git', args, { cwd: carpeta, encoding: 'utf8' });
  return { ok: status === 0, salida: `${stdout ?? ''}`.trim(), error: `${stderr ?? ''}`.trim() };
}
function gitSeguro(carpeta, ...args) {
  const { ok, salida, error } = git(carpeta, ...args);
  if (!ok) salir(`git ${args[0]} ha fallado:\n${error || salida}`);
  return salida;
}
/** npm es un .cmd en Windows y necesita consola. Las órdenes son fijas: no llevan nombres de ramas. */
const npm = (carpeta, orden) =>
  spawnSync(`npm ${orden}`, { cwd: carpeta, stdio: 'inherit', shell: true }).status === 0;

// La primera carpeta de la lista es siempre la principal, se lance desde donde se lance.
const principal = gitSeguro('.', 'worktree', 'list', '--porcelain')
  .split('\n')[0]
  .replace('worktree ', '')
  .trim();
const pruebas = join(principal, '.worktrees', 'pruebas');

const args = process.argv.slice(2);
const pedidas = args.filter((arg) => !arg.startsWith('--'));
const ramas = pedidas.length
  ? pedidas
  : gitSeguro(
      principal,
      'for-each-ref',
      '--no-merged=main',
      '--format=%(refname:short)',
      'refs/heads/agente/',
    )
      .split('\n')
      .filter(Boolean);
for (const rama of ramas) {
  if (!git(principal, 'rev-parse', '--verify', '--quiet', `refs/heads/${rama}`).ok) {
    salir(`No existe la rama ${rama}.`);
  }
}

console.log(ramas.length ? 'main +' : 'No hay ramas pendientes: solo main.');
for (const rama of ramas) console.log(`  · ${rama}`);
if (args.includes('--lista')) process.exit(0);

// 1) La carpeta de pruebas, igual que main.
if (!existsSync(pruebas)) {
  gitSeguro(principal, 'worktree', 'add', '--detach', pruebas, 'main');
} else {
  if (gitSeguro(pruebas, 'status', '--porcelain')) {
    salir(`Hay cambios sin guardar en ${pruebas}. No sigo, para no perderlos.`);
  }
  // Sin rama («detached»): las fusiones del ensayo no quedan en ninguna.
  gitSeguro(pruebas, 'checkout', '--quiet', '--detach', 'main');
}

// 2) Las ramas, una a una.
for (const rama of ramas) {
  if (git(pruebas, 'merge', '--no-ff', '--no-edit', rama).ok) continue;
  const choques = git(pruebas, 'diff', '--name-only', '--diff-filter=U').salida;
  git(pruebas, 'merge', '--abort');
  salir(`${rama} choca con lo anterior. main sigue intacto.\n${choques}`);
}

// 3) Las dependencias, solo si faltan o han cambiado.
const instaladas = join(pruebas, 'node_modules', '.package-lock.json');
const fecha = (archivo) => statSync(archivo).mtimeMs;
if (!existsSync(instaladas) || fecha(instaladas) < fecha(join(pruebas, 'package-lock.json'))) {
  if (!npm(pruebas, 'ci --no-audit --no-fund'))
    salir(
      'No se han podido instalar las dependencias. Si el juego está abierto, ciérralo y repite.',
    );
}

// 4) El juego, en el navegador. Se para con Ctrl+C.
console.log('\n✓ Todo junto. Para salir: Ctrl+C\n');
const juego = spawn('npm run dev -- --open', {
  cwd: pruebas,
  stdio: ['inherit', 'inherit', 'pipe'],
  shell: true,
});
// Vite solo deja un servidor por carpeta. Si ya hay uno, sirve lo que se acaba de juntar: basta con
// recargar. Se traduce su aviso en vez de buscar el proceso aquí: él ya comprueba que siga vivo.
let abierto = false;
juego.stderr.on('data', (trozo) => {
  if (abierto) return;
  const aviso = /Found another Vite dev process for this project(?: at (\S+))?/.exec(trozo);
  if (!aviso) return process.stderr.write(trozo);
  abierto = true;
  console.log(`✓ El juego ya estaba abierto. Recarga con Ctrl+F5: ${aviso[1] ?? 'su pestaña'}`);
});
juego.on('close', (codigo) => process.exit(abierto ? 0 : (codigo ?? 0)));
