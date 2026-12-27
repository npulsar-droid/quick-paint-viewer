const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const projectRoot = path.resolve(__dirname, '..');
const electronAppSrc = path.join(projectRoot, 'node_modules/electron/dist/Electron.app');
const targetAppPath =
  process.env.QUICK_PAINT_APP_PATH ||
  path.join(os.homedir(), 'Desktop/QuickPaintViewer.app');

console.log('[build-app] Packaging QuickPaintViewer.app...');

if (!fs.existsSync(electronAppSrc)) {
  console.error('[build-app] Error: Electron.app not found at', electronAppSrc);
  process.exit(1);
}

// 1. Remove existing target app
if (fs.existsSync(targetAppPath)) {
  console.log('[build-app] Removing existing target app at', targetAppPath);
  fs.rmSync(targetAppPath, { recursive: true, force: true });
}

// 2. Copy Electron.app
console.log('[build-app] Copying Electron.app template...');
execSync(`cp -R "${electronAppSrc}" "${targetAppPath}"`);

// 3. Rename executable
const macosDir = path.join(targetAppPath, 'Contents/MacOS');
const oldExec = path.join(macosDir, 'Electron');
const newExec = path.join(macosDir, 'QuickPaintViewer');
if (fs.existsSync(oldExec)) {
  fs.renameSync(oldExec, newExec);
}

// 4. Update Info.plist
const plistPath = path.join(targetAppPath, 'Contents/Info.plist');
if (fs.existsSync(plistPath)) {
  let plist = fs.readFileSync(plistPath, 'utf8');
  plist = plist.replace(/<string>Electron<\/string>/g, '<string>QuickPaintViewer</string>');
  plist = plist.replace(/com\.github\.Electron/g, 'io.github.npulsar.quickpaintviewer');
  fs.writeFileSync(plistPath, plist, 'utf8');
}

// 5. Configure Resources/app
const resourcesDir = path.join(targetAppPath, 'Contents/Resources');
const defaultAppAsar = path.join(resourcesDir, 'default_app.asar');
if (fs.existsSync(defaultAppAsar)) {
  fs.unlinkSync(defaultAppAsar);
}

const appDestDir = path.join(resourcesDir, 'app');
if (fs.existsSync(appDestDir)) {
  fs.rmSync(appDestDir, { recursive: true, force: true });
}
fs.mkdirSync(appDestDir, { recursive: true });

// Copy package.json, electron/, dist/
fs.copyFileSync(
  path.join(projectRoot, 'package.json'),
  path.join(appDestDir, 'package.json')
);
execSync(`cp -R "${path.join(projectRoot, 'electron')}" "${appDestDir}/"`);
execSync(`cp -R "${path.join(projectRoot, 'dist')}" "${appDestDir}/"`);

// 6. Clear extended attributes & Ad-hoc codesign
console.log('[build-app] Clearing extended attributes & applying ad-hoc codesign...');
try {
  execSync(`xattr -cr "${targetAppPath}"`);
  execSync(`codesign --force --deep --sign - "${targetAppPath}"`);
} catch (e) {
  console.warn('[build-app] Warning: codesign failed:', e.message);
}

console.log('[build-app] Successfully created native application at:', targetAppPath);
