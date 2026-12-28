// mixed-shelf.mjs: where a work goes on 25-mixed (POLICIES.md LP24).
// The folder is the first two hex digits of the sha256 of the work's own name, so nobody sorts works by speaker, people,
// language, place, subject or kind, and any one folder is a cross-section. A work and its translation share a name, so they
// share a folder: `x.txt` and `x.en.txt` sit side by side. scripts/fetch-open-spoken.py and fetch-open-papers.py do the same.
import { createHash } from 'node:crypto';
export const MIXED = '25-mixed';
export const shelfFolder = (name) => `${MIXED}/${createHash('sha256').update(name).digest('hex').slice(0, 2)}`;
export const shelfPath = (name, suffix = '.txt') => `${shelfFolder(name)}/${name}${suffix}`;
