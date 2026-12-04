/* ============================================================
   CYBERSENSE — app logic (loaded by index.html, styles in style.css)
   ============================================================ */

/* ---------- TWEAK DEFAULTS ---------- */
const TWEAKS = {
  "theme": "dark",
  "accent": "#00e87a",
  "accentGlow": "0,232,122",
  "accentFg": "#001a0a",
  "fontSize": 16
};

/* ---------- MOCK DATA ---------- */
const SMS_SCENARIOS = [
  {
    id: 'th-post',
    label: 'พัสดุไปรษณีย์ไทย',
    risk: 94,
    sender: 'ไปรษณีย์ไทย',
    text: 'ท่านมีพัสดุตกค้างที่ไปรษณีย์ไทย กรุณายืนยันที่อยู่ภายใน 24 ชม. มิฉะนั้นพัสดุจะถูกส่งคืน คลิก: th-post-verify[.]com',
    highlights: [
      { type: 'o', text: 'ไปรษณีย์ไทย' },
      { type: 'r', text: 'ภายใน 24 ชม.' },
      { type: 'r', text: 'มิฉะนั้น' },
      { type: 'y', text: 'th-post-verify[.]com' }
    ],
    signals: [
      { kind: 'bad', tag: 'URGENCY', title: 'สร้างความกดดันเรื่องเวลา', desc: '"ภายใน 24 ชม." เป็นกลยุทธ์เร่งให้รีบไม่ทันคิด' },
      { kind: 'bad', tag: 'FAKE URL', title: 'URL ปลอมที่เลียนแบบ', desc: 'ของจริงคือ thailandpost.th — โดเมนนี้ใหม่ แค่ 3 วัน' },
      { kind: 'warn', tag: 'IMPERSONATION', title: 'แอบอ้างหน่วยงาน', desc: 'อ้างตัวเป็นไปรษณีย์ไทย แต่เบอร์ไม่ตรงกับฐานข้อมูล' },
      { kind: 'bad', tag: 'PHISHING', title: 'พบในฐานข้อมูล Phishing', desc: 'มีการรายงานในฐานข้อมูล 4 แห่ง' }
    ]
  },
  {
    id: 'bank-otp',
    label: 'ตรวจพบการเข้าสู่ระบบที่ผิดปกติ',
    risk: 88,
    sender: '',
    text: 'บัญชีของคุณตรวจพบการเข้าสู่ระบบที่ผิดปกติ เพื่อความปลอดภัยของเงินในกระเป๋า ShopeePay กรุณาคลิกเปลี่ยนรหัสผ่านทันทีที่ https://shopee-security-check.com',
    highlights: [
      { type: 'r', text: 'แจ้งเตือน!' },
      { type: 'o', text: 'KBANK' },
      { type: 'r', text: 'ด่วน' },
      { type: 'r', text: 'ป้องกันการระงับบัญชี' },
      { type: 'y', text: 'kbank-secure[.]xyz/verify' }
    ],
    signals: [
      { kind: 'bad', tag: 'URGENCY', title: 'คำเร่งด่วน', desc: '"ด่วน" + "ระงับบัญชี" = แพทเทิร์น phishing คลาสสิก' },
      { kind: 'bad', tag: 'FAKE URL', title: 'โดเมนแปลกปลอม', desc: 'ธนาคารจริงไม่ใช้ .xyz — KBANK ใช้ kasikornbank.com' },
      { kind: 'warn', tag: 'IMPERSONATION', title: 'ปลอมตัวเป็นธนาคาร', desc: 'ใช้ชื่อ KBANK-Alert แต่ไม่ใช่ผู้ส่งจริง' },
      { kind: 'bad', tag: 'CTA', title: 'ขอให้ยืนยันตัวตน', desc: 'ธนาคารจริงไม่ขอให้ยืนยันตัวตนผ่าน SMS' }
    ]
  },
  {
    id: 'safe-otp',
    label: 'OTP',
    risk: 6,
    sender: '',
    text: 'รหัส OTP ของท่านคือ 847293 สำหรับทำรายการโอนเงิน (ใช้ได้ภายใน 3 นาที) ธนาคารไม่มีนโยบายขอรหัสนี้ผ่านช่องทางใดๆ',
    highlights: [],
    signals: [
      { kind: 'ok', tag: 'SENDER', title: 'ผู้ส่งตรงกับฐานข้อมูล', desc: 'KBANK เป็น sender ID ที่ลงทะเบียนถูกต้อง' },
      { kind: 'ok', tag: 'NO URL', title: 'ไม่มีลิงก์น่าสงสัย', desc: 'ข้อความไม่มี URL หรือ CTA ขอข้อมูล' },
      { kind: 'ok', tag: 'PATTERN', title: 'รูปแบบ OTP มาตรฐาน', desc: 'ตรงกับรูปแบบ OTP ของธนาคารจริง' }
    ]
  },
  {
    id: 'promo-fake',
    label: 'โปรโมชันรางวัลปลอม',
    risk: 79,
    sender: '0812345678',
    text: 'ยินดีด้วย! คุณได้รับเงินคืน 5,000 บาท จากเลขสมาชิกของคุณ คลิกรับสิทธิ์ทันที (เหลือ 2 ที่นั่ง): bit.ly/get-cash-th',
    highlights: [
      { type: 'r', text: 'ยินดีด้วย!' },
      { type: 'r', text: 'รับเงินคืน 5,000 บาท' },
      { type: 'r', text: 'รับสิทธิ์ทันที' },
      { type: 'r', text: 'เหลือ 2 ที่นั่ง' },
      { type: 'y', text: 'bit.ly/get-cash-th' }
    ],
    signals: [
      { kind: 'bad', tag: 'BAIT', title: 'เหยื่อล่อด้วยเงินรางวัล', desc: '"เงินคืน 5,000" ที่มาไม่มีที่มาน่าเชื่อถือ' },
      { kind: 'bad', tag: 'SCARCITY', title: 'สร้างความขาดแคลน', desc: '"เหลือ 2 ที่นั่ง" บีบให้รีบกด' },
      { kind: 'warn', tag: 'SHORT URL', title: 'Short URL ซ่อนปลายทาง', desc: 'bit.ly ซ่อน destination จริง' },
      { kind: 'bad', tag: 'UNKNOWN', title: 'เบอร์ไม่รู้จัก', desc: 'ส่งจากเบอร์มือถือ ไม่ใช่ sender ID องค์กร' }
    ]
  }
];

const LINK_SCENARIOS = [
  {
    id: 'th-post-fake',
    label: 'th-post-verify[.]com',
    url: 'https://th-post-verify.com/confirm?id=TH8842',
    risk: 96,
    verdict: 'อันตราย — Phishing Site',
    type: 'danger',
    impersonates: 'ไปรษณีย์ไทย',
    realDomain: 'thailandpost.th',
    checks: [
      { kind: 'bad', icon: 'cal', title: 'Domain Age', sub: 'จดทะเบียนเมื่อ 3 วันที่แล้ว', val: '3 วัน' },
      { kind: 'bad', icon: 'bank', title: 'Brand Impersonation', sub: 'หน้าตาเหมือนไปรษณีย์ไทย 94%', val: '94% match' },
      { kind: 'warn', icon: 'lock', title: 'SSL Certificate', sub: 'ใช้ self-signed cert ไม่น่าเชื่อถือ', val: 'Self-signed' },
      { kind: 'bad', icon: 'form', title: 'Form Analysis', sub: 'ขอเลขบัตรประชาชน + ที่อยู่', val: 'ข้อมูลส่วนตัว' },
      { kind: 'bad', icon: 'globe', title: 'Phishing DB', sub: 'พบใน 4 ฐานข้อมูลสากล', val: '4 matches' }
    ]
  },
  {
    id: 'kbank-xyz',
    label: 'kbank-secure[.]xyz',
    url: 'https://kbank-secure.xyz/verify',
    risk: 89,
    verdict: 'อันตราย — Banking Phishing',
    type: 'danger',
    impersonates: 'KBANK (กสิกรไทย)',
    realDomain: 'kasikornbank.com',
    checks: [
      { kind: 'bad', icon: 'cal', title: 'Domain Age', sub: 'จดทะเบียนเมื่อ 8 วันที่แล้ว', val: '8 วัน' },
      { kind: 'bad', icon: 'bank', title: 'Brand Impersonation', sub: 'ใช้โลโก้ KBANK โดยไม่ได้รับอนุญาต', val: 'KBANK' },
      { kind: 'bad', icon: 'lock', title: 'TLD Suspicious', sub: '.xyz ถูกใช้ใน scam บ่อย', val: '.xyz' },
      { kind: 'bad', icon: 'form', title: 'Form Analysis', sub: 'ขอ password + PIN ATM', val: 'Credential' },
      { kind: 'bad', icon: 'globe', title: 'Phishing DB', sub: 'พบใน 6 ฐานข้อมูลสากล', val: '6 matches' }
    ]
  },
  {
    id: 'short-url',
    label: 'bit.ly/xyz123',
    url: 'https://bit.ly/get-cash-th',
    risk: 62,
    verdict: 'น่าสงสัย — Short URL',
    type: 'warn',
    impersonates: null,
    realDomain: null,
    redirectsTo: 'free-cash-promo[.]top',
    checks: [
      { kind: 'warn', icon: 'globe', title: 'URL ปลายทาง', sub: 'redirects → free-cash-promo[.]top', val: 'Hidden' },
      { kind: 'bad', icon: 'cal', title: 'Domain Age', sub: 'ปลายทางใหม่ 2 สัปดาห์', val: '14 วัน' },
      { kind: 'warn', icon: 'lock', title: 'SSL Certificate', sub: 'มี SSL แต่ออกใหม่', val: 'Valid' },
      { kind: 'bad', icon: 'form', title: 'Content', sub: 'หน้าให้กรอกข้อมูลส่วนตัวเพื่อรับเงิน', val: 'Suspicious' }
    ]
  },
  {
    id: 'thailandpost-real',
    label: 'thailandpost.co.th',
    url: 'https://www.thailandpost.co.th',
    risk: 4,
    verdict: 'ปลอดภัย — เว็บจริง',
    type: 'safe',
    impersonates: null,
    realDomain: null,
    checks: [
      { kind: 'ok', icon: 'cal', title: 'Domain Age', sub: 'จดทะเบียนเมื่อ 22 ปีที่แล้ว', val: '22 ปี' },
      { kind: 'ok', icon: 'bank', title: 'Verified Brand', sub: 'เว็บทางการของไปรษณีย์ไทย', val: 'Official' },
      { kind: 'ok', icon: 'lock', title: 'SSL Certificate', sub: 'EV SSL ออกโดย DigiCert', val: 'Valid EV' },
      { kind: 'ok', icon: 'globe', title: 'Reputation', sub: 'ไม่พบในฐานข้อมูล phishing', val: 'Clean' }
    ]
  }
];

const VOICE_SCENARIOS = [
  {
    id: 'police',
    label: '🚨 ตำรวจ/DSI ปลอม',
    risk: 91,
    duration: '1:08',
    fileName: 'recording_call_police.m4a',
    fileSize: '512 KB',
    transcript: [
      { t: '00:02', s: 'สวัสดีครับ ผมเจ้าหน้าที่จาก DSI ตรวจสอบบัญชีของคุณ' },
      { t: '00:09', s: 'พบว่ามีชื่อคุณเข้าไปเกี่ยวข้องกับขบวนการฟอกเงิน' },
      { t: '00:18', s: 'ถ้าคุณไม่อยากถูกอายัดบัญชี ต้องโอนเงินมาตรวจสอบ' },
      { t: '00:29', s: 'ที่บัญชีกลางของกรมสอบสวนคดีพิเศษภายใน 30 นาที' },
      { t: '00:42', s: 'ห้ามวางสาย ห้ามโทรหาใครเด็ดขาด ไม่งั้นจะมีหมายจับ' },
      { t: '00:58', s: 'กรุณายืนยันชื่อและเลขบัตรประชาชนของคุณก่อนครับ' }
    ],
    signals: [
      { kind: 'bad', tag: 'IMPERSONATION', title: 'แอบอ้างเจ้าหน้าที่', desc: 'อ้างเป็น DSI — หน่วยงานจริงไม่โทรขอเงินทาง phone' },
      { kind: 'bad', tag: 'URGENCY', title: 'สร้างความกดดัน', desc: '"30 นาที" + "หมายจับ" บีบให้ตัดสินใจเร็ว' },
      { kind: 'bad', tag: 'ISOLATION', title: 'ตัดการติดต่อ', desc: '"ห้ามวางสาย ห้ามโทรหาใคร" = pattern scam ชัดเจน' },
      { kind: 'bad', tag: 'MONEY', title: 'ขอให้โอนเงิน', desc: 'หน่วยงานราชการไม่เคยขอให้โอนเงินมาตรวจสอบ' },
      { kind: 'bad', tag: 'PII', title: 'ขอข้อมูลส่วนตัว', desc: 'ขอเลขบัตรประชาชน — ข้อมูลที่ใช้ปลอมตัวได้' }
    ],
    callerName: 'หน่วยงาน DSI',
    callerNumber: '+66 02-xxx-xxxx',
    callerLabel: 'อาจเป็นมิจฉาชีพ',
    type: 'danger',
    verdict: 'สายมิจฉาชีพ — DSI ปลอม',
    checks: [
      { kind: 'bad', title: 'แอบอ้างเจ้าหน้าที่', sub: 'อ้างเป็น DSI — หน่วยงานจริงไม่โทรขอเงินทาง phone', val: 'IMPERSONATION' },
      { kind: 'bad', title: 'สร้างความกดดัน', sub: '"30 นาที" + "หมายจับ" บีบให้ตัดสินใจเร็ว', val: 'URGENCY' },
      { kind: 'bad', title: 'ตัดการติดต่อ', sub: '"ห้ามวางสาย ห้ามโทรหาใคร" = pattern scam ชัดเจน', val: 'ISOLATION' },
      { kind: 'bad', title: 'ขอให้โอนเงิน', sub: 'หน่วยงานราชการไม่เคยขอให้โอนเงินมาตรวจสอบ', val: 'MONEY' }
    ]
  },
  {
    id: 'bank-call',
    label: '🏦 แก๊งคอลธนาคารปลอม',
    risk: 84,
    duration: '0:55',
    fileName: 'recording_call_bank.m4a',
    fileSize: '438 KB',
    transcript: [
      { t: '00:01', s: 'สวัสดีค่ะ ที่นี่ฝ่ายความปลอดภัยของธนาคารกสิกร' },
      { t: '00:08', s: 'ระบบของเราตรวจพบการทำธุรกรรมผิดปกติในบัญชีของท่าน' },
      { t: '00:18', s: 'มีคนพยายามโอนเงินออก 50,000 บาทเมื่อสักครู่' },
      { t: '00:27', s: 'เพื่อยับยั้ง ต้องยืนยันรหัส OTP ที่จะส่งไปนะคะ' },
      { t: '00:38', s: 'กรุณาอ่านรหัสที่ได้รับให้ดิฉันบันทึกค่ะ' },
      { t: '00:48', s: 'ห้ามตัดสาย ห้ามใครเข้ามาขัดจังหวะนะคะ' }
    ],
    signals: [
      { kind: 'bad', tag: 'OTP STEAL', title: 'ขอรหัส OTP', desc: 'ธนาคารจริงไม่เคยขอ OTP ทางโทรศัพท์' },
      { kind: 'bad', tag: 'IMPERSONATION', title: 'ปลอมตัวเป็นธนาคาร', desc: 'อ้างฝ่ายความปลอดภัยกสิกร — ของจริงไม่โทรเชิงรุกแบบนี้' },
      { kind: 'bad', tag: 'FAKE THREAT', title: 'อ้างภัยเทียม', desc: '"โอน 50,000 บาท" สร้างเรื่องให้ตกใจ' },
      { kind: 'bad', tag: 'ISOLATION', title: 'ตัดการสื่อสาร', desc: '"ห้ามตัดสาย" — ห้ามให้คนรอบข้างเตือน' }
    ],
    callerName: 'ธนาคารกสิกรไทย',
    callerNumber: '+66 02-273-xxxx',
    callerLabel: 'ระดับเสี่ยงสูง',
    type: 'danger',
    verdict: 'สายมิจฉาชีพ — ปลอมเป็นธนาคาร',
    checks: [
      { kind: 'bad', title: 'ขอรหัส OTP', sub: 'ธนาคารจริงไม่เคยขอ OTP ทางโทรศัพท์', val: 'OTP STEAL' },
      { kind: 'bad', title: 'ปลอมตัวเป็นธนาคาร', sub: 'อ้างฝ่ายความปลอดภัยกสิกร — ของจริงไม่โทรเชิงรุกแบบนี้', val: 'IMPERSONATION' },
      { kind: 'bad', title: 'อ้างภัยเทียม', sub: '"โอน 50,000 บาท" สร้างเรื่องให้ตกใจ', val: 'FAKE THREAT' },
      { kind: 'bad', title: 'ตัดการสื่อสาร', sub: '"ห้ามตัดสาย" — ห้ามให้คนรอบข้างเตือน', val: 'ISOLATION' }
    ]
  },
  {
    id: 'normal-call',
    label: '✓ สายปกติ (ปลอดภัย)',
    risk: 8,
    duration: '0:42',
    fileName: 'recording_call_normal.m4a',
    fileSize: '356 KB',
    transcript: [
      { t: '00:01', s: 'หวัดดีครับพี่ ผมเอกที่ส่งของให้พี่เมื่อวาน' },
      { t: '00:08', s: 'อยากแจ้งว่าวันนี้พี่อาจได้พัสดุประมาณบ่ายสามครับ' },
      { t: '00:17', s: 'ถ้าพี่ไม่อยู่ผมจะฝากไว้กับ รปภ. ตามปกตินะครับ' },
      { t: '00:25', s: 'พี่สะดวกตรงไหนผมจัดให้ตามนั้น ไม่มีอะไรเร่งด่วนครับ' },
      { t: '00:35', s: 'ขอบคุณครับพี่ ไว้เจอกันบ่ายนี้ครับ' }
    ],
    signals: [
      { kind: 'ok', tag: 'CONTEXT', title: 'มีบริบทต่อเนื่อง', desc: 'อ้างถึงงานก่อนหน้าที่จับต้องได้ ไม่ใช่เรื่องลอย ๆ' },
      { kind: 'ok', tag: 'NO URGENCY', title: 'ไม่เร่งด่วน', desc: 'ไม่มีคำกดดัน ไม่ขู่ ไม่ขอข้อมูล' },
      { kind: 'ok', tag: 'NO MONEY', title: 'ไม่ขอเงิน/ข้อมูล', desc: 'ไม่ขอ OTP ไม่ขอเลขบัตร ไม่ขอโอน' }
    ],
    callerName: 'พี่เอก (ขนส่ง)',
    callerNumber: '+66 81-xxx-xxxx',
    callerLabel: 'เบอร์ปลอดภัย',
    type: 'safe',
    verdict: 'สายปกติ — ไม่พบสัญญาณเสี่ยง',
    checks: [
      { kind: 'ok', title: 'มีบริบทต่อเนื่อง', sub: 'อ้างถึงงานก่อนหน้าที่จับต้องได้ ไม่ใช่เรื่องลอย ๆ', val: 'CONTEXT' },
      { kind: 'ok', title: 'ไม่เร่งด่วน', sub: 'ไม่มีคำกดดัน ไม่ขู่ ไม่ขอข้อมูล', val: 'NO URGENCY' },
      { kind: 'ok', title: 'ไม่ขอเงิน/ข้อมูล', sub: 'ไม่ขอ OTP ไม่ขอเลขบัตร ไม่ขอโอน', val: 'NO MONEY' }
    ]
  }
];

/* ---------- STATE ---------- */
let currentScreen = 'home';
let currentVoiceTab = 'upload';
let selectedSmsScenario = null;
let selectedLinkScenario = null;
let selectedVoiceScenario = null;
let selectedCallScenario = null;
let history = [];
let stats = { count: 0, blocked: 0 };

/* ---------- INIT ---------- */
function init() {
  applyTweaks();
  renderScenarioPills();
  renderCallScenarios();
  loadHistory();
  startClock();
  bindTweaks();
  bindDropzone();
  selectedCallScenario = VOICE_SCENARIOS[0];
}

function startClock() {
  const tick = () => {
    const d = new Date();
    const h = String(d.getHours()).padStart(2,'0');
    const m = String(d.getMinutes()).padStart(2,'0');
    const t = `${h}:${m}`;
    const cl = document.getElementById('clock'); if (cl) cl.textContent = t;
    const cl2 = document.getElementById('call-clock'); if (cl2) cl2.textContent = t;
  };
  tick();
  setInterval(tick, 30000);
}

/* ---------- SCREEN NAV ---------- */
function goTo(name) {
  currentScreen = name;
  document.querySelectorAll('.screen').forEach(s => s.style.display = 'none');
  const screenEl = document.getElementById('screen-' + name);
  if (screenEl) {
    screenEl.style.display = 'flex';
    const body = screenEl.querySelector('.scr-body');
    if (body) body.scrollTop = 0;
  }
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.screen === name);
  });
  if (name === 'home') renderHistory();
}

/* ---------- SCENARIO PILLS ---------- */
function renderScenarioPills() {
  const sms = document.getElementById('sms-scenarios');
  sms.innerHTML = '';
  SMS_SCENARIOS.forEach(s => {
    const b = document.createElement('button');
    b.className = 'sc-pill';
    b.textContent = s.label;
    b.onclick = () => selectSms(s);
    sms.appendChild(b);
  });

  const link = document.getElementById('link-scenarios');
  link.innerHTML = '';
  LINK_SCENARIOS.forEach(s => {
    const b = document.createElement('button');
    b.className = 'sc-pill';
    b.textContent = s.label;
    b.onclick = () => selectLink(s);
    link.appendChild(b);
  });

  const voice = document.getElementById('voice-scenarios');
  voice.innerHTML = '';
  VOICE_SCENARIOS.forEach(s => {
    const b = document.createElement('button');
    b.className = 'sc-pill';
    b.textContent = s.label;
    b.onclick = () => selectVoice(s);
    voice.appendChild(b);
  });
}

function renderCallScenarios() {
  const wrap = document.getElementById('call-scenarios');
  wrap.innerHTML = '';
  VOICE_SCENARIOS.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'scen-list-item' + (i === 0 ? ' active' : '');
    const riskColor = s.risk >= 70 ? 'var(--red)' : s.risk >= 40 ? 'var(--yellow)' : 'var(--accent)';
    
    b.innerHTML = `
      <div class="scen-list-item-wrapper">
        <div class="scen-list-item-content">
          <div class="scen-list-item-title">${s.label}</div>
          <div class="scen-list-item-subtitle">${s.duration} · ${s.callerNumber}</div>
        </div>
        <div class="scen-list-item-risk" style="color: ${riskColor}">ความเสี่ยง ${s.risk}%</div>
      </div>
    `;
    
    b.onclick = () => {
      wrap.querySelectorAll('.scen-list-item').forEach(el => el.classList.remove('active'));
      b.classList.add('active');
      selectedCallScenario = s;
    };
    wrap.appendChild(b);
  });
}

/* ---------- FEATURE: SMS ---------- */
function selectSms(s) {
  selectedSmsScenario = s;
  document.getElementById('sms-input').value = s.text;
  document.querySelectorAll('#sms-scenarios .sc-pill').forEach(p => {
    p.classList.toggle('active', p.textContent === s.label);
  });
  document.getElementById('sms-result').innerHTML = '';
}

function clearSmsInput() {
  document.getElementById('sms-input').value = '';
  selectedSmsScenario = null;
  document.querySelectorAll('#sms-scenarios .sc-pill').forEach(p => p.classList.remove('active'));
  document.getElementById('sms-result').innerHTML = '';
}



async function analyzeSms() {
  const txt = document.getElementById('sms-input').value.trim();
  if(!txt) {
    alert('กรุณากรอกข้อความ SMS ที่ต้องการตรวจสอบ');
    return;
  }

  const load = document.getElementById('sms-loading');
  const res = document.getElementById('sms-result');
  const btn = document.getElementById('sms-analyze-btn');
  const sub = document.getElementById('sms-substep');

  load.classList.remove('hide');
  res.innerHTML = '';
  btn.disabled = true;

  const steps = ['› TOKENIZE TEXT', '› EXTRACT FEATURES', '› SCAM PATTERN MATCH', '› COMPUTE RISK SCORE'];
  let idx = 0;
  const stepInterval = setInterval(() => {
    if(idx < steps.length) sub.textContent = steps[idx++];
  }, 400);

  try {
    const response = await fetch('/analyze/sms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'
      },
      body: JSON.stringify({ text: txt, sender: '' })
    });

    if (!response.ok) throw new Error('Server Error');
    const data = await response.json();

    clearInterval(stepInterval);
    load.classList.add('hide');
    btn.disabled = false;
    showSmsResult(data);

  } catch (error) {
    clearInterval(stepInterval);
    await sleep(1800);
    load.classList.add('hide');
    btn.disabled = false;
    res.innerHTML = '<div class="glass-card" style="margin-top:20px;"><p style="color:var(--red)">เชื่อมต่อ AI ไม่ได้ ลองใหม่อีกครั้ง</p></div>';
  }
}

// ฟังก์ชันสำหรับนำข้อมูลที่ได้จาก AI มาแปะในหน้าเว็บ
function renderResult(data) {
  const res = document.getElementById('sms-result');
  res.innerHTML = `
    <div class="glass-card" style="margin-top: 20px;">
        <h3>ผลการวิเคราะห์</h3>
        <p>ความเสี่ยง: <strong class="neon-text">${data.risk}%</strong></p>
        <p>ประเภท: ${data.label}</p>
    </div>
  `;
}



// map signal type -> css color class (กลับมาจากที่แก้เมื่อคืน)
const HL_COLOR = {
  FAKE_URL: 'hl-red', GAMBLING: 'hl-red',
  URGENCY: 'hl-orange', BAIT: 'hl-orange',
  IMPERSONATION: 'hl-yellow',
};
// Escape text before putting it into innerHTML. Covers quotes too, so it is
// also safe inside attribute values. Use it on anything that comes from the
// backend, the user, or localStorage.
function escapeHTML(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showSmsResult(data) {
  // data = real API response { risk, label, signals[], highlights[] }
  const risk = Number(data.risk) || 0;
  const cls = risk >= 70 ? 'r-high' : risk >= 40 ? 'r-mid' : 'r-low';
  let lbl = 'เสี่ยงสูงมาก';
  if (risk < 70) lbl = 'ควรเฝ้าระวัง';
  if (risk < 40) lbl = 'ความเสี่ยงต่ำ';

  // build highlight from real chunks (null = plain text)
  let highlightHtml = '';
  if (data.highlights && data.highlights.length) {
    highlightHtml = data.highlights.map(h => {
      const safe = escapeHTML(h.text);
      if (!h.type) return safe;
      const c = HL_COLOR[h.type] || 'hl-orange';
      return `<span class="${c}">${safe}</span>`;
    }).join('');
  } else {
    highlightHtml = escapeHTML(data.text || '');
  }

  // build signals — backend sends {type, kind, label, detail}
  let sigsHtml = '';
  data.signals.forEach(g => {
    sigsHtml += `
      <div class="sig">
        <div class="sig-ico ${g.kind === 'bad' ? 'bad' : g.kind === 'warn' ? 'warn' : 'ok'}">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="${g.kind === 'ok' ? 'M9 12l2 2 4-4' : 'M12 8v4M12 16h.01'}" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <div class="sig-body">
          <div class="sig-title">${escapeHTML(g.label)}</div>
          <div class="sig-desc">${escapeHTML(g.detail)}</div>
        </div>
        <div class="sig-tag">${escapeHTML(g.type)}</div>
      </div>
    `;
  });

  document.getElementById('sms-result').innerHTML = `
    <div class="result-card ${cls}">
      <div class="verdict-row">
        <div class="verdict-label">
          <div class="v-eyebrow">ผลวิเคราะห์</div>
          <div class="v-title">${lbl}</div>
        </div>
        <div class="risk-num">${risk}<small>%</small></div>
      </div>
      <div class="risk-track-wrap">
        <div class="risk-track"><div class="risk-prog" style="width:${risk}%"></div></div>
      </div>
    </div>

    <div class="xai-block">
      <div class="xai-head">▸ จุดสังเกตในข้อความ (Explainable AI)</div>
      <div class="xai-quote">${highlightHtml}</div>
    </div>

    <div class="signal-list">
      <div class="xai-head">▸ สัญญาณอันตรายที่ตรวจพบ (${data.signals.length})</div>
      ${sigsHtml}
    </div>
  `;
  saveToHistory('SMS', 'ผลวิเคราะห์', risk);
}

/* ---------- FEATURE: LINK SCAN ---------- */
function selectLink(s) {
  selectedLinkScenario = s;
  document.getElementById('link-input').value = s.url;
  document.querySelectorAll('#link-scenarios .sc-pill').forEach(p => {
    p.classList.toggle('active', p.textContent === s.label);
  });
  document.getElementById('link-result').innerHTML = '';
}

async function scanLink() {
  const url = document.getElementById('link-input').value.trim();
  if(!url) return;

  const load = document.getElementById('link-loading');
  const res = document.getElementById('link-result');
  const sub = document.getElementById('link-substep');

  load.classList.remove('hide');
  res.innerHTML = '';

  // loading steps animation (เหมือนเดิม)
  const steps = ['› DOMAIN DNS LOOKUP', '› SSL CERT CHECK', '› BRAND VISUAL MATCHING', '› PHISHING DB SCANNED'];
  let idx = 0;
  const iv = setInterval(() => {
    if(idx < steps.length) sub.textContent = steps[idx++];
  }, 400);

  try {
    const response = await fetch('/analyze/url', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'
      },
      body: JSON.stringify({ url: url })
    });
    if (!response.ok) throw new Error('Server Error');
    const data = await response.json();

    clearInterval(iv);
    load.classList.add('hide');
    openTakeover(data);                       // ส่ง data จริงเข้า popup
    saveToHistory('LINK', data.url || url, data.risk);

  } catch (error) {
    clearInterval(iv);
    load.classList.add('hide');
    res.innerHTML = '<div class="glass-card" style="margin-top:20px;"><p style="color:var(--red)">เชื่อมต่อ AI ไม่ได้ ลองใหม่อีกครั้ง</p></div>';
  }
}

function showLinkResult(url) {
  let s = selectedLinkScenario;
  if(!s || s.url !== url) {
    s = {
      url: url,
      risk: url.includes('gov') || url.includes('.co.th') ? 8 : 68,
      verdict: url.includes('gov') || url.includes('.co.th') ? 'ปลอดภัย — ตรวจสอบแล้ว' : 'พึงระวัง — โดเมนไม่คุ้นเคย',
      type: (url.includes('gov') || url.includes('.co.th')) ? 'safe' : 'warn',
      impersonates: null,
      checks: [
        { kind: 'warn', icon: 'globe', title: 'Reputation', sub: 'ลิงก์ภายนอกธรรมดา ไม่พบประวัติเสีย', val: 'Unknown' },
        { kind: 'ok', icon: 'lock', title: 'SSL Cert', sub: 'การเชื่อมต่อเข้ารหัสปลอดภัย', val: 'Valid' }
      ]
    };
  }

  openTakeover(s);
  saveToHistory('LINK', s.url || s.label || url, s.risk);
}

/* ---------- FEATURE: VOICE SHIELD ---------- */
function switchVoiceTab(t) {
  currentVoiceTab = t;
  document.querySelectorAll('#voice-tabs .tab').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === t);
  });
  document.getElementById('voice-upload').classList.toggle('hide', t !== 'upload');
  document.getElementById('voice-call').classList.toggle('hide', t !== 'call');
}

function pickFile() { document.getElementById('audio-file').click(); }
function onFilePicked() {
  const f = document.getElementById('audio-file').files[0];
  if(!f) return;
  selectedVoiceScenario = null;
  document.querySelectorAll('#voice-scenarios .sc-pill').forEach(p => p.classList.remove('active'));
  showFileRow(f.name, (f.size/1024/1024).toFixed(2) + ' MB');
}

function showFileRow(name, size) {
  const row = document.getElementById('voice-file-row');
  row.classList.remove('hide');
  row.innerHTML = `
    <div class="file-row">
      <div class="file-icon"><svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div>
      <div class="file-meta">
        <div class="file-name">${escapeHTML(name)}</div>
        <div class="file-size">${escapeHTML(size)}</div>
      </div>
      <div class="wave"><span></span><span></span><span></span><span></span><span></span></div>
    </div>
  `;
  document.getElementById('voice-action-row').style.display = 'flex';
  document.getElementById('voice-result').innerHTML = '';
}

function selectVoice(s) {
  selectedVoiceScenario = s;
  document.querySelectorAll('#voice-scenarios .sc-pill').forEach(p => {
    p.classList.toggle('active', p.textContent === s.label);
  });
  showFileRow(s.fileName, s.fileSize);
}

function analyzeVoice() {
  const load = document.getElementById('voice-loading');
  const sub = document.getElementById('voice-substep');
  const ltxt = document.getElementById('voice-loading-text');
  const res = document.getElementById('voice-result');

  load.classList.remove('hide');
  res.innerHTML = '';

  ltxt.textContent = 'กำลังถอดเสียงเป็นข้อความไทย...';
  sub.textContent = '› SPEECH-TO-TEXT NLP';

  setTimeout(() => {
    ltxt.textContent = 'กำลังวิเคราะห์บริบทการหลอกลวง...';
    sub.textContent = '› SCAM CONTEXT DETECTION';

    setTimeout(() => {
      load.classList.add('hide');
      showVoiceResult();
    }, 1200);
  }, 1200);
}

function showVoiceResult() {
  let s = selectedVoiceScenario;
  if(!s) {
    s = {
      risk: 42,
      transcript: [
        { t: '00:01', s: 'เออฮัลโหล ได้ยินไหมครับ พัสดุคุณมีปัญหานิดหน่อยนะ' },
        { t: '00:07', s: 'ให้แอดไลน์เบอร์นี้แล้วส่งรูปหน้าบัตรมาหน่อยครับ' }
      ],
      signals: [
        { kind: 'warn', tag: 'PII REQUEST', title: 'ขอข้อมูลส่วนตัว', desc: 'มีคำขอให้ส่งหน้าบัตรประชาชนทางแอปแชท' }
      ]
    };
  }

  const cls = s.risk >= 70 ? 'r-high' : s.risk >= 40 ? 'r-mid' : 'r-low';
  let lbl = s.risk >= 70 ? 'สายหลอกลวงแน่นอน' : s.risk >= 40 ? 'มีความน่าสงสัย' : 'สายปกติปลอดภัย';

  let linesHtml = '';
  s.transcript.forEach(l => {
    linesHtml += `
      <div class="tr-line">
        <span class="tr-time">${l.t}</span>
        <span class="tr-text">${l.s}</span>
      </div>
    `;
  });

  let sigsHtml = '';
  s.signals.forEach(g => {
    sigsHtml += `
      <div class="sig">
        <div class="sig-ico ${g.kind === 'bad' ? 'bad' : g.kind === 'warn' ? 'warn' : 'ok'}">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="${g.kind === 'ok' ? 'M9 12l2 2 4-4' : 'M12 8v4M12 16h.01'}" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <div class="sig-body">
          <div class="sig-title">${g.title}</div>
          <div class="sig-desc">${g.desc}</div>
        </div>
        <div class="sig-tag">${g.tag}</div>
      </div>
    `;
  });

  document.getElementById('voice-result').innerHTML = `
    <div class="result-card ${cls}">
      <div class="verdict-row">
        <div class="verdict-label">
          <div class="v-eyebrow">ผลวิเคราะห์ไฟล์เสียง</div>
          <div class="v-title">${lbl}</div>
        </div>
        <div class="risk-num">${s.risk}<small>%</small></div>
      </div>
      <div class="risk-track-wrap">
        <div class="risk-track"><div class="risk-prog" style="width:${s.risk}%"></div></div>
      </div>
    </div>

    <div class="transcript">
      <div class="transcript-head"><span class="lbl">▸ ข้อความที่ถอดถอนได้</span></div>
      <div class="transcript-body">${linesHtml}</div>
    </div>

    <div class="signal-list">
      <div class="xai-head">▸ คีย์เวิร์ดอันตรายในเสียง (${s.signals.length})</div>
      ${sigsHtml}
    </div>
  `;
}

/* ---------- CALL SIMULATION ---------- */
let callTimerInterval = null;
let liveFeedIndex = 0;
let liveFeedInterval = null;

function startIncomingCall() {
  const s = selectedCallScenario || VOICE_SCENARIOS[0];
  const overlay = document.getElementById('call-overlay');
  overlay.setAttribute('data-state', 'incoming');
  overlay.classList.add('show');

  document.getElementById('call-name').textContent = s.callerName;
  document.getElementById('call-number').textContent = s.callerNumber;
  document.getElementById('call-avatar-content').textContent = s.callerName.charAt(0);
  document.getElementById('call-label').textContent = 'สายเรียกเข้า';
  document.getElementById('call-susp').style.display = s.risk >= 60 ? 'inline-flex' : 'none';

  document.getElementById('live-panel').classList.remove('show');
  document.getElementById('call-rec').classList.remove('show');
}

function answerCall() {
  const overlay = document.getElementById('call-overlay');
  overlay.setAttribute('data-state', 'answered');
  document.getElementById('call-label').textContent = 'กำลังสนทนา';

  document.getElementById('call-rec').classList.add('show');
  startCallTimer();

  const s = selectedCallScenario || VOICE_SCENARIOS[0];
  if(s.risk > 10) {
    setTimeout(() => {
      document.getElementById('live-panel').classList.add('show');
      startLiveAiFeed(s);
    }, 1000);
  }
}

function startCallTimer() {
  let sec = 0;
  const el = document.getElementById('call-timer');
  el.textContent = '00:00';
  callTimerInterval = setInterval(() => {
    sec++;
    const m = String(Math.floor(sec/60)).padStart(2,'0');
    const s = String(sec%60).padStart(2,'0');
    el.textContent = `${m}:${s}`;
  }, 1000);
}

function startLiveAiFeed(s) {
  const feed = document.getElementById('live-feed');
  const bar = document.getElementById('live-bar');
  const pct = document.getElementById('live-pct');
  const stage = document.getElementById('live-stage');

  feed.innerHTML = '';
  liveFeedIndex = 0;
  bar.style.width = '0%';
  pct.textContent = '0%';
  stage.textContent = 'วิเคราะห์เสียง...';

  const lines = s.transcript;
  const triggerNext = () => {
    if(liveFeedIndex < lines.length) {
      const l = lines[liveFeedIndex];
      const isAlert = s.risk >= 60 && liveFeedIndex >= 2;

      const div = document.createElement('div');
      div.className = 'feed-line' + (isAlert ? ' alert' : '');
      div.innerHTML = `<span class="feed-time">${l.t}</span><span class="feed-text">${l.s}</span>`;
      feed.appendChild(div);
      feed.scrollTop = feed.scrollHeight;

      const progress = Math.min(100, Math.round(((liveFeedIndex + 1) / lines.length) * 100));
      bar.style.width = progress + '%';
      pct.textContent = progress + '%';

      if(isAlert && liveFeedIndex === lines.length - 1) {
        stage.textContent = '🚨 ตรวจพบโกง!';
        stage.style.color = 'var(--red)';
        setTimeout(() => {
          endCall(true);
        }, 1500);
        return;
      }

      liveFeedIndex++;
      liveFeedInterval = setTimeout(triggerNext, 2500);
    }
  };

  liveFeedInterval = setTimeout(triggerNext, 1000);
}

function endCall(autoResult) {
  clearInterval(callTimerInterval);
  clearTimeout(liveFeedInterval);
  document.getElementById('call-overlay').classList.remove('show');
  if(autoResult) {
    const s = selectedCallScenario || VOICE_SCENARIOS[0];
    saveToHistory('CALL', s.callerName, s.risk);
    openTakeover(s);
  }
}

/* ---------- TAKEOVER OVERLAY ---------- */
function openTakeover(s) {
  const tk = document.getElementById('takeover');
  tk.className = 'takeover ' + (s.type || (s.risk >= 50 ? 'danger' : 'safe'));
  tk.classList.add('show');

  let rowsHtml = '';
  (s.checks || []).forEach(c => {
    let vc = 'v-ok';
    if(c.kind === 'bad') vc = 'v-bad';
    if(c.kind === 'warn') vc = 'v-warn';

    rowsHtml += `
      <div class="row">
        <div class="check-ico ${vc.replace('v-','bg-')}">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="${c.kind === 'ok' ? 'M9 12l2 2 4-4' : 'M12 8v4M12 16h.01'}"/></svg>
        </div>
        <div class="check-text">
          <div class="check-title">${escapeHTML(c.title)}</div>
          <div class="check-sub">${escapeHTML(c.sub)}</div>
        </div>
        <div class="check-val ${vc}">${escapeHTML(c.val)}</div>
      </div>
    `;
  });

  const isLink = !!s.url;
  const risk = Number(s.risk) || 0;

  tk.innerHTML = `
    <button class="icon-btn takeover-close" onclick="closeTakeover()" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg></button>
    <div class="takeover-hero">
      <div class="takeover-icon">
        <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      </div>
      <h2 class="takeover-title">${escapeHTML(s.verdict || (risk >= 60 ? 'สายเสี่ยงภัยคุกคาม' : 'สายปลอดภัย'))}</h2>
      <p class="takeover-sub">${isLink ? 'Sandbox ป้องกันเบราว์เซอร์หลักของคุณปลอดภัย' : 'ระบบป้องกันเสียงอัตโนมัติตัดสายความเสี่ยงสูงให้คุณแล้ว'}</p>

      ${isLink ? `<div class="takeover-url">${escapeHTML(s.url)}</div>` : `<div style="font-size:15px;font-weight:600;">${escapeHTML(s.callerName)}</div>`}

      <div class="takeover-risk">${risk}<small>%</small></div>
      <div class="takeover-risk-lbl">ดัชนีชี้วัดความเสี่ยง AI</div>
    </div>

    <div class="takeover-checks">
      ${rowsHtml}
    </div>

    <div class="takeover-actions">
      ${risk >= 50 ? `
        <button class="btn btn-danger" id="takeover-block">🛡️ บล็อกและแจ้งเบาะแส</button>
        <button class="btn btn-ghost" onclick="closeTakeover()">ปิดหน้าต่างเตือน</button>
      ` : `
        <button class="btn btn-primary" onclick="closeTakeover()">รับทราบความปลอดภัย</button>
      `}
    </div>
  `;

  // Attach the handler here instead of building an onclick="..." string,
  // so the URL / caller name never gets parsed as code.
  const blockBtn = document.getElementById('takeover-block');
  if (blockBtn) {
    blockBtn.addEventListener('click', () => {
      closeTakeover();
      saveToHistory(isLink ? 'LINK' : 'CALL', isLink ? (s.url || s.label) : s.callerName, risk);
    });
  }
}

function closeTakeover() {
  document.getElementById('takeover').classList.remove('show');
}

/* ---------- HISTORY DECK ---------- */
function saveToHistory(type, sender, risk) {
  const item = {
    type: type,
    sender: sender,
    risk: risk,
    time: new Date().toLocaleTimeString('th-TH', {hour:'2-digit', minute:'2-digit'})
  };
  history.unshift(item);
  if(history.length > 20) history.pop();
  localStorage.setItem('cs_hist', JSON.stringify(history));
  renderHistory();
  updateHomeStats();
  // flash nav icon
  const btn = document.querySelector('.nav-item[data-screen="history"]');
  if(btn) {
    btn.style.color = 'var(--accent)';
    setTimeout(() => { btn.style.color = ''; }, 600);
  }
}

function loadHistory() {
  const h = localStorage.getItem('cs_hist');
  if(h) history = JSON.parse(h);
  updateHomeStats();
  renderHistory();
}

function updateHomeStats() {
  const count  = history.length;
  const safe   = history.filter(h => h.risk < 40).length;
  const warn   = history.filter(h => h.risk >= 40 && h.risk < 70).length;
  const danger = history.filter(h => h.risk >= 70).length;
  const setEl = (id, val) => { const e = document.getElementById(id); if(e) e.textContent = val; };
  setEl('stat-count',   count);
  setEl('stat-blocked', danger);
  setEl('hist-total',   count);
  setEl('hist-safe',    safe);
  setEl('hist-warn',    warn);
  setEl('hist-danger',  danger);
}

function clearHistory() {
  history = [];
  localStorage.removeItem('cs_hist');
  updateHomeStats();
  renderHistory();
}

const TYPE_META = {
  SMS:  { label:'SMS',  color:'#00e87a', icon:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
  LINK: { label:'LINK', color:'#4a9eff', icon:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>' },
  CALL: { label:'CALL', color:'#a855f7', icon:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>' },
};

function renderHistory() {
  const el = document.getElementById('history-list');
  if(!el) return;
  if(history.length === 0) {
    el.innerHTML = `
      <div class="empty-state" style="margin-top:24px;">
        <div class="empty-ico">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 2"/></svg>
        </div>
        <div>ยังไม่มีประวัติการตรวจสอบ</div>
        <div style="font-size:11px; color:var(--dim2); margin-top:4px;">ลองวิเคราะห์ SMS ลิงก์ หรือสาย</div>
      </div>`;
    return;
  }
  el.innerHTML = history.map((h, i) => {
    // history comes from localStorage and holds scanned URLs — escape it
    h = { ...h, risk: Number(h.risk) || 0, sender: escapeHTML(h.sender), time: escapeHTML(h.time) };
    const riskColor = h.risk >= 70 ? 'var(--red)' : h.risk >= 40 ? 'var(--yellow)' : 'var(--accent)';
    const bgAlpha   = h.risk >= 70 ? 'rgba(255,61,90,0.08)' : h.risk >= 40 ? 'rgba(255,176,46,0.08)' : 'rgba(0,232,122,0.08)';
    const borderClr = h.risk >= 70 ? 'rgba(255,61,90,0.25)' : h.risk >= 40 ? 'rgba(255,176,46,0.25)' : 'rgba(0,232,122,0.25)';
    const meta = TYPE_META[h.type] || TYPE_META.SMS;
    const isNew = i === 0;
    return `
      <div class="hist-item" style="animation:${isNew ? 'histSlideIn 0.35s cubic-bezier(.4,0,.2,1)' : 'none'}; background:${bgAlpha}; border-color:${borderClr}; margin-bottom:8px;">
        <div class="hist-icon" style="background:${bgAlpha}; color:${riskColor}; border:1px solid ${borderClr};">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${meta.icon}</svg>
        </div>
        <div class="hist-text">
          <div class="hist-title">${h.sender}</div>
          <div class="hist-meta" style="color:${meta.color}; font-size:10px; font-family:var(--font-mono);">${meta.label} · ${h.time}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:var(--font-mono); font-weight:700; font-size:16px; color:${riskColor}; line-height:1;">${h.risk}%</div>
          <div style="font-size:9px; color:var(--dim); margin-top:2px;">${h.risk >= 70 ? 'อันตราย' : h.risk >= 40 ? 'เฝ้าระวัง' : 'ปลอดภัย'}</div>
        </div>
      </div>`;
  }).join('');
}

/* ---------- EXTRA CORES: DESIGN TWEAKS ---------- */
function openTweaks() {
  document.getElementById('tweaks-panel').classList.add('show');
  document.getElementById('panel-overlay').classList.add('show');
}
function closeTweaks() {
  document.getElementById('tweaks-panel').classList.remove('show');
  document.getElementById('panel-overlay').classList.remove('show');
}

function bindTweaks() {
  document.querySelectorAll('#theme-toggle button').forEach(b => {
    b.onclick = () => {
      TWEAKS.theme = b.dataset.theme;
      applyTweaks();
    };
  });

  document.querySelectorAll('#accent-swatches .swatch').forEach(s => {
    s.onclick = () => {
      TWEAKS.accent = s.dataset.accent;
      TWEAKS.accentGlow = s.dataset.glow;
      TWEAKS.accentFg = s.dataset.fg;
      applyTweaks();
    };
  });

  const slider = document.getElementById('font-slider');
  if (slider) {
    slider.oninput = () => {
      TWEAKS.fontSize = parseInt(slider.value, 10);
      document.getElementById('font-val').textContent = TWEAKS.fontSize + 'px';
      document.documentElement.style.setProperty('--font-base', TWEAKS.fontSize + 'px');
    };
  }
}

function applyTweaks() {
  const root = document.documentElement;
  const phone = document.getElementById('phone');
  phone.setAttribute('data-theme', TWEAKS.theme);

  root.style.setProperty('--accent', TWEAKS.accent);
  root.style.setProperty('--accent-glow', TWEAKS.accentGlow);
  root.style.setProperty('--accent-fg', TWEAKS.accentFg);
  root.style.setProperty('--font-base', TWEAKS.fontSize + 'px');

  // Sync theme toggle buttons
  document.querySelectorAll('#theme-toggle button').forEach(b => {
    b.classList.toggle('active', b.dataset.theme === TWEAKS.theme);
  });
  // Sync accent swatches
  document.querySelectorAll('#accent-swatches .swatch').forEach(s => {
    s.classList.toggle('active', s.dataset.accent === TWEAKS.accent);
  });
  // Sync font slider
  const slider = document.getElementById('font-slider');
  if (slider) {
    slider.value = TWEAKS.fontSize;
    const fv = document.getElementById('font-val');
    if (fv) fv.textContent = TWEAKS.fontSize + 'px';
  }
}

function randomizeAll() {
  const s1 = SMS_SCENARIOS[Math.floor(Math.random()*SMS_SCENARIOS.length)];
  selectSms(s1);
  const s2 = LINK_SCENARIOS[Math.floor(Math.random()*LINK_SCENARIOS.length)];
  selectLink(s2);
  const s3 = VOICE_SCENARIOS[Math.floor(Math.random()*VOICE_SCENARIOS.length)];
  selectVoice(s3);
  closeTweaks();
}

function bindDropzone() {
  const dz = document.getElementById('dropzone');
  ['dragenter', 'dragover'].forEach(n => {
    dz.addEventListener(n, e => { e.preventDefault(); dz.classList.add('drag'); }, false);
  });
  ['dragleave', 'drop'].forEach(n => {
    dz.addEventListener(n, e => { e.preventDefault(); dz.classList.remove('drag'); }, false);
  });
  dz.addEventListener('drop', e => {
    const f = e.dataTransfer.files[0];
    if(f && f.type.startsWith('audio/')) {
      selectedVoiceScenario = null;
      showFileRow(f.name, (f.size/1024/1024).toFixed(2) + ' MB');
    }
  });
}

/* ---------- UTIL ---------- */
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

window.onload = init;

/* ---------- HOME BG: RAIN + WAVES ---------- */
(function() {
  const canvas = document.getElementById('rain-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width  = rect.width  || 412;
    canvas.height = rect.height || 320;
  }
  resizeCanvas();

  const W = () => canvas.width;
  const H = () => canvas.height;

  const COLS = 28;
  const streaks = [];
  for (let i = 0; i < COLS; i++) {
    streaks.push({
      x: (i / COLS) * 412 + Math.random() * (412 / COLS),
      y: Math.random() * -400,
      speed: 0.6 + Math.random() * 1.4,
      len: 30 + Math.random() * 80,
      opacity: 0.08 + Math.random() * 0.22,
      width: 0.5 + Math.random() * 1.0,
      color: Math.random() > 0.25 ? '#00e87a' : (Math.random() > 0.5 ? '#4a9eff' : '#a855f7'),
      delay: Math.random() * 200
    });
  }

  let wt = 0;

  function drawRain() {
    const w = W(), h = H();
    ctx.clearRect(0, 0, w, h);

    streaks.forEach(s => {
      if (s.delay > 0) { s.delay -= 1; return; }

      const grad = ctx.createLinearGradient(s.x, s.y - s.len, s.x, s.y);
      grad.addColorStop(0, s.color + '00');
      grad.addColorStop(0.4, s.color + Math.floor(s.opacity * 255).toString(16).padStart(2,'0'));
      grad.addColorStop(1, s.color + '00');

      ctx.beginPath();
      ctx.moveTo(s.x, s.y - s.len);
      ctx.lineTo(s.x, s.y);
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.width;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.width + 0.5, 0, Math.PI * 2);
      ctx.fillStyle = s.color + 'cc';
      ctx.fill();

      s.y += s.speed;
      if (s.y - s.len > h) {
        s.y = -s.len - Math.random() * 100;
        s.x = Math.random() * w;
        s.speed = 0.6 + Math.random() * 1.4;
        s.opacity = 0.08 + Math.random() * 0.22;
      }
    });
  }

  function updateWaves() {
    wt += 0.012;
    const wc = document.getElementById('wave-canvas');
    if (!wc) return;
    const wctx = wc.getContext('2d');
    const rect = wc.parentElement.getBoundingClientRect();
    const W = rect.width || 412;
    const H = 160;
    if (wc.width !== Math.round(W) || wc.height !== H) {
      wc.width = Math.round(W); wc.height = H;
    }
    wctx.clearRect(0, 0, W, H);

    function waveY(x, amp, freq, phase, amp2, freq2, phase2) {
      return amp  * Math.sin((x / W) * Math.PI * 2 * freq  + phase)
           + amp2 * Math.sin((x / W) * Math.PI * 2 * freq2 + phase2);
    }

    function drawGlowWave(baseY, amp, freq, phase, amp2, freq2, phase2, color, glowColor, lineW, glowBlur, fillAlpha) {
      const pts = [];
      for (let x = 0; x <= W; x += 2) {
        pts.push({ x, y: baseY + waveY(x, amp, freq, phase, amp2, freq2, phase2) });
      }

      if (fillAlpha > 0) {
        const grad = wctx.createLinearGradient(0, baseY - amp, 0, H);
        grad.addColorStop(0, color.replace(')', `,${fillAlpha})`).replace('rgb','rgba'));
        grad.addColorStop(1, color.replace(')', ',0)').replace('rgb','rgba'));
        wctx.beginPath();
        wctx.moveTo(pts[0].x, pts[0].y);
        pts.forEach(p => wctx.lineTo(p.x, p.y));
        wctx.lineTo(W, H); wctx.lineTo(0, H); wctx.closePath();
        wctx.fillStyle = grad;
        wctx.fill();
      }

      wctx.save();
      wctx.shadowColor = glowColor;
      wctx.shadowBlur  = glowBlur * 2.5;
      wctx.beginPath();
      wctx.moveTo(pts[0].x, pts[0].y);
      pts.forEach(p => wctx.lineTo(p.x, p.y));
      wctx.strokeStyle = glowColor;
      wctx.lineWidth   = lineW * 3;
      wctx.globalAlpha = 0.18;
      wctx.stroke();
      wctx.restore();

      wctx.save();
      wctx.shadowColor = glowColor;
      wctx.shadowBlur  = glowBlur;
      wctx.beginPath();
      wctx.moveTo(pts[0].x, pts[0].y);
      pts.forEach(p => wctx.lineTo(p.x, p.y));
      wctx.strokeStyle = color;
      wctx.lineWidth   = lineW + 1.5;
      wctx.globalAlpha = 0.45;
      wctx.stroke();
      wctx.restore();

      wctx.save();
      wctx.shadowColor = '#ffffff';
      wctx.shadowBlur  = 6;
      wctx.beginPath();
      wctx.moveTo(pts[0].x, pts[0].y);
      pts.forEach(p => wctx.lineTo(p.x, p.y));
      wctx.strokeStyle = '#ffffff';
      wctx.lineWidth   = lineW * 0.4;
      wctx.globalAlpha = 0.7;
      wctx.stroke();
      wctx.restore();

      wctx.save();
      wctx.shadowColor = glowColor;
      wctx.shadowBlur  = glowBlur * 0.6;
      wctx.beginPath();
      wctx.moveTo(pts[0].x, pts[0].y);
      pts.forEach(p => wctx.lineTo(p.x, p.y));
      wctx.strokeStyle = color;
      wctx.lineWidth   = lineW;
      wctx.globalAlpha = 1;
      wctx.stroke();
      wctx.restore();

      wctx.save();
      for (let i = 0; i < pts.length; i += Math.floor(W / 6)) {
        const p = pts[i];
        const r = lineW + 1.8;
        wctx.shadowColor = '#ffffff';
        wctx.shadowBlur  = 14;
        wctx.beginPath();
        wctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        wctx.fillStyle = '#ffffff';
        wctx.globalAlpha = 0.85;
        wctx.fill();
        wctx.shadowColor = glowColor;
        wctx.shadowBlur  = 20;
        wctx.beginPath();
        wctx.arc(p.x, p.y, r + 1, 0, Math.PI * 2);
        wctx.fillStyle = color;
        wctx.globalAlpha = 0.6;
        wctx.fill();
      }
      wctx.restore();
    }

    drawGlowWave(H * 0.52, 16, 1.3, wt * 0.7 + 2.0,  8, 2.7, wt * 1.1 + 0.5, 'rgb(168,85,247)', '#c084fc', 1.4, 18, 0.12);
    drawGlowWave(H * 0.62, 14, 1.7, wt * 1.3 + 1.2,  6, 3.1, wt * 0.9 + 2.1, 'rgb(74,200,255)',  '#38bdf8', 1.8, 22, 0.14);
    drawGlowWave(H * 0.72, 18, 2.0, wt * 1.0,        9, 1.5, wt * 1.6 + 1.0, 'rgb(0,232,122)',   '#00e87a', 2.2, 28, 0.18);
  }

  function loop() {
    drawRain();
    updateWaves();
    requestAnimationFrame(loop);
  }

  const observer = new MutationObserver(() => {
    const homeScreen = document.getElementById('screen-home');
    const bg = document.getElementById('home-bg');
    if (homeScreen && bg) {
      bg.style.display = homeScreen.style.display === 'none' ? 'none' : 'block';
    }
  });
  const homeScreen = document.getElementById('screen-home');
  if (homeScreen) observer.observe(homeScreen, { attributes: true, attributeFilter: ['style'] });

  loop();
})();

