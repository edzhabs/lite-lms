import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';

// Finish generation before replacing the last working types if local Supabase is offline.
const types = execSync('supabase gen types typescript --schema public', { encoding: 'utf8' });
const filepath = 'src/types/database.types.ts';
const formatted = await format(types, { ...(await resolveConfig(filepath)), filepath });

mkdirSync('src/types', { recursive: true });
writeFileSync(filepath, formatted);
