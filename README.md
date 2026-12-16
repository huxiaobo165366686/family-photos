# 我们家的年 · 全家福相册

扈小波 · 谢四燕 · 扈愈一家的年度全家福网站，基于 GitHub Pages，纯静态、免服务器。

## 目录结构

```
family-photos/
├── index.html          相册主页（时间线 + 灯箱）
├── upload.html         上传页（输入「上传密钥」后可新增年份）
├── css/style.css
├── js/
│   ├── config.js       ← 需要填写 GitHub 用户名 / 仓库名
│   ├── app.js          相册渲染
│   └── upload.js       上传逻辑
├── data/albums.json    相册清单（每年一条，上传时自动更新）
├── photos/2011/ …      按年份存放的照片
└── README.md
```

现有照片年份：2011、2013、2018、2019、2020、2021、2022、2023、2024、2025。

## 一、首次上线（3 步）

### 1. 新建仓库
在 GitHub 上新建一个 **Public** 仓库，名字建议 `family-photos`（不要勾选 README / .gitignore，建空仓库即可）。

### 2. 上传本站文件
把本文件夹里的所有文件上传到该仓库的 `main` 分支。

### 3. 开启 GitHub Pages
仓库 → **Settings** → **Pages** → Source 选 **Deploy from a branch** → Branch 选 `main` / `/root` → Save。
稍等 1–2 分钟，访问地址形如：

```
https://<你的用户名>.github.io/family-photos/
```

## 二、配置上传密钥（以后每年上传用）

网站里那个「上传新的一年」按钮，靠一把**上传密钥**（GitHub 的个人访问令牌）工作。它只存在你自己的浏览器，不会上传到任何服务器。

### 生成密钥（只做一次）
1. 打开 <https://github.com/settings/personal-access-tokens/new>
2. **Token name**：随便填，例如 `家庭相册上传`
3. **Expiration**：建议选 1 年或自定义更久
4. **Repository access**：选 **Only select repositories** → 勾选你的相册仓库
5. **Permissions** → **Contents**：选 **Read and write**
6. 点 **Generate token**，复制那串 `github_pat_...` 开头的字符（**只显示一次，务必保存好**）

### 填写仓库信息
编辑 `js/config.js`，把这两行改成你的实际信息：

```js
owner: "你的GitHub用户名",
repo:  "family-photos",
branch: "main"
```

### 以后每年怎么上传
1. 打开网站 → 右上角「上传新的一年」
2. 粘贴密钥（勾选"记住这台设备"以后就不用再贴）
3. 填年份、标题、日期、地点、**备注说明**，选择这一年的合照（可一次选多张，一年不限张数）
4. 点「上传到相册」→ 稍等片刻 → 回首页刷新即可
   - 时间线每年显示一张封面（角标标注共几张），点开照片可左右翻看该年全部照片
   - 备注说明会单独显示成一栏，支持换行，可写这一年的故事或心情

上传页会自动把照片放进 `photos/<年份>/` 并更新 `data/albums.json`，GitHub Pages 通常在几十秒后更新。

## 三、安全说明

- 令牌只对**单个仓库**的 Contents 有读写权限，泄露影响范围很小。
- 令牌存在浏览器 `localStorage`，不会写进仓库、不会出现在网页源码里。
- 家庭照片若不想公开，可把仓库设为 **Private**；但 GitHub Pages 免费版私有仓库需 Pro/Team，或用其他托管方式。

## 四、常见问题

- **上传报 401/403**：令牌过期或权限不足 → 重新生成一个，确认勾选了 Contents: Read and write，且授权了正确的仓库。
- **上传成功但首页没变**：GitHub Pages 有缓存，等 1 分钟或强刷（Cmd/Ctrl + Shift + R）。
- **想改某一年照片**：重新用同一年份上传，新照片会追加到该年；旧照片可在仓库里手动删除。
