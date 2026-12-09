# The Bootleg Meme Transmission Guide

一个协作式 meme  Remix 网页：用户在 Studio 里拖拽贴纸、打字、涂鸦、上传图片，作品提交后进入 Gallery 展示给其他人。

## 技术栈

- **后端**：Node.js + Express + lowdb（JSON 文件存储）
- **前端**：原生 HTML / CSS / JavaScript，无框架
- 作品图以 base64 PNG 存入 `data/db.json`

## 本地运行

```bash
npm install
npm start
```

打开 <http://localhost:3000>

> 本机 3000 端口被别的程序占用时，换个端口启动：
> PowerShell 里 `$env:PORT='3100'; npm start`，然后打开 <http://localhost:3100>。
> 云端平台会自动注入 `PORT`，server.js 已经处理，不用改代码。

## 目录结构

```
meme-zine/
├── server.js          # Express 服务 + API
├── data/db.json      # lowdb 数据（运行后生成，已 gitignore）
├── public/
│   ├── index.html     # Home（含 4 段叙事 band）
│   ├── guide.html     # The Manual：zine 内页组成的叙事长页
│   ├── studio.html    # 编辑器 + Cutout Studio
│   ├── gallery.html   # 作品墙
│   ├── css/style.css
│   ├── js/editor.js
│   ├── js/gallery.js
│   └── assets/        # 抠好的猫、场景贴纸、棋盘格背景、zine 内页图
├── tools/             # 素材离线预处理脚本（Python + Pillow）
└── package.json
```

## 两个特色功能

**1. The Manual（`/guide.html`）** —— 纯静态叙事页，把 zine 的 10 个内页章节原样搬到网页上，
左右交替排版。首页也插入了 4 段 band（Disclaimer / 四步操作 / 九只猫 / 价值流），
让"作者不可判定"的概念在进入编辑器之前先被讲清楚。叙事部分不经过后端。

**2. Cutout Studio（Studio 页 Tools 栏）** —— 不需要任何 ML 模型或第三方 API，
纯 Canvas 像素级处理：

- *Remove background*：从图片四条边框取种子色，用 flood fill 把连通的背景像素刷成透明
- *Erase mode*：从点击位置取色再 flood fill，适合局部补刀
- *Tolerance*：颜色容差，贴纸白底用 30–40，照片背景需要调高
- *Restore original*：随时还原
- *Slice sheet 3 × 3*：把九宫格贴纸一键切成 9 张独立透明贴纸，并按 3×3 网格排在画布上
- *Add to board*：把当前抠好的图作为一个贴纸加到画布

素材预处理脚本在 `tools/`：`prepare_assets.py` 把九宫格切片、去白底、裁到内容外框，
`fix_banana.py` 单独修香蕉猫的裁切。运行时不需要重跑。

## API

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/memes` | 获取全部作品（最新在前） |
| POST | `/api/memes` | 提交作品 `{ title, author, note, image }` |
| DELETE | `/api/memes/:id` | 删除作品 |

## 部署到公开链接

这个站有 Node 后端（Express + lowdb 要读写文件），所以 **GitHub Pages / Netlify 这种纯静态托管跑不起来**，
必须放在能跑 Node 进程的平台。两条路，按需要选：

### A. 永久链接（交作业用）：GitHub + Render

1. **代码进 GitHub**：装 Git for Windows 后用命令推；不想装也可以在 GitHub 网页版 `Add file → Upload files`，
   把项目文件夹拖进去（`node_modules`、`data` 不要传）。
2. **Render 建服务**：<https://render.com> 用 GitHub 账号登录 → `New +` → `Web Service` → 选这个仓库。
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: `Free`
3. 等 1–3 分钟构建完，顶部会给你一个 `https://xxxx.onrender.com` 的地址，这个就是可以发给别人的链接。
   仓库里已带 `render.yaml`，也可以直接走 `New +` → `Blueprint` 一键读配置。

> 免费层的两个已知限制：① 15 分钟没人访问会休眠，第一次打开要等 30–60 秒（演示前先自己点开预热）；
> ② 文件系统重启就重置，`db.json` 里的投稿会丢。要长期留存就加 Persistent Disk（付费），
> 并把环境变量 `DB_FILE` 指到挂载目录，server.js 已支持。

### B. 临时链接（今天就想发给同学看）：Cloudflare 隧道

不用注册、不用部署，电脑开着、`npm start` 跑着就行：

```bash
# 只下一次，放在项目里
curl -L -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe

# 每次要分享时执行（端口按你实际启动的来）
.\cloudflared.exe tunnel --url http://localhost:3100
```

终端会打印一个 `https://xxxx-xxxx.trycloudflare.com` 的地址，别人直接打开就能用。
关掉终端或电脑睡眠，链接立刻失效；下次启动地址会变。

> 注意：GitHub Pages 只能托管静态页面，无法运行 Express / lowdb；后端必须部署到上面这类 Node 托管平台。
> 免费托管的临时文件系统在重新部署后可能清空 `db.json`；需要长期保留数据时再换持久化数据库。
