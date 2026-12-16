# 我们家的年 · 家庭时光相册

扈小波、谢四燕、扈愈一家的照片档案。基于 GitHub Pages，纯静态、免服务器。

**网址**：https://huxiaobo165366686.github.io/family-photos/

## 页面内容

- 明亮的时间轴设计：实时时钟、年份刻度、这些年攒下的照片数量
- 一家人：出生日期 + 按当天精确计算的年龄（小波 1984-09-03、四燕 1986-06-21、愈 2009-06-06）
- 时间轴：按时间倒序，包含**年度合影**和**特别日子**两类，可用上方按钮筛选
- 每张照片下有「这张照片说明」输入框，每一年下有「这一年的备注」多行框，**输入后自动保存**（无需点按钮），没写的留空
- 每个节点显示精确到秒的时间、地点，以及"那年"三个人各自的年龄

## 上传照片

1. 打开网站 → 右上角「上传照片」（或访问 `upload.html`）
2. 选类型：**年度合影**（过年全家福）或 **特别日子**（生日、出游、纪念日…）
3. 填写年份、拍摄时间（精确到秒）、标签、标题、地点、一句话
4. 选择照片（可多选，不限张数）
5. 点「发布到时间轴」→ 稍等 → 回首页刷新

特别日子会以独立节点插入时间轴，并标上你填的标签（如"生日""出游"）。

## 上传密钥

写说明和上传照片都需要一个 GitHub 令牌，只存在你自己的浏览器。

**生成**（一次即可）：
1. <https://github.com/settings/personal-access-tokens/new>
2. Token name 随意（如"家庭相册"），Expiration 建议 1 年
3. Repository access → Only select repositories → 勾选本仓库
4. Permissions → **Contents: Read and write**
5. Generate token，复制令牌（常见以 `github_pat_`、`ghp_`、`gho_` 等开头，都可用）

**在网站上填**：首页右上角「密钥」按钮，或上传页的令牌框。填过一次就记住了。

## 目录结构

```
family-photos/
├── index.html          相册主页
├── upload.html         上传页
├── css/style.css
├── js/
│   ├── config.js       GitHub 用户名 / 仓库 / 分支
│   ├── app.js          渲染、时钟、筛选、写说明
│   └── upload.js       上传逻辑
├── data/
│   ├── albums.json     照片清单（members / type / tag / captions / datetime）
│   └── inline/*.js     以 data URI 内联的老照片
└── README.md
```

## 常见问题

- **写说明报 401/403**：令牌过期或权限不足，重新生成并确认 Contents 读写。
- **保存后首页没变**：GitHub Pages 有缓存，等 1 分钟或强制刷新（Cmd/Ctrl+Shift+R）。
- **改家人出生年份**：编辑 `data/albums.json` 的 `members`，所有年龄自动重算。
- **想删某张照片**：在仓库里删掉对应文件和 `albums.json` 里的条目即可。
