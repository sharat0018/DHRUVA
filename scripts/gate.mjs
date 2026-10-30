import { execSync } from 'child_process';

console.log('=== STEP 1: Running gate:fast (Lint, Types, Unit & Integration Tests) ===');
execSync('npm run gate:fast', { stdio: 'inherit' });

console.log('=== STEP 2: Running gate:db (Database Triggers, Immutability & RLS) ===');
execSync('npm run gate:db', { stdio: 'inherit' });

console.log('=== STEP 3: Running production build ===');
let attempts = 0;
while (attempts < 3) {
  try {
    attempts++;
    execSync('npx next build', { stdio: 'inherit' });
    console.log('\n>>> FULL GATE PASSED SUCCESSFULLY! <<<\n');
    process.exit(0);
  } catch (err) {
    if (attempts >= 3) {
      console.error('Build failed after 3 attempts.');
      process.exit(1);
    }
    console.log(`Transient EPERM encountered (attempt ${attempts}/3). Retrying after handle release...`);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
  }
}

