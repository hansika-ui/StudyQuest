const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const requiredFiles = ['index.html', 'style.css', 'script.js', 'Dockerfile'];

for (const file of requiredFiles) {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    console.error(`Missing required file: ${file}`);
    process.exit(1);
  }
}

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const token of ['style.css', 'script.js', 'StudyQuest', 'quest-form', 'timer-display']) {
  if (!html.includes(token)) {
    console.error(`index.html is missing expected reference: ${token}`);
    process.exit(1);
  }
}

console.log('Smoke test passed: all essential files and UI hooks are present.');