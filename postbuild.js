const fs = require('fs');
const path = require('path');

const dist = path.resolve(__dirname, 'dist');
const theme = path.resolve(__dirname, 'src/theme');

const inLayer = (css) => `@layer nodes {\n${css}\n}`;

const filePath = path.join(dist, 'styles.css');

if (!fs.existsSync(filePath)) {
  throw new Error(`Expected ${filePath} to exist after build.`);
}

fs.writeFileSync(filePath, inLayer(fs.readFileSync(filePath, 'utf8')));

// The theme on its own, for the Nuxt layer, which has no use for the React version's Tailwind classes.
const themeCss = ['fonts.css', 'tokens.css', 'parts.css'].map((file) => fs.readFileSync(path.join(theme, file), 'utf8'));
fs.writeFileSync(path.join(dist, 'theme.css'), inLayer(themeCss.join('\n')));
