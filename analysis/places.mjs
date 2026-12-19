// The seven forecast points, taken from the app itself so the checks always use the app's points
import { createRequire } from 'node:module';
export const { PLACES } = createRequire(import.meta.url)('../js/bard.js');
