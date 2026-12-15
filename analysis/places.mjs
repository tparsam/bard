// The seven forecast points, read from the app itself so the checks always use the app's points
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
export const PLACES = Function(`return ${src.match(/const PLACES = (\[[\s\S]*?\]);/)[1]}`)();
