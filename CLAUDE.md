# CLAUDE.md — 跨境电商报名网站 (signup-v2)

## 项目概述
跨境电商一站式出海报名网站，参考 TikTok Shop 入驻页风格，蓝色科技风。
用户填写报名表单 → 存入 SQLite → 邮件通知管理员 → 后台 CMS 管理。

## 访问地址
- 前台: http://localhost:3000
- 后台: http://localhost:3000/admin（密码 admin123）
- Render 部署后: https://cross-border-signup.onrender.com

## 技术栈
- 前端: 纯 HTML/CSS/JS 单文件（public/index.html）
- 后端: Node.js + Express（server.js）
- 数据库: SQLite via sql.js（纯 WASM，无需编译原生模块）
- 邮件: Nodemailer（QQ邮箱 SMTP）
- 文件上传: Multer（仅 PNG，5MB 限制）

## 启动方式
```bash
npm start
```

## 关键配置（server.js）
- SMTP: 2671270602@qq.com（QQ邮箱授权码已配置）
- 管理员邮箱: 2671270602@qq.com
- 管理员密码: admin123
- 端口: process.env.PORT || 3000

## CMS 配置
- site-config.json 存储所有页面文字和颜色
- 后台 /admin 可在线编辑
- 深度合并保存

## GitHub 仓库
- 地址: https://github.com/daodao113/cross-border-signup
- SSH 密钥: ~/.ssh/github_signup
- 推送: git push（SSH 已配置）

## 部署
- 平台: Render.com
- 配置文件: render.yaml
- 自动部署: GitHub push → Render 自动重部署

## 语言规则
- 始终使用简体中文回复
- 代码注释使用中文
- 变量和函数名保留英文

## 行为准则
- 先思考再编码，不隐藏困惑
- 简单优先，最少代码解决问题
- 精准修改，只动必须动的
- 目标驱动执行，定义成功标准
