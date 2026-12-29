#!/usr/bin/env node
/* Recopie la banque de mots de l'Imposteur (js/imposter-words.js) dans supabase.sql,
   entre les lignes « -- imp_words:début » et « -- imp_words:fin ».
   Usage : node tools/imposter-sql.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "js/imposter-words.js"), "utf8"), ctx);
const W = ctx.window.LEONE_IMP_WORDS;
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const rows = [];
for (const c of W.cats) for (const p of c.pairs) rows.push(`(${[c.id, c.emoji, c.fr, c.en, ...p].map(q).join(", ")})`);
const ql = (list, adult) => list.map((p) => `(${p.map(q).join(", ")}, ${adult})`);
const qs = [...ql(W.questions, false), ...ql(W.adultQuestions, true)];
const block = `-- imp_words:début (généré par tools/imposter-sql.js : ne pas modifier à la main)
delete from public.imp_words;
insert into public.imp_words (cat, emoji, cat_fr, cat_en, fr_a, fr_b, en_a, en_b) values
${rows.join(",\n")};
delete from public.imp_questions;
insert into public.imp_questions (fr_a, fr_b, en_a, en_b, adult) values
${qs.join(",\n")};
-- imp_words:fin`;
const f = path.join(root, "supabase.sql");
const sql = fs.readFileSync(f, "utf8");
const re = /-- imp_words:début[\s\S]*?-- imp_words:fin/;
if (!re.test(sql)) { console.error("Marqueurs imp_words introuvables dans supabase.sql"); process.exit(1); }
fs.writeFileSync(f, sql.replace(re, () => block));
console.log(`✓ ${rows.length} paires et ${qs.length} questions recopiées dans supabase.sql`);
