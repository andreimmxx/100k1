import { spawnSync } from 'node:child_process';

const windows = process.platform === 'win32';
const command = windows ? 'gradlew.bat' : './gradlew';
const result = spawnSync(command, ['assembleDebug'], { cwd: 'android', stdio: 'inherit', shell: windows });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);
