/**
 * 数据库 — sql.js（纯 JS，Node v24 兼容）
 */
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data.db');

async function initDb() {
  const SQL = await initSqlJs();
  const db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();

  db.run(`CREATE TABLE IF NOT EXISTS signups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
    company TEXT NOT NULL, business_license TEXT, country TEXT DEFAULT '中国大陆',
    address TEXT, categories TEXT, target_markets TEXT,
    has_experience TEXT, platforms TEXT, shop_url TEXT,
    monthly_gmv TEXT, entry_time TEXT, message TEXT, info_source TEXT,
    submit_time DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  const save = () => fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
  save();
  console.log('✅ DB 就绪');
  return { db, save };
}

module.exports = { initDb };
