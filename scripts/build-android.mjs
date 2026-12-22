#!/usr/bin/env node
// Build, sign, and verify the APK that is uploaded to Uptodown.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { homedir, platform } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const android = join(root, 'android');
const isWindows = platform() === 'win32';

function run(command, args, options = {}) {
  console.log(`> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { stdio: 'inherit', shell: isWindows, ...options });
  if (result.error || result.status !== 0) {
    if (result.error) console.error(result.error.message);
    process.exit(result.status || 1);
  }
}

function javaVersion(home) {
  const binary = join(home, 'bin', isWindows ? 'java.exe' : 'java');
  if (!existsSync(binary)) return 0;
  const result = spawnSync(binary, ['-version'], { encoding: 'utf8' });
  const version = `${result.stdout || ''}${result.stderr || ''}`.match(/version "(\d+)/);
  return version ? Number(version[1]) : 0;
}

function findJavaHome() {
  const candidates = [process.env.FROSTPINE_JAVA_HOME, process.env.JAVA_HOME];
  if (platform() === 'darwin') {
    candidates.push('/Applications/Android Studio.app/Contents/jbr/Contents/Home');
  }
  const tools = join(root, '.tools');
  if (existsSync(tools)) {
    for (const entry of readdirSync(tools)) {
      if (entry.startsWith('jdk-21')) {
        candidates.push(join(tools, entry, 'Contents', 'Home'), join(tools, entry));
      }
    }
  }
  return candidates.find((home) => home && javaVersion(home) >= 21);
}

function findAndroidSdk() {
  const localProperties = join(android, 'local.properties');
  if (existsSync(localProperties)) {
    const match = readFileSync(localProperties, 'utf8').match(/^sdk\.dir=(.+)$/m);
    if (match && existsSync(match[1].trim())) return match[1].trim();
  }
  return [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    join(homedir(), 'Library', 'Android', 'sdk'),
    join(homedir(), 'Android', 'Sdk'),
  ].find((path) => path && existsSync(join(path, 'platforms')));
}

const signingProperties = join(android, 'keystore.properties');
if (!existsSync(signingProperties)) {
  console.error('Missing android/keystore.properties; a release build cannot be signed.');
  process.exit(1);
}

const javaHome = findJavaHome();
if (!javaHome) {
  console.error('JDK 21+ is required. Set FROSTPINE_JAVA_HOME or JAVA_HOME to an existing JDK.');
  process.exit(1);
}

const sdk = findAndroidSdk();
if (!sdk) {
  console.error('Android SDK not found. Set ANDROID_HOME or android/local.properties.');
  process.exit(1);
}

const capacitor = join(root, 'node_modules', '.bin', isWindows ? 'cap.cmd' : 'cap');
if (!existsSync(capacitor)) {
  console.error('Local Capacitor CLI not found in node_modules.');
  process.exit(1);
}

const env = { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdk };
run(isWindows ? 'npm.cmd' : 'npm', ['run', 'lint'], { cwd: root, env });
run(isWindows ? 'npm.cmd' : 'npm', ['run', 'build'], { cwd: root, env });
run(capacitor, ['sync', 'android'], { cwd: root, env });

const outputDir = join(android, 'app', 'build', 'outputs', 'apk', 'release');
rmSync(join(outputDir, 'app-release.apk'), { force: true });
run(isWindows ? 'gradlew.bat' : './gradlew', ['assembleRelease', '--offline'], { cwd: android, env });

const metadataPath = join(outputDir, 'output-metadata.json');
if (!existsSync(metadataPath)) {
  console.error('Gradle did not produce APK metadata.');
  process.exit(1);
}
const metadata = JSON.parse(readFileSync(metadataPath, 'utf8'));
const release = metadata.elements?.[0];
if (metadata.applicationId !== 'com.frostpine.plow' || !release?.versionName || !release.outputFile) {
  console.error('Unexpected Android package or missing release metadata.');
  process.exit(1);
}
const apk = join(outputDir, release.outputFile);
if (!existsSync(apk)) {
  console.error('Gradle did not produce the release APK.');
  process.exit(1);
}

const buildToolsDir = join(sdk, 'build-tools');
const versions = readdirSync(buildToolsDir).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
const signer = versions.map((version) => join(buildToolsDir, version, isWindows ? 'apksigner.bat' : 'apksigner')).find(existsSync);
if (!signer) {
  console.error('Android apksigner not found.');
  process.exit(1);
}

// Updates must use the certificate from the original 1.0 release.
const expectedCertificate = 'cd8cb52238b0bc43d483d42bc6db344c83c01bcc8b630e7ce96ec8acb48de150';
const verification = spawnSync(signer, ['verify', '--print-certs', apk], {
  encoding: 'utf8',
  env,
  shell: isWindows,
});
const certificate = verification.stdout?.match(/certificate SHA-256 digest:\s*([0-9a-f]+)/i)?.[1];
if (verification.error || verification.status !== 0 || certificate?.toLowerCase() !== expectedCertificate) {
  console.error('Release APK is unsigned or signed with a different certificate.');
  if (verification.error) console.error(verification.error.message);
  process.exit(1);
}

const releaseDir = join(root, 'release');
mkdirSync(releaseDir, { recursive: true });
const namedApk = join(releaseDir, `FrostpinePlow-${release.versionName}-uptodown.apk`);
copyFileSync(apk, namedApk);
run(signer, ['verify', '--print-certs', namedApk], { env });
console.log(`Signed release ready: ${namedApk}`);
