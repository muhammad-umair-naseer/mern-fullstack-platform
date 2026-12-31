import { execFileSync } from 'child_process';
import path from 'path';

// Real lastmod dates only stay real if every change of a page's words is
// recorded. Fix a failure here with: npm run sitemap:dates
test('every changed page has its date recorded for the sitemap', () => {
  execFileSync(process.execPath, [path.join(__dirname, '../../scripts/sitemap.mjs'), '--check'], { stdio: 'pipe' });
}, 60000);
