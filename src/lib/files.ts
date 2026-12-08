import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Build-time check that a /public URL exists, so pages never render broken images. */
export const hasPublic = (url: string) => existsSync(join(process.cwd(), 'public', url));
