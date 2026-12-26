import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const distPath = path.resolve('dist/index.html');
let html = fs.readFileSync(distPath, 'utf8');

let captured = null;
html = html.replace(
  /<script\s+type="module"\s+crossorigin>([\s\S]*?)<\/script>/i,
  (_, code) => {
    captured = code;
    return '';
  }
);

if (!captured) {
  throw new Error('Expected inlined module script tag in dist/index.html');
}

const headSample = captured.trim().slice(0, 60);
if (/^\s*(import|export)\s/m.test(captured)) {
  throw new Error(`Refusing to strip module type: found top-level import/export. Start: ${headSample}`);
}

const closeIdx = html.lastIndexOf('</body>');
if (closeIdx === -1) {
  throw new Error('Missing closing </body> tag in dist/index.html');
}
const updated =
  html.slice(0, closeIdx) +
  '<script>' +
  captured +
  '</script>\n' +
  html.slice(closeIdx);

fs.writeFileSync(distPath, updated, 'utf8');

// Sanity-check script syntax and tag counts
const tmpCheck = path.resolve('.check-bundle.js');
fs.writeFileSync(tmpCheck, captured, 'utf8');
try {
  execFileSync(process.execPath, ['--check', tmpCheck], { stdio: 'inherit' });
} finally {
  fs.rmSync(tmpCheck, { force: true });
}

const bodyCloseCount = (updated.match(/<\/body>/gi) || []).length;
const moduleCount = (updated.match(/type="module"/gi) || []).length;
if (bodyCloseCount !== 1 || moduleCount !== 0) {
  throw new Error(`Bundle sanity check failed: bodyCloseCount=${bodyCloseCount}, moduleCount=${moduleCount}`);
}

fs.mkdirSync('/home/antigravity/downloads', { recursive: true });
fs.copyFileSync(distPath, '/home/antigravity/downloads/SheruBhai-RoyalSamrat.html');

console.log('Classic IIFE verified with node --check & single </body>');
console.log('Bytes:', Buffer.byteLength(updated, 'utf8'));
