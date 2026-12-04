// Entwicklungshilfe: setzt alle Rate-Limits zurück (nur lokal für Tests).
import { createScriptClient } from '../lib/prisma';
const db = createScriptClient();
db.rateLimit.deleteMany().then((r) => console.log('Rate-Limits gelöscht:', r.count)).finally(() => db.$disconnect());
