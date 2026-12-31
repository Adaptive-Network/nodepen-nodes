const fs = require('fs');
const path = require('path');

const dist = path.resolve(__dirname, 'dist');
const theme = path.resolve(__dirname, 'src/packages/core/theme');

const inLayer = (css) => `@layer nodes {\n${css}\n}`;

const filePath = path.join(dist, 'styles.css');

if (!fs.existsSync(filePath)) {
  throw new Error(`Expected ${filePath} to exist after build.`);
}

// UI SDK's own layer goes first, so that every other style wins over it.
const uiSdkCss = fs.readFileSync(require.resolve('@ui-sdk/core/layer.css'), 'utf8');
fs.writeFileSync(filePath, `${uiSdkCss}\n${inLayer(fs.readFileSync(filePath, 'utf8'))}`);

// The theme on its own, for the Nuxt layer, which has no use for the React version's Tailwind classes.
const themeCss = ['fonts.css', 'tokens.css', 'parts.css', 'popups.css'].map((file) => fs.readFileSync(path.join(theme, file), 'utf8'));
fs.writeFileSync(path.join(dist, 'theme.css'), inLayer(themeCss.join('\n')));
