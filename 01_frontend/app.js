const $ = id => document.getElementById(id);
const SAMPLES = [
  ['พัสดุตกค้าง', 'TH-Post', 'พัสดุของท่านตกค้าง กรุณายืนยันที่อยู่ภายใน 24 ชม. คลิก bit.ly/th-post'],
  ['แจ้งเตือนจากธนาคาร', 'KBank', 'ธนาคารกสิกรไทยยกเลิกส่ง sms แนบลิงก์ให้ลูกค้าแล้ว ระวัง! อย่ากดลิงก์ที่มิจฉาชีพส่งแทรกเข้ากล่องข้อความ'],
  ['ลิงก์ธนาคารปลอม', '', 'http://kbank-verify.top/login'],
];
const VERDICT = {
  bad:  ['น่าจะเป็นของหลอก', ['อย่ากดลิงก์ อย่าโอนเงิน และอย่าตอบกลับ', 'ถ้ากดหรือโอนไปแล้ว ติดต่อธนาคารทันที และโทร 1441']],
  warn: ['ยังไม่แน่ใจ ตรวจเองอีกที', ['อย่าเพิ่งกดลิงก์ในข้อความ', 'เปิดแอปหรือเว็บทางการด้วยตัวเอง แล้วดูว่ามีเรื่องนี้จริงไหม']],
  ok:   ['ไม่พบความเสี่ยงสูง', ['ถ้ามีเรื่องเงินหรือรหัส ให้เช็กในแอปทางการอีกครั้ง']],
};
const LEVEL = { SCAM: 'bad', SUSPICIOUS: 'warn', LEGIT: 'ok', danger: 'bad', warn: 'warn', warning: 'warn', suspicious: 'warn', safe: 'ok', ok: 'ok' };
const CHECKS = { 'Short URL': 'ลิงก์ย่อ', 'Domain Age': 'อายุเว็บไซต์', 'Brand Impersonation': 'แอบอ้างแบรนด์', 'TLD Suspicious': 'นามสกุลเว็บน่าสงสัย', 'Form Analysis': 'อาจหลอกขอข้อมูล', 'Blacklist DB': 'อยู่ในรายชื่อเว็บอันตราย' };
const ONE_LINK = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#:]\S*)?$/i;
const LINKS = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s฀-๿]*)?/gi;

// Text from messages is always added as text, never as HTML
function el(tag, props = {}, ...kids) { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; }
function part(title, items) { return el('div', { className: 'part' }, el('h2', {}, title), el('ul', {}, ...items)); }
function point(title, detail) { return el('li', {}, title, ...(detail ? [el('small', {}, detail)] : [])); }

function show(item) {
  const { text, sender, isLink, data, level } = item, [title, advice] = VERDICT[level];
  const box = el('div', { className: level }, el('p', { className: 'verdict' }, title));
  if (sender && !isLink) box.append(el('p', { className: 'from' }, 'จาก ' + sender));
  const body = el('p', { className: 'marked' });
  if (isLink) body.append(text);
  else for (const h of data.highlights) body.append(h.type ? el('mark', {}, h.text) : h.text);
  box.append(body, part('ควรทำอะไรต่อ', advice.map(a => point(a))));
  const found = isLink ? data.checks.filter(c => c.kind !== 'ok').map(c => point(CHECKS[c.title] || c.title, c.sub))
                       : data.signals.map(s => point(s.label, s.detail));
  box.append(found.length ? part('สัญญาณที่พบ', found) : el('p', { className: 'part' }, 'ไม่พบสัญญาณเตือนจากกฎที่ตั้งไว้'));
  const links = isLink ? [] : [...new Set(text.match(LINKS) || [])];
  if (links.length) box.append(el('div', { className: 'part' }, el('h2', {}, 'ตรวจลิงก์ในข้อความนี้ต่อ'),
    ...links.map(l => el('button', { className: 'linkbtn', type: 'button', onclick: () => { $('text').value = l; $('sender').value = ''; check(); } }, l))));
  box.append(el('p', { className: 'foot' }, `คะแนนความเสี่ยง ${data.risk} จาก 100 ระบบตรวจผิดได้ อย่าใช้ผลนี้ตัดสินใจเรื่องเงินเพียงอย่างเดียว`));
  $('result').replaceChildren(box);
}

// Bring the verdict into view when it is off screen
function revealResult() {
  const top = $('result').getBoundingClientRect().top;
  if (top < 0 || top > innerHeight * 0.5) $('result').scrollIntoView({ block: 'start' });
}

async function check() {
  const text = $('text').value.trim(), sender = $('sender').value.trim();
  if (!text || $('go').disabled) return;
  const isLink = ONE_LINK.test(text);
  $('go').disabled = true; $('go').textContent = 'กำลังตรวจ';
  try {
    const r = await fetch(isLink ? '/analyze/url' : '/analyze/sms', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isLink ? { url: text } : { text, sender }) });
    // 429 = too many checks in a short time (rate limit). Check it before reading the body, which may not be JSON.
    if (r.status === 429) throw new Error('busy');
    const data = await r.json();
    if (!r.ok || data.error) throw new Error('server');
    const level = LEVEL[isLink ? data.type : data.label] || 'warn';
    show({ text, sender, isLink, data, level });
  } catch (e) {
    const busy = e.message === 'busy';
    $('result').replaceChildren(el('div', { className: 'empty' },
      el('h2', {}, busy ? 'ตรวจบ่อยเกินไป' : 'ตรวจไม่สำเร็จ'),
      el('p', {}, (busy ? 'กรุณารอประมาณ 1 นาที แล้วลองใหม่' : 'ระบบขัดข้องชั่วคราว ลองกดตรวจอีกครั้ง')
        + ' ข้อความของคุณยังอยู่ในช่อง')));
  }
  $('go').disabled = false; $('go').textContent = 'ตรวจข้อความ';
  revealResult();
}
$('form').addEventListener('submit', e => { e.preventDefault(); check(); });
$('samples').append(...SAMPLES.map(([name, sender, text]) => el('button', { type: 'button', onclick: () => { $('text').value = text; $('sender').value = sender; check(); } }, name)));
