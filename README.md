# 我们家的年 · 家庭相册

扈小波、谢四燕、扈愈一家的年度全家福网站。基于 GitHub Pages，纯静态、免服务器。

**网址**：https://huxiaobo165366686.github.io/family-photos/

## 呈现内容

- 封面 + 家庭成员卡（姓名、出生年份、今年年龄：扈小波 1984、谢四燕 1986、扈愈 2009）
- 时光轴：每年一张封面，点开可左右翻看该年全部照片
- 每年显示：精确到秒的拍摄时间、地点、**一家人那一年各自的年龄**、想说的话
- 现有年份：2011、2013、2018–2025

## 目录结构

```
family-photos/
├── index.html          相册主页
├── upload.html         上传页（输入密钥后新增年份）
├── css/style.css
├── js/
│   ├── config.js       GitHub 用户名 / 仓库名 / 分支
│   ├── app.js          渲染、年龄计算、灯箱
│   └── upload.js       上传逻辑
├── data/
│   ├── albums.json     相册清单（含 members 出生年份、datetime 秒级时间）
│   └── inline/*.js     以 data URI 内联的照片（兼容 GitHub 文件 API）
└── README.md
```

## 以后每年怎么上传

1. 打开网站 → 右上角「添一年」（或访问 `upload.html`）
2. 粘贴**上传密钥**（GitHub 个人访问令牌，只存在本机浏览器）
3. 填年份、**拍摄时间（精确到秒）**、标题、地点、想说的话
4. 选择这一年的照片（可一次选多张，**一年不限张数**）
5. 点「上传到相册」→ 稍等 → 回首页刷新

上传页会自动把照片写入 `photos/<年份>/`，并更新 `data/albums.json`。
年龄由 `members` 里的出生年份自动推算，无需手填。

## 生成上传密钥（只做一次）

1. <https://github.com/settings/personal-access-tokens/new>
2. Token name 随便填（如"家庭相册上传"），Expiration 建议 1 年
3. Repository access → Only select repositories → 勾选本仓库
4. Permissions → **Contents: Read and write**
5. Generate token，复制 `github_pat_...`（只显示一次）

令牌仅存浏览器 localStorage，不会写进仓库。

## 常见问题

- **上传报 401/403**：令牌过期或权限不足，重新生成并确认 Contents 读写权限。
- **上传成功但首页没变**：GitHub Pages 有缓存，等 1 分钟或强制刷新（Cmd/Ctrl+Shift+R）。
- **想改某一年**：用同一年份再次上传，新照片会追加到该年；旧照片可在仓库里手动删除。
- **修改家人出生年份**：编辑 `data/albums.json` 的 `members`，年龄会自动重算。
