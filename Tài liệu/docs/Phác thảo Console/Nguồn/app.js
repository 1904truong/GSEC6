const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const I = (n, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DATA.icons[n]}</svg>`;
const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();

/* ── Dữ liệu bịa ── */
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const NAMES = ['Nguyễn Bảo An', 'Trần Gia Bảo', 'Lê Minh Châu', 'Phạm Quỳnh Chi', 'Hoàng Tiến Dũng', 'Vũ Ngọc Diệp', 'Đặng Hải Đăng', 'Bùi Khánh Hà', 'Đỗ Gia Hân', 'Ngô Quang Huy', 'Dương Khánh Linh', 'Lý Nhật Long', 'Phan Tuệ Mẫn', 'Trịnh Đức Minh', 'Đinh Thảo My', 'Mai Hoàng Nam', 'Cao Bích Ngọc', 'Tạ Yến Nhi', 'Lương Gia Phúc', 'Hồ Minh Quân', 'Chu Diễm Quỳnh', 'Tô Đức Thành', 'Kiều Phương Thảo', 'Nghiêm Anh Thư'];
const userOf = (n) => { const p = plain(n).split(' '); return p.at(-1) + '.' + p.slice(0, -1).map((x) => x[0]).join(''); };
const OPEN = new Set(['speak', 'frame', 'form', 'para']);
const students = NAMES.map((name, i) => {
  const reach = i === 6 || i === 18 ? 0 : Math.round(47 * (0.25 + rnd() * 0.75));
  const skill = 0.55 + rnd() * 0.42;
  const cells = DATA.tasks.map((t, k) => {
    if (k > reach || (k === reach && rnd() < 0.5) || (k > 4 && rnd() < 0.05)) return { s: 'none' };
    if (k === reach) return { s: 'started', text: 'Dở', long: 'Đang làm dở' };
    const bad = rnd() > skill + 0.12;
    if (/Nói với AI|Viết|Đoạn|Biểu mẫu|không khóa/.test(t.form)) return bad ? { s: 'review', text: 'Chưa đạt', long: 'Giữ bài chưa đạt' } : { s: 'done', text: 'Đạt', long: rnd() < 0.5 ? 'Đạt ngay' : 'Đạt sau khi sửa' };
    if (/Nói theo mẫu/.test(t.form)) { const p = Math.round(bad ? 50 + rnd() * 18 : 72 + rnd() * 26); return { s: bad ? 'review' : 'done', text: p + 'đ', long: p + ' điểm' }; }
    const n = t.n || 6, r = bad ? Math.max(1, Math.round(n * (0.2 + rnd() * 0.35))) : Math.max(1, Math.round(n * (0.7 + rnd() * 0.3)));
    return { s: bad ? 'review' : 'done', text: `${r}/${n}`, long: `${r}/${n} đúng ngay` };
  });
  return { id: 's' + i, name, user: userOf(name), cells, phone: i % 5 === 3 ? '' : String(100 + Math.floor(rnd() * 899)), zalo: i % 5 !== 3 && i % 3 !== 0, rec: i % 4 !== 1, status: i === 9 ? 'locked' : i === 18 || i === 6 ? 'temp' : 'on', role: 'student' };
});
const staff = [
  { id: 'a1', name: 'Quản trị viên', user: 'admin', role: 'admin', status: 'on', totp: true, me: true },
  { id: 'g1', name: 'Cô Phương Lan', user: 'lan.gv', role: 'teacher', status: 'on' },
  { id: 'g2', name: 'Thầy Quốc Minh', user: 'minh.gv', role: 'teacher', status: 'temp' },
];
const people = [...staff, ...students];
const classes = [
  { id: '6a1', name: '6A1', grade: 6, code: 'BD3JBW', teacher: 'Cô Phương Lan', n: 24, wait: 2, mine: true },
  { id: '6a2', name: '6A2', grade: 6, code: 'K7QXMP', teacher: 'Cô Phương Lan', n: 24, wait: 0, mine: true },
  { id: '6a3', name: '6A3', grade: 6, code: 'T4NHCR', teacher: 'Thầy Quốc Minh', n: 24, wait: 5 },
];
const tasks = DATA.tasks.map((t) => ({ ...t, state: 'live' }));
const set = (code, v) => Object.assign(tasks.find((t) => t.code === code), v);
set('60115', { draft: true });
set('60145', { state: 'draft', issues: ['Câu 3 chưa có gợi ý bậc 2', 'Thiếu câu trả lời mẫu của AI Coach'] });
set('60166', { review: true });
set('60176', { state: 'draft' });
set('60186', { state: 'hidden' });
const LESSONS = [1, 2, 3, 4, 5, 6, 7, 8];
const ofLesson = (l) => DATA.tasks.map((t, i) => [t, i]).filter(([t]) => +t.code[3] === l);

/* ── Trạng thái màn ── */
const S = { role: 'admin', pg: 'A', open: 0, q: '', only: '', tf: 'all', tq: '', drawer: false, secs: 0 };
const NAV = [['Dạy học', [['lop', 'Lớp học', 'users']]], ['Nội dung', [['bai', 'Kho Task', 'library'], ['form', 'Task Form', 'blocks'], ['phu', 'Nội dung phụ', 'layers']]], ['Quản trị', [['tk', 'Tài khoản', 'user-cog'], ['ch', 'Cấu hình', 'settings'], ['gs', 'Giám sát', 'activity']]]];
const route = () => (location.hash.slice(2) || (S.role === 'admin' ? 'bai' : 'lop')).split('/');
const go = (p) => { location.hash = '#/' + p; };

const face = (n) => `<span class="face" aria-hidden="true">${esc(n.trim().split(' ').at(-1)[0])}</span>`;
const seg = (items, cur, act, label) => `<div class="seg" role="group" aria-label="${label}">${items.map(([v, t, c]) => `<button type="button" aria-pressed="${v === cur}" data-act="${act}" data-v="${v}">${t}${c === undefined ? '' : ` <small class="num">${c}</small>`}</button>`).join('')}</div>`;
const head = (title, note, right = '', back = '') => `<header class="head"><button class="btn btn--icon menu-btn" data-act="drawer" aria-label="Mở menu">${I('menu', 20)}</button>${back}<div class="head__t"><h1>${title}</h1>${note ? `<span class="muted small">${note}</span>` : ''}</div>${right}</header>`;
const backBtn = (to, label) => `<button class="btn btn--sm" data-go="${to}" aria-label="Về ${label}">${I('chevron-left', 15)}<span class="hide-s">${label}</span></button>`;
const more = (kind, id, name) => `<button class="btn btn--sm btn--icon" data-act="more" data-kind="${kind}" data-id="${id}" aria-haspopup="menu" aria-expanded="false" aria-label="Thao tác khác: ${esc(name)}">${I('ellipsis')}</button>`;

function side() {
  const [r, id] = route();
  const on = (k) => (k === r ? 'nav nav--on' : 'nav');
  const link = ([k, t, ic]) => `<button class="${on(k)}" data-go="${k}" title="${t}" ${k === r ? 'aria-current="page"' : ''}>${I(ic, 18)}<span>${t}</span>${k === 'gs' ? '<b class="badge" aria-label="3 báo lỗi chưa xử lý">3</b>' : ''}</button>`;
  const mine = classes.filter((c) => c.mine);
  const body = S.role === 'admin'
    ? NAV.map(([g, items]) => `<div class="side__group"><h2>${g}</h2>${items.map(link).join('')}</div>`).join('')
    : `<div class="side__group"><h2>Lớp của tôi</h2>${mine.map((c) => `<button class="${r === 'lop' && id === c.id ? 'nav nav--on' : 'nav'}" data-go="lop/${c.id}/tien-do" title="${c.name}">${I('users', 18)}<span>${c.name}</span><small class="num">${c.n} em</small></button>`).join('')}<button class="nav" data-act="newclass" title="Tạo lớp">${I('plus', 18)}<span>Tạo lớp</span></button></div>`;
  const who = S.role === 'admin' ? ['Quản trị viên', 'Admin'] : ['Cô Phương Lan', 'Giáo viên'];
  return `<aside class="side${S.drawer ? ' side--open' : ''}" aria-label="Menu"><div class="brand"><img src="${LOGO}" alt="" /><div><b>Pinta English</b><span>Quản lý</span></div></div><nav class="side__scroll">${body}</nav><p class="ver">Bản 0.5.42</p><div class="me">${face(who[0])}<div><b>${who[0]}</b><small>${who[1]}</small></div><button class="btn btn--sm btn--icon" data-act="stub" data-v="Đăng xuất" aria-label="Đăng xuất" title="Đăng xuất">${I('log-out')}</button></div></aside>`;
}

/* ── Lớp học ── */
const avg = Math.round((100 * students.reduce((n, s) => n + s.cells.filter((c) => c.s === 'done' || c.s === 'review').length, 0)) / (47 * students.length));
function classList() {
  const all = S.role === 'admin' ? classes : classes.filter((c) => c.mine);
  const add = `<button class="btn btn--pri" data-act="newclass">${I('plus')}Tạo lớp</button>`;
  if (S.role !== 'admin') return head('Lớp của tôi', '', add) + `<div class="body"><div class="cards">${all.map((c) => `<button class="card" data-go="lop/${c.id}/tien-do"><b>${c.name}</b><p class="muted small">Khối ${c.grade} · ${c.n} học sinh${c.wait ? ` · ${c.wait} lời mời chờ` : ''}</p><div class="bar"><i style="width:${avg}%"></i></div><p class="muted small">Unit 1 · trung bình xong ${avg}%</p></button>`).join('')}</div></div>`;
  return head('Lớp học', `${all.length} lớp`, add) + `<div class="body"><div class="wide"><table><thead><tr><th>Lớp</th><th>Khối</th><th>Giáo viên</th><th>Mã lớp</th><th>Học sinh</th><th>Lời mời chờ</th><th></th></tr></thead><tbody>${all.map((c) => `<tr><td><button class="link" data-go="lop/${c.id}/tien-do">${c.name}</button></td><td>${c.grade}</td><td>${c.teacher}</td><td><code>${c.code}</code></td><td class="num">${c.n}</td><td class="num">${c.wait || ''}</td><td class="t-end"><button class="btn btn--sm" data-go="lop/${c.id}/tien-do">Mở lớp</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
const TABS = [['tien-do', 'Tiến độ'], ['hoc-sinh', 'Học sinh'], ['cau-sai', 'Câu sai nhiều']];
function classPage(id, tab = 'tien-do') {
  const c = classes.find((x) => x.id === id) ?? classes[0];
  const right = `<span class="joincode" title="Mã lớp gửi học sinh"><code>${c.code}</code><button class="btn btn--sm btn--icon" data-act="copy" data-v="Đã sao chép mã lớp ${c.code}." aria-label="Sao chép mã lớp">${I('copy')}</button></span>${more('class', c.id, c.name)}`;
  const tabs = `<nav class="seg" aria-label="Phần của lớp">${TABS.map(([v, t]) => `<button ${v === tab ? 'aria-current="page"' : ''} data-go="lop/${c.id}/${v}">${t}</button>`).join('')}</nav>`;
  const unit = `<select class="in" aria-label="Unit"><option>Unit 1 · My New School</option></select>`;
  const extra = { 'tien-do': `${unit}<span class="grow"></span><button class="btn" data-act="toast" data-v="Đã xuất tien-do-khoi6-unit1.csv.">${I('download')}Xuất CSV</button>`, 'hoc-sinh': `<span class="grow"></span><button class="btn btn--pri" data-act="invite">${I('plus')}Mời học sinh</button>`, 'cau-sai': unit }[tab];
  const body = { 'tien-do': progress, 'hoc-sinh': members, 'cau-sai': mistakes }[tab](c);
  return head(c.name, `Khối ${c.grade} · ${c.n} học sinh${S.role === 'admin' ? ` · ${c.teacher}` : ''}`, right, S.role === 'admin' ? backBtn('lop', 'Lớp học') : '') + `<div class="body"><div class="tools">${tabs}${extra}</div>${body}</div>`;
}
const legend = `<div class="legend"><span><i class="k-done"></i>Đã xong</span><span><i class="k-review"></i>Xong, cần ôn</span><span><i class="k-started"></i>Đang làm dở</span><span><i class="k-none"></i>Chưa làm</span></div>`;
const doneOf = (cs) => cs.filter((c) => c.s === 'done' || c.s === 'review').length;
const progress = (c) => (S.pg === 'C' ? '' : legend) + { A: progA, B: progB, C: progC }[S.pg](c);
const nameCell = (c, s) => `<th scope="row"><button class="link" data-go="lop/${c.id}/em/${s.id}">${esc(s.name)}</button></th>`;
function progA(c) {
  const heads = LESSONS.map((l) => { const o = S.open === l; return `<th ${o ? 'class="open-col"' : ''}><button class="lh" aria-expanded="${o}" data-act="lesson" data-v="${l}" title="${o ? 'Thu gọn' : 'Xem từng mã'}">${I(o ? 'chevron-left' : 'chevron-right', 13)}<span class="lg">Lesson&nbsp;</span><span class="sm">L</span>${l}</button></th>` + (o ? ofLesson(l).map(([t]) => `<th class="open-col num" title="${esc(t.title)}">${t.code}</th>`).join('') : ''); }).join('');
  const rows = students.map((s) => `<tr>${nameCell(c, s)}<td class="tot num">${doneOf(s.cells)}<span class="muted">/47</span></td>${LESSONS.map((l) => {
    const cs = ofLesson(l).map(([, i]) => s.cells[i]); const d = doneOf(cs); const o = S.open === l;
    return `<td ${o ? 'class="open-col"' : ''}><span class="ls num ${d ? '' : 'ls--zero'}">${d}/${cs.length}<span class="ticks" aria-hidden="true">${cs.map((x) => `<i class="k-${x.s}"></i>`).join('')}</span></span></td>` + (o ? cs.map((x) => `<td class="open-col num"><span class="cell cell--${x.s}" title="${x.long ?? 'Chưa làm'}">${x.text ?? '–'}</span></td>`).join('') : '');
  }).join('')}</tr>`).join('');
  return `<div class="wide" tabindex="0" role="region" aria-label="Bảng tiến độ"><table class="pg"><thead><tr><th>Học sinh</th><th>Đã xong</th>${heads}</tr></thead><tbody>${rows}</tbody></table></div><p class="muted small" style="margin-top:12px">Bấm tên Lesson để xem kết quả từng mã.</p>`;
}
function progB(c) {
  const edge = (i) => (i && DATA.tasks[i].code[3] !== DATA.tasks[i - 1].code[3] ? 'edge' : '');
  return `<div class="wide" tabindex="0" role="region" aria-label="Bảng tiến độ"><table class="pg heat"><thead><tr><th></th>${LESSONS.map((l) => `<th class="${l > 1 ? 'edge' : ''}" colspan="${ofLesson(l).length}">Lesson ${l}</th>`).join('')}</tr><tr><th>Học sinh</th>${DATA.tasks.map((t, i) => `<th class="v ${edge(i)}" title="${esc(t.title)}"><span class="num">${t.code}</span></th>`).join('')}</tr></thead><tbody>${students.map((s) => `<tr>${nameCell(c, s)}${s.cells.map((x, i) => `<td class="${edge(i)}" title="${esc(s.name)} · ${DATA.tasks[i].code} ${esc(DATA.tasks[i].title)}: ${x.long ?? 'Chưa làm'}"><i class="k-${x.s}"></i></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function progC(c) {
  const g = [['Chưa làm bài nào', (s) => !doneOf(s.cells)], ['Có bài cần ôn', (s) => s.cells.filter((x) => x.s === 'review').length >= 1 && doneOf(s.cells)], ['Không có bài cần ôn', (s) => doneOf(s.cells) && !s.cells.some((x) => x.s === 'review')]];
  return `<div class="cols">${g.map(([t, f]) => { const xs = students.filter(f).sort((a, b) => b.cells.filter((x) => x.s === 'review').length - a.cells.filter((x) => x.s === 'review').length); return `<section class="col"><h2>${t}<small class="num">${xs.length} em</small></h2>${xs.map((s) => { const r = DATA.tasks.filter((_, i) => s.cells[i].s === 'review').map((x) => x.code); return `<button class="stu" data-go="lop/${c.id}/em/${s.id}"><b>${esc(s.name)}</b><small class="num">Đã xong ${doneOf(s.cells)}/47${r.length ? ` · cần ôn ${r.slice(0, 3).join(', ')}${r.length > 3 ? ` và ${r.length - 3} bài khác` : ''}` : ''}</small></button>`; }).join('') || '<p class="muted small">Không có em nào.</p>'}</section>`; }).join('')}</div>`;
}
const members = (c) => `<div class="wide"><table><thead><tr><th>Học sinh</th><th>Đã xong Unit 1</th><th>Vào lớp</th><th></th></tr></thead><tbody>${c.wait ? `<tr><td><div class="who"><span class="face">?</span><div><code>thu.na</code><small>Chưa trả lời lời mời</small></div></div></td><td><span class="st st--none">Lời mời đang chờ</span></td><td class="muted">29/12/2026</td><td class="t-end"><button class="btn btn--sm btn--danger" data-act="toast" data-v="Đã hủy lời mời thu.na.">Hủy lời mời</button></td></tr>` : ''}${students.map((s) => `<tr><td><div class="who">${face(s.name)}<div><button class="link" data-go="lop/${c.id}/em/${s.id}">${esc(s.name)}</button><small>${s.user}</small></div></div></td><td class="num">${doneOf(s.cells)}/47</td><td class="muted num">15/12/2026</td><td class="t-end"><button class="btn btn--sm" data-go="lop/${c.id}/em/${s.id}">Xem bài làm</button> ${more('member', s.id, s.name)}</td></tr>`).join('')}</tbody></table></div>`;
function mistakes() {
  const pick = [['60113', [['What do we use to draw a straight line?', 15], ['Where do we keep pens and pencils?', 9]]], ['60131', [['She ____ English on Mondays.', 18], ['They ____ football after school.', 12], ['We ____ uniforms every day.', 7]]], ['60144', [['Xếp thứ tự đoạn hội thoại 2', 11]]]];
  return `<p class="muted small" style="margin-bottom:8px">Số em chưa đúng ngay lần trả lời đầu, tính ở lượt làm xong đầu tiên.</p>` + pick.map(([code, items]) => `<h2 style="font-size:14px;font-weight:600;margin:18px 0 4px"><code>${code}</code> &nbsp;${esc(DATA.tasks.find((t) => t.code === code).title)}</h2>${items.map(([t, n], i) => `<div class="miss"><span class="muted num">${i + 1}</span><span>${t}</span><div class="bar bar--warn"><i style="width:${(100 * n) / 22}%"></i></div><span class="num">${n}/22 em</span></div>`).join('')}`).join('');
}
function student(cid, sid) {
  const s = students.find((x) => x.id === sid) ?? students[0];
  return head(esc(s.name), `${s.user} · đã xong ${doneOf(s.cells)}/47 của Unit 1`, '', backBtn(`lop/${cid}/tien-do`, classes.find((c) => c.id === cid)?.name ?? 'Lớp')) + `<div class="body"><div class="tools">${seg([['w', 'Bài làm'], ['r', 'Báo cáo']], 'w', 'stub', 'Phần của học sinh')}<select class="in" aria-label="Unit"><option>Unit 1 · My New School</option></select></div><div class="wide"><table><tbody>${LESSONS.map((l) => `<tr class="gr"><th colspan="4">Lesson ${l}<small class="num">${doneOf(ofLesson(l).map(([, i]) => s.cells[i]))}/${ofLesson(l).length} đã xong</small></th></tr>` + ofLesson(l).map(([t, i]) => { const x = s.cells[i]; return `<tr><td style="width:70px"><code>${t.code}</code></td><td>${esc(t.title)}</td><td><span class="cell cell--${x.s}" style="${x.s === 'none' ? 'color:var(--g-text-muted)' : ''}">${x.long ?? 'Chưa làm'}</span></td><td class="t-end">${x.s === 'done' || x.s === 'review' ? `<button class="btn btn--sm" data-act="stub" data-v="Xem từng câu của bài ${t.code}">Xem bài</button>` : ''}</td></tr>`; }).join('')).join('')}</tbody></table></div></div>`;
}

/* ── Tài khoản ── */
const ROLE = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Admin' };
const ACC = { on: ['', 'Đang dùng'], temp: ['st--none', 'Chờ đổi mật khẩu tạm'], locked: ['st--off', 'Đã khóa'] };
function accounts() {
  const shown = people.filter((p) => (!S.only || p.role === S.only) && plain(p.name + ' ' + p.user).includes(plain(S.q.trim())));
  const n = (r) => people.filter((p) => !r || p.role === r).length;
  return head('Tài khoản', '', `<button class="btn btn--pri" data-act="newacc">${I('plus')}Tạo tài khoản</button>`) + `<div class="body"><div class="tools"><label class="search">${I('search', 15)}<input class="in" type="search" placeholder="Tìm tên hoặc tên đăng nhập" aria-label="Tìm tài khoản" value="${esc(S.q)}" data-in="q" /></label>${seg([['', 'Tất cả', n()], ['student', 'Học sinh', n('student')], ['teacher', 'Giáo viên', n('teacher')], ['admin', 'Admin', n('admin')]], S.only, 'only', 'Lọc theo vai trò')}</div>${shown.length ? `<div class="wide"><table><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Trạng thái</th><th>Phụ huynh</th><th></th></tr></thead><tbody>${shown.map((p) => `<tr class="${p.status === 'locked' ? 'dim' : ''}"><td><div class="who">${face(p.name)}<div><button class="link" data-act="editacc" data-id="${p.id}">${esc(p.name)}</button><small>${p.user}</small></div></div></td><td>${ROLE[p.role]}</td><td><span class="st ${ACC[p.status][0]}">${ACC[p.status][1]}</span></td><td>${p.role === 'student' ? `<span class="num">${p.phone ? '…' + p.phone : '<span class="muted">Chưa có số</span>'}</span> ${p.zalo ? '<span class="tag">Zalo</span>' : ''} ${p.rec ? '<span class="tag">Ghi âm</span>' : ''}` : ''}</td><td class="t-end"><button class="btn btn--sm" data-act="editacc" data-id="${p.id}">Sửa</button> ${more('acc', p.id, p.name)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">Không có tài khoản nào khớp "${esc(S.q)}".</p>`}</div>`;
}

/* ── Kho Task ── */
const todo = (t) => t.state !== 'hidden' && (t.issues || t.review || t.draft);
const F = { all: ['Tất cả', (t) => t.state !== 'hidden'], todo: ['Cần xử lý', todo], draft: ['Chưa xuất bản', (t) => t.state === 'draft'], hidden: ['Đang ẩn', (t) => t.state === 'hidden'] };
const state = (t) => t.state === 'hidden' ? ['st--off', 'Đang ẩn'] : t.issues ? ['st--err', `Nháp, còn ${t.issues.length} chỗ phải sửa`] : t.review ? ['st--warn', 'Cần rà lại'] : t.state === 'draft' ? ['st--none', 'Nháp'] : t.draft ? ['', 'Đã xuất bản, có bản nháp mới'] : ['', 'Đã xuất bản'];
function library() {
  const q = plain(S.tq.trim());
  const shown = tasks.filter((t) => F[S.tf][1](t) && plain(t.code + ' ' + t.title).includes(q));
  const rows = LESSONS.map((l) => { const xs = shown.filter((t) => +t.code[3] === l); if (!xs.length) return ''; return `<tr class="gr"><th colspan="4">Lesson ${l}<small class="num">${xs.length} bài</small></th><th class="t-end"><button class="btn btn--sm btn--icon" data-act="stub" data-v="Đặt tên Lesson ${l}" aria-label="Đặt tên Lesson ${l}" title="Đặt tên Lesson">${I('pencil', 14)}</button></th></tr>` + xs.map((t) => { const [k, text] = state(t); return `<tr class="${t.state === 'hidden' ? 'dim' : ''}"><td style="width:70px"><code>${t.code}</code></td><td><button class="link" data-go="bai/${t.code}">${esc(t.title)}</button></td><td class="muted">${t.form}</td><td><span class="st ${k}" ${t.issues ? `title="${esc(t.issues.join('; '))}"` : ''}>${text}</span></td><td class="t-end"><button class="btn btn--sm" data-go="bai/${t.code}">Soạn</button> ${more('task', t.code, t.code)}</td></tr>`; }).join(''); }).join('');
  return head('Kho Task', '', `<button class="btn btn--pri" data-act="stub" data-v="Trang tạo Task mới">${I('plus')}Task</button>`) + `<div class="body"><div class="tools"><select class="in" aria-label="Khối và Unit"><option>Khối 6 · Unit 1 · My New School</option><option>Mọi Khối, mọi Unit</option></select><label class="search">${I('search', 15)}<input class="in" type="search" placeholder="Tìm mã hoặc tên bài" aria-label="Tìm bài" value="${esc(S.tq)}" data-in="tq" /></label>${seg(Object.entries(F).map(([k, [t, f]]) => [k, t, tasks.filter(f).length]), S.tf, 'tf', 'Lọc theo trạng thái')}</div>${rows ? `<div class="wide"><table><tbody>${rows}</tbody></table></div>` : '<p class="empty">Không có bài nào khớp.</p>'}</div>`;
}

/* ── Trình soạn ── */
const SECS = ['Thông tin chung', 'Nội dung', 'Lời sửa', 'Liên kết', 'Ghi đè chữ của dạng', 'Quản lý bài'];
function editor(code) {
  const t = tasks.find((x) => x.code === code) ?? tasks[0]; const [k, text] = state(t);
  const f = (label, v, area) => `<label class="f"><span>${label}</span>${area ? `<textarea class="in" rows="2" data-dirty>${esc(v)}</textarea>` : `<input class="in" value="${esc(v)}" data-dirty />`}</label>`;
  const ans = ['a', 'b', 'b', 'b', 'c', 'a'];
  const box = [
    f('Tên bài', t.title) + f('Lời dẫn · tiêu đề', t.heading) + f('Lời dẫn · nội dung', t.body, 1) + f('Lời dẫn tiếng Việt', t.vi, 1) + `<label class="check"><input type="checkbox" data-dirty /><span>Không bắt buộc<small class="muted" style="display:block;font-size:12px">Không tính vào hoàn thành Lesson</small></span></label>`,
    `<table class="keys"><thead><tr><th>Câu</th><th>Đáp án</th><th>Gợi ý</th><th></th></tr></thead><tbody>${ans.map((a, i) => `<tr><td class="num">${i + 1}</td><td>${seg([['a', 'a'], ['b', 'b'], ['c', 'c']], a, 'ans', 'Đáp án câu ' + (i + 1))}</td><td><span class="st">Đủ 3 bậc</span></td><td class="t-end"><button class="btn btn--sm" data-act="stub" data-v="Mở gợi ý 3 bậc của câu ${i + 1}">Sửa gợi ý</button></td></tr>`).join('')}</tbody></table><button class="btn btn--sm" style="margin-top:12px" data-act="stub" data-v="Thêm câu">${I('plus', 14)}Thêm câu</button>`,
    '<p class="muted">Lời sửa AI viết nháp, người duyệt. Bài này không có lời sửa.</p>', '<p class="muted">Bài này không nhận dữ liệu từ bài khác.</p>', '<p class="muted">Đang dùng đúng chữ của dạng bài. Chưa ghi đè mục nào.</p>',
    `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn--sm" data-act="stub" data-v="Đổi Task ID">Đổi Task ID</button><button class="btn btn--sm" data-act="stub" data-v="Ẩn bài">Ẩn bài</button><button class="btn btn--sm btn--danger" data-act="stub" data-v="Xóa hẳn (chỉ khi chưa có lượt làm)">Xóa hẳn</button></div>`,
  ];
  return head(`<code style="font-size:16px">${t.code}</code> ${esc(t.title)}`, `<span class="st ${k}" id="est">${text}</span>`, `<button class="btn" id="save" disabled data-act="save">Lưu nháp</button><button class="btn btn--pri" id="pub" ${t.draft || t.state === 'draft' ? '' : 'disabled'} data-act="toast" data-v="Đã xuất bản ${t.code}.">Xuất bản</button>`, backBtn('bai', 'Kho Task')) + `<div class="edit"><nav class="toc" aria-label="Phần của bài">${SECS.map((s, i) => `<button class="nav ${i ? '' : 'nav--on'}" data-act="sec" data-v="${i}"><span>${s}</span></button>`).join('')}</nav><div>${SECS.map((s, i) => `<section class="box" id="sec${i}"><h2>${s}${i === 1 ? ` <span class="muted" style="font-weight:400">· ${t.form}</span>` : ''}</h2>${box[i]}</section>`).join('')}</div><aside class="pv" aria-label="Xem trước"><div class="pv__h"><b>Xem trước</b><button class="btn btn--sm" data-act="stub" data-v="Làm lại từ đầu">Làm lại từ đầu</button></div><div class="phone" lang="en"><p>${esc(t.body)}</p><p class="vi" lang="vi">${esc(t.vi)}</p><div class="pcard"><h3>Your answers</h3><table><thead><tr><th></th><th>a</th><th>b</th><th>c</th></tr></thead><tbody>${ans.map((_, i) => `<tr><td>${i + 1}</td><td><i></i></td><td><i></i></td><td><i></i></td></tr>`).join('')}</tbody></table></div></div></aside></div>`;
}

const LATER = { form: 'Task Form', phu: 'Nội dung phụ', ch: 'Cấu hình', gs: 'Giám sát' };
function view() {
  const [r, a, b, c] = route();
  if (r === 'lop') return !a ? classList() : b === 'em' ? student(a, c) : classPage(a, b);
  if (S.role === 'admin' && r === 'tk') return accounts();
  if (S.role === 'admin' && r === 'bai') return a ? editor(a) : library();
  if (S.role === 'admin' && LATER[r]) return head(LATER[r], '') + `<div class="body"><p class="empty">Trang này viết ở đợt 3, theo cùng kiểu bảng và hộp nổi. Chưa có trong bản phác.</p></div>`;
  return classList();
}
const PG = { A: 'A · Theo Lesson', B: 'B · Đủ 47 mã', C: 'C · Theo việc cần làm' };
function render(keep = true) {
  const [r, a] = route(); const y = keep ? ($('.main')?.scrollTop ?? 0) : 0;
  const rail = (r === 'bai' && a) || (innerWidth < 1024 && innerWidth >= 600);
  const inTab = r === 'lop' && a && route()[2] !== 'em' && (route()[2] ?? 'tien-do') === 'tien-do';
  const p = (act, cur, items) => items.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join('');
  $('#root').innerHTML = `<div class="app${rail ? ' rail' : ''}" style="height:100vh">${side()}<main class="main">${view()}</main></div><div class="proto" role="group" aria-label="Thanh điều khiển của bản phác"><b class="hide-s">Bản phác</b>${p('role', S.role, [['admin', 'Admin'], ['teacher', 'Giáo viên']])}${inTab ? `<span class="hide-s">Bảng tiến độ</span>${p('pg', S.pg, Object.entries(PG))}` : ''}</div>`;
  $('.main').scrollTop = y;
}

/* ── Hộp nổi, menu, câu báo ── */
function toast(text) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.innerHTML = I('circle-check', 18) + `<span>${esc(text)}</span>`; document.body.append(d); setTimeout(() => d.remove(), 4000); }
function modal(title, body, foot) { $('dialog')?.remove(); const d = document.createElement('dialog'); d.setAttribute('aria-label', title); d.innerHTML = `<div class="dh"><h2>${esc(title)}</h2><button class="btn btn--icon" style="width:32px;height:32px" data-act="close" aria-label="Đóng">${I('x', 18)}</button></div><div class="db">${body}<div class="df">${foot}</div></div>`; document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); return d; }
const cancel = '<button class="btn" data-act="close">Hủy</button>';
const parent = (p) => `<label class="f"><span>Số điện thoại phụ huynh</span><input class="in" inputmode="numeric" placeholder="${p?.phone ? 'Đang lưu: …' + p.phone : '10 số'}" /></label><label class="check"><input type="checkbox" ${p?.zalo ? 'checked' : ''} /><span>Phụ huynh đồng ý nhận tin Zalo</span></label><label class="check"><input type="checkbox" ${p?.rec ? 'checked' : ''} /><span>Phụ huynh đồng ý lưu ghi âm</span></label>`;
function accForm(role) { return `${seg(Object.entries(ROLE), role, 'newrole', 'Vai trò')}<label class="f" style="margin-top:16px"><span>${role === 'teacher' ? 'Họ tên giáo viên' : role === 'admin' ? 'Họ tên' : 'Họ tên học sinh'}</span><input class="in" id="fn" autofocus /></label><label class="f"><span>Tên đăng nhập</span><input class="in" id="un" /><small>Chữ không dấu, số, dấu chấm hoặc gạch. Ví dụ: an.nb</small></label>${role === 'student' ? parent() : ''}`; }
const showPw = (user) => modal('Mật khẩu tạm', `<p>Gửi riêng mật khẩu này cho <b>${esc(user)}</b>. Lần đăng nhập đầu phải đổi mật khẩu mới.</p><div class="pw"><code>k7m-qx3-vwp</code><button class="btn" data-act="copy" data-v="Đã sao chép mật khẩu tạm.">${I('copy')}Sao chép</button></div><p class="warnbox">Đóng hộp này là không xem lại được mật khẩu. Nếu quên, bạn đặt lại mật khẩu mới.</p>`, '<button class="btn btn--pri" data-act="close">Tôi đã gửi, đóng lại</button>');
const ask = (title, text, ok, act, id) => modal(title, `<p>${text}</p>`, `${cancel}<button class="btn ${/Khóa|Bỏ|Gỡ|Ẩn/.test(ok) ? 'btn--danger' : 'btn--pri'}" data-act="${act}" data-id="${id}" data-v="${esc(ok)}">${ok}</button>`);
const POP = {
  acc: (id) => { const p = people.find((x) => x.id === id); return [['key-round', 'Đặt lại mật khẩu', 'reset'], ...(p.me ? [] : [[p.status === 'locked' ? 'lock-open' : 'lock', p.status === 'locked' ? 'Mở khóa' : 'Khóa tài khoản', 'lock', p.status !== 'locked']])]; },
  task: (id) => { const t = tasks.find((x) => x.code === id); return t.state === 'hidden' ? [['eye', 'Khôi phục về nháp', 'tstate']] : [t.state === 'live' ? ['eye-off', 'Gỡ xuất bản', 'tstate', true] : ['check', 'Xuất bản', 'tstate']]; },
  class: () => [['copy', 'Sao chép tin nhắn mẫu', 'copymsg'], ['settings', 'Đổi khối của lớp', 'grade']],
  member: () => [['x', 'Bỏ khỏi lớp', 'kick', true]],
};
function popover(btn) {
  const was = btn.getAttribute('aria-expanded') === 'true'; shut(); if (was) return;
  const { kind, id } = btn.dataset; const d = document.createElement('div'); d.className = 'pop'; d.setAttribute('role', 'menu');
  d.innerHTML = POP[kind](id).map(([ic, t, act, bad]) => `<button role="menuitem" class="${bad ? 'bad' : ''}" data-act="${act}" data-id="${id}">${I(ic)}${t}</button>`).join('');
  document.body.append(d); const r = btn.getBoundingClientRect(); d.style.top = Math.min(r.bottom + 4, innerHeight - d.offsetHeight - 8) + 'px'; d.style.left = Math.max(8, r.right - d.offsetWidth) + 'px';
  btn.setAttribute('aria-expanded', 'true'); d.querySelector('button').focus();
}
const shut = () => { $('.pop')?.remove(); document.querySelectorAll('[aria-expanded=true][data-kind]').forEach((b) => b.setAttribute('aria-expanded', 'false')); };

const ACT = {
  drawer() { S.drawer = !S.drawer; render(); }, more(b) { popover(b); }, close(b) { b.closest('dialog').close(); },
  toast(b) { toast(b.dataset.v); }, copy(b) { toast(b.dataset.v); }, copymsg() { toast('Đã sao chép tin nhắn mẫu.'); }, stub(b) { toast(`${b.dataset.v}: chưa có trong bản phác.`); },
  role(b) { S.role = b.dataset.v; const h = location.hash; go(S.role === 'admin' ? 'bai' : 'lop'); if (h === location.hash) render(false); }, pg(b) { S.pg = b.dataset.v; render(); },
  only(b) { S.only = b.dataset.v; render(); }, tf(b) { S.tf = b.dataset.v; render(); }, lesson(b) { const v = +b.dataset.v; S.open = S.open === v ? 0 : v; const x = $('.wide').scrollLeft; render(); $('.wide').scrollLeft = x; },
  newacc() { modal('Tạo tài khoản', `<div id="af">${accForm('student')}</div>`, `${cancel}<button class="btn btn--pri" data-act="create">Tạo tài khoản</button>`); }, newrole(b) { $('#af').innerHTML = accForm(b.dataset.v); },
  create() { showPw($('#un').value.trim() || 'an.nb'); },
  editacc(b) { const p = people.find((x) => x.id === b.dataset.id); modal(`Hồ sơ ${p.user}`, `<label class="f"><span>Họ tên</span><input class="in" value="${esc(p.name)}" autofocus /></label>${p.role === 'student' ? parent(p) + '<p class="muted small" style="margin-top:12px">Bỏ đồng ý lưu ghi âm thì các bản đã lưu bị xóa hẳn trong khoảng một giờ.</p>' : ''}`, `${cancel}<button class="btn btn--pri" data-act="saved" data-v="Đã lưu hồ sơ ${p.user}.">Lưu thay đổi</button>`); },
  saved(b) { b.closest('dialog').close(); toast(b.dataset.v); },
  reset(b) { const p = people.find((x) => x.id === b.dataset.id); ask('Đặt lại mật khẩu', `Đặt lại mật khẩu của <b>${esc(p.name)}</b>? Người này bị đăng xuất khỏi mọi thiết bị.`, 'Đặt lại mật khẩu', 'reset2', p.id); }, reset2(b) { showPw(people.find((x) => x.id === b.dataset.id).user); },
  lock(b) { const p = people.find((x) => x.id === b.dataset.id); if (p.status === 'locked') { p.status = 'on'; render(); return toast(`Đã mở khóa ${p.user}.`); } ask('Khóa tài khoản', `Khóa tài khoản của <b>${esc(p.name)}</b>? Người này bị đăng xuất và không đăng nhập được cho tới khi mở lại.`, 'Khóa tài khoản', 'lock2', p.id); }, lock2(b) { const p = people.find((x) => x.id === b.dataset.id); p.status = 'locked'; b.closest('dialog').close(); render(); toast(`Đã khóa ${p.user}.`); },
  tstate(b) { const t = tasks.find((x) => x.code === b.dataset.id); if (t.state === 'live') return ask('Gỡ xuất bản', `Gỡ xuất bản <b>${t.code}</b>? Học sinh sẽ không mở được mã này.`, 'Gỡ xuất bản', 'tstate2', t.code); if (t.issues) return toast(`${t.code} còn ${t.issues.length} chỗ phải sửa: ${t.issues.join('; ')}.`); t.state = t.state === 'hidden' ? 'draft' : 'live'; render(); toast(`${t.code}: ${t.state === 'draft' ? 'đã khôi phục về nháp' : 'đã xuất bản'}.`); }, tstate2(b) { const t = tasks.find((x) => x.code === b.dataset.id); t.state = 'draft'; b.closest('dialog').close(); render(); toast(`${t.code}: đã gỡ xuất bản.`); },
  kick(b) { const p = people.find((x) => x.id === b.dataset.id); ask('Bỏ khỏi lớp', `Bỏ <b>${esc(p.name)}</b> khỏi lớp? Kết quả vẫn giữ trên tài khoản học sinh, nhưng bạn không xem được nữa.`, 'Bỏ khỏi lớp', 'saved', p.id).querySelector('[data-act=saved]').dataset.v = `Đã bỏ ${p.name} khỏi lớp.`; },
  grade() { modal('Đổi khối của lớp', '<label class="f"><span>Khối</span><select class="in" style="width:100%"><option>Khối 6</option><option>Khối 7</option><option>Khối 8</option><option>Khối 9</option></select></label><p class="muted small" style="margin-top:12px">Kết quả cũ vẫn giữ. Trang lớp và App của học sinh chuyển sang bài của khối mới.</p>', `${cancel}<button class="btn btn--pri" data-act="saved" data-v="Đã đổi khối.">Đổi khối</button>`); },
  newclass() { modal('Tạo lớp', `<label class="f"><span>Tên lớp</span><input class="in" autofocus placeholder="Ví dụ: 6A4" /></label><label class="f"><span>Khối</span><select class="in" style="width:100%"><option>Khối 6</option><option>Khối 7</option><option>Khối 8</option><option>Khối 9</option></select></label>${S.role === 'admin' ? '<label class="f"><span>Giáo viên</span><select class="in" style="width:100%"><option>Cô Phương Lan</option><option>Thầy Quốc Minh</option></select></label>' : ''}`, `${cancel}<button class="btn btn--pri" data-act="saved" data-v="Đã tạo lớp. Mã lớp: W8FJTR.">Tạo lớp</button>`); },
  invite() { modal('Mời học sinh', '<p class="muted small">Gửi mã lớp cho cả lớp là nhanh nhất. Mời riêng khi em đó đã có tên đăng nhập; em phải bấm Chấp nhận thì mới vào lớp.</p><label class="f" style="margin-top:14px"><span>Tên đăng nhập của học sinh</span><input class="in" autofocus /></label>', `${cancel}<button class="btn btn--pri" data-act="saved" data-v="Đã gửi lời mời.">Gửi lời mời</button>`); },
  sec(b) { $('#sec' + b.dataset.v).scrollIntoView({ behavior: 'smooth' }); document.querySelectorAll('.toc .nav').forEach((x) => x.classList.toggle('nav--on', x === b)); },
  ans(b) { b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); dirty(); }, save() { $('#save').disabled = true; $('#est').textContent = 'Đã lưu nháp, học sinh chưa thấy'; toast('Đã lưu nháp. Học sinh chưa thấy thay đổi này.'); },
};
function dirty() { if (!$('#save')) return; $('#save').disabled = false; $('#pub').disabled = false; $('#est').className = 'st st--warn'; $('#est').textContent = 'Có thay đổi chưa lưu'; }
addEventListener('click', (e) => {
  const b = e.target.closest('[data-act],[data-go]');
  if (!e.target.closest('.pop') && b?.dataset.act !== 'more') shut();
  if (!b) { if (S.drawer && !e.target.closest('.side')) { S.drawer = false; render(); } return; }
  if (b.dataset.go) { S.drawer = false; return b.dataset.go === location.hash.slice(2) ? render() : go(b.dataset.go); }
  const pop = b.closest('.pop'); ACT[b.dataset.act]?.(b); if (pop) shut();
});
addEventListener('input', (e) => { const k = e.target.dataset?.in; if (e.target.matches?.('[data-dirty]')) dirty(); if (!k) return; S[k] = e.target.value; const at = e.target.selectionStart; render(); const i = $(`[data-in=${k}]`); i.focus(); i.setSelectionRange(at, at); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { shut(); if (S.drawer) { S.drawer = false; render(); } } });
addEventListener('hashchange', () => { shut(); $('dialog')?.close(); render(false); });
let w = innerWidth; addEventListener('resize', () => { if (w !== innerWidth) { w = innerWidth; render(); } });
render(false);
