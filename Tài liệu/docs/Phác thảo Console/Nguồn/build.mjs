import { readFileSync as r, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const R = 'C:/Users/Admin/GSEC6-v2', SP = import.meta.dirname;
const b64 = (f) => r(f).toString('base64');
const names = {};
for (const d of readdirSync(join(R, 'packages/content/src/forms'), { withFileTypes: true })) if (d.isDirectory()) {
  const s = r(join(R, 'packages/content/src/forms', d.name, 'public.ts'), 'utf8');
  const id = s.match(/id: '([^']+)'/)?.[1], n = s.match(/name: '([^']+)'/)?.[1];
  if (id) names[id] = n;
}
const dir = join(R, 'content/gsec6-u1');
const tasks = readdirSync(dir).filter((f) => /^\d{5}\.json$/.test(f)).sort().map((f) => { const d = JSON.parse(r(join(dir, f), 'utf8')); return { code: d.code, title: d.title, form: names[d.form] ?? d.form, heading: d.intro?.heading ?? '', body: d.intro?.body ?? '', vi: d.introVi ?? '', n: d.body?.items?.length ?? 0 }; });
const icons = {};
const L = join(R, 'packages/ui/node_modules/lucide-react/dist/esm/icons');
for (const n of ['users', 'library', 'blocks', 'layers', 'user-cog', 'settings', 'activity', 'log-out', 'search', 'ellipsis', 'copy', 'plus', 'x', 'check', 'chevron-left', 'chevron-right', 'download', 'menu', 'pencil', 'circle-check', 'key-round', 'lock', 'lock-open', 'eye', 'eye-off']) {
  const src = r(join(L, n + '.mjs'), 'utf8').match(/__iconData = (\{[\s\S]*?\n\});/)[1];
  icons[n] = Function('return ' + src)().node.map(([t, a]) => { const { key, ...x } = a; return `<${t} ${Object.entries(x).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`; }).join('');
}
const F = join(R, 'packages/ui/src/fonts');
const range = r(join(R, 'packages/ui/src/fonts.css'), 'utf8');
const fonts = range.replace(/url\('\.\/fonts\/([^']+)'\)/g, (_, f) => `url(data:font/woff2;base64,${b64(join(F, f))})`);
const put = (s, k, v) => s.replace(k, () => v);
let h = r(join(SP, 'template.html'), 'utf8');
h = put(h, '/*FONTS*/', fonts); h = put(h, '/*TOKENS*/', r(join(R, 'packages/ui/src/tokens.css'), 'utf8'));
h = put(h, '/*DATA*/', JSON.stringify({ tasks, icons }).replace(/</g, '\\u003c')); h = put(h, '/*LOGO*/', 'data:image/png;base64,' + b64(join(R, 'packages/ui/src/pinta-logo.png')));
h = put(h, '/*APP*/', r(join(SP, 'app.js'), 'utf8'));
const out = join(R, 'Tài liệu/docs/Phác thảo Console'); mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'Bản phác Console.html'), h);
console.log(tasks.length, names, (h.length / 1024 | 0) + ' KB');
