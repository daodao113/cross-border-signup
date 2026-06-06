/**
 * 跨境电商报名系统 v2 — 后端服务
 * Express + sql.js + Nodemailer + Multer + CMS
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
const multer = require('multer');
const { initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ======== 配置（部署前修改） ========
const ADMIN_EMAIL = '2671270602@qq.com';
const ADMIN_PASSWORD = 'admin123';
const SMTP = {
  host: 'smtp.qq.com', port: 465, secure: true,
  auth: { user: '2671270602@qq.com', pass: 'beqgmpcsqrgzeaei' }
};

// ======== 中间件 ========
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, 'public', 'uploads'),
    filename: (_, f, cb) => cb(null, Date.now() + '-' + f.originalname)
  }),
  fileFilter: (_, f, cb) => cb(null, f.mimetype === 'image/png'),
  limits: { fileSize: 5 * 1024 * 1024 }
});

// ======== 工具函数 ========
const deepMerge = (a, b) => {
  const out = { ...a };
  for (const k of Object.keys(b)) {
    out[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object')
      ? deepMerge(a[k], b[k]) : b[k];
  }
  return out;
};

const toList = v => Array.isArray(v) ? v.join('、') : (v || '');

const emailHTML = d => `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,sans-serif">
<div style="max-width:640px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">
<div style="background:linear-gradient(135deg,#1E3A8A,#3B82F6);padding:32px 24px;text-align:center">
<h1 style="color:#fff;margin:0;font-size:22px">📋 新的报名提交</h1>
<p style="color:rgba(255,255,255,.8);margin:8px 0 0;font-size:14px">${d.name} — ${d.company}</p></div>
<div style="padding:24px"><table style="width:100%;border-collapse:collapse;font-size:14px">
<tr><td colspan="2" style="padding:12px;font-size:16px;font-weight:700;color:#1E3A8A">👤 基础信息</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:600;width:140px">姓名</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.name}</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">电话</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.phone}</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">邮箱</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.email}</td></tr>
<tr><td colspan="2" style="padding:12px;font-size:16px;font-weight:700;color:#1E3A8A">🏢 企业信息</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">公司</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.company}</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">地区</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.country||''}</td></tr>
<tr><td colspan="2" style="padding:12px;font-size:16px;font-weight:700;color:#1E3A8A">📦 业务信息</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">类目</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.categories||'—'}</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">市场</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.target_markets||'—'}</td></tr>
<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">GMV</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.monthly_gmv||'—'}</td></tr>
${d.message ? `<tr><td style="padding:8px 12px;border:1px solid #E2E8F0;background:#F8FAFC">留言</td><td style="padding:8px 12px;border:1px solid #E2E8F0">${d.message}</td></tr>` : ''}
</table></div><div style="background:#F8FAFC;padding:16px 24px;text-align:center;font-size:12px;color:#94A3B8">
自动发送 · ${new Date().toLocaleString('zh-CN')}</div></div></body></html>`;

let tokens = new Set();

// ======== 公开 API ========

app.get('/api/site-config', (_, res) => {
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'site-config.json'), 'utf-8'));
  res.json({ success: true, config: cfg });
});

app.post('/api/signup', async (req, res) => {
  try {
    const b = req.body;
    const errs = [];
    if (!b.name?.trim()) errs.push('姓名不能为空');
    if (!/^1[3-9]\d{9}$/.test(b.phone||'')) errs.push('手机号格式错误');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email||'')) errs.push('邮箱格式错误');
    if (!b.company?.trim()) errs.push('公司不能为空');
    if (errs.length) return res.status(400).json({ success: false, message: errs.join('；') });

    const r = {
      name: b.name.trim(), phone: b.phone.trim(), email: b.email.trim(),
      company: b.company.trim(), business_license: (b.business_license||'').trim(),
      country: b.country||'中国大陆', address: (b.address||'').trim(),
      categories: toList(b.categories), target_markets: toList(b.target_markets),
      has_experience: b.has_experience||'no', platforms: toList(b.platforms),
      shop_url: (b.shop_url||'').trim(), monthly_gmv: b.monthly_gmv||'',
      entry_time: b.entry_time||'', message: (b.message||'').trim(),
      info_source: b.info_source||''
    };

    const { db, save } = req.app.locals;
    db.prepare(`INSERT INTO signups (name,phone,email,company,business_license,country,address,categories,target_markets,has_experience,platforms,shop_url,monthly_gmv,entry_time,message,info_source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run([r.name,r.phone,r.email,r.company,r.business_license,r.country,r.address,r.categories,r.target_markets,r.has_experience,r.platforms,r.shop_url,r.monthly_gmv,r.entry_time,r.message,r.info_source]);
    save();

    // 异步发邮件
    nodemailer.createTransport(SMTP).sendMail({
      from: `"报名系统" <${SMTP.auth.user}>`, to: ADMIN_EMAIL,
      subject: `【新报名】${r.name} — ${r.company}`, html: emailHTML(r)
    }).then(i => console.log('📧', i.messageId)).catch(e => console.log('📧 失败:', e.message));

    console.log('✅', r.name, r.company);
    res.json({ success: true, message: '报名提交成功！我们会尽快与您联系。' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// ======== 管理员 API ========

app.post('/api/admin/login', (req, res) => {
  if (req.body.password !== ADMIN_PASSWORD) return res.status(401).json({ success: false });
  const t = 'tok_' + Date.now() + '_' + Math.random().toString(36).slice(2);
  tokens.add(t);
  setTimeout(() => tokens.delete(t), 3600000);
  res.json({ success: true, token: t });
});

const auth = (req, res, next) => {
  const t = req.headers.authorization?.replace('Bearer ', '');
  if (!t || !tokens.has(t)) return res.status(401).json({ success: false, message: '未授权' });
  next();
};

app.get('/api/admin/records', auth, (req, res) => {
  const r = req.app.locals.db.exec('SELECT * FROM signups ORDER BY submit_time DESC');
  const cols = r[0]?.columns || [];
  const rows = r[0]?.values || [];
  res.json({ success: true, records: rows.map(row => Object.fromEntries(cols.map((c,i)=>[c,row[i]]))) });
});

app.put('/api/admin/site-config', auth, (req, res) => {
  const p = path.join(__dirname, 'site-config.json');
  const cur = JSON.parse(fs.readFileSync(p, 'utf-8'));
  fs.writeFileSync(p, JSON.stringify(deepMerge(cur, req.body), null, 2));
  console.log('✅ 配置已更新');
  res.json({ success: true, message: '已保存' });
});

app.post('/api/admin/upload-image', auth, (req, res) => {
  upload.single('image')(req, res, err => {
    if (err) return res.status(400).json({ success: false, message: err.code === 'LIMIT_FILE_SIZE' ? '最大5MB' : err.message });
    if (!req.file) return res.status(400).json({ success: false, message: '请选择PNG文件' });
    res.json({ success: true, url: '/uploads/' + req.file.filename });
  });
});

app.get('/admin', (_, res) => res.sendFile(path.join(__dirname, 'views', 'admin.html')));

// ======== 启动 ========
(async () => {
  const { db, save } = await initDb();
  app.locals.db = db;
  app.locals.save = save;
  app.listen(PORT, () => {
    console.log(`\n🚀 http://localhost:${PORT}\n🔐 /admin  密码: ${ADMIN_PASSWORD}\n`);
  });
})();
