# 拾光小站 · Hexo 示例项目

一个可直接运行的 Hexo 个人博客示例：六篇示例文章、独立「关于」页面、自动生成的归档/标签/分类页，以及自绘主题 **Oblique / 斜光**。

Oblique 把首页做成一张会动的海报：中央是两圈顺时针缓慢旋转的文字环，一条向右上倾斜的轴线穿过圆心、把画面分成「光面」与「影面」；两侧的文章卡片沿同一角度排开，用半透明的毛玻璃质感浮在渐变的光影上。

![首页预览](docs/preview.png)

手机上的纵向排布：[查看手机预览](docs/preview-mobile.png)。

## 快速开始

需要 Node.js ≥ 20.19（推荐 Node.js 22 LTS 或更新版本）。

```bash
npm install
npm run server
```

打开 <http://localhost:4000>。

也可以用 pnpm：

```bash
pnpm install
pnpm run server
```

> 本项目附带的 `pnpm-lock.yaml` 由 pnpm 生成；用 npm 时会忽略它，两种包管理器任选其一。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run server` | 启动本地预览，默认端口 4000 |
| `npm run build` | 生成静态网站到 `public/` |
| `npm run clean` | 清理 `public/` 与 `db.json` 缓存 |
| `npm run new -- "文章标题"` | 新建文章 |
| `npm run new:page -- "页面标题"` | 新建独立页面 |
| `npm run new:draft -- "草稿标题"` | 新建草稿 |
| `npm run publish -- "草稿标题"` | 把草稿发布为文章 |
| `npm run deploy` | 按配置发布（需先安装 `hexo-deployer-git`） |

使用 pnpm 时，把 `npm run` 换成 `pnpm run` 即可，例如 `pnpm run server`。本地预览时按 `Ctrl+C` 可停止服务器。

## 项目结构

```text
hexo-example/
├─ _config.yml                  # 站点配置（标题、作者、网址、主题等）
├─ package.json                 # 依赖与 npm 脚本
├─ scaffolds/                   # 新建文章、页面、草稿的模板
├─ source/
│  ├─ _posts/                   # 六篇示例文章（Markdown）
│  └─ about/index.md            # 「关于」页面
├─ themes/
│  ├─ oblique/                  # 当前主题 Oblique（斜光）
│  │  ├─ _config.yml            # 环字重复次数、轨道标题等主题选项
│  │  ├─ layout/                # EJS 模板
│  │  └─ source/                # 样式与脚本
│  └─ aurora/                   # 上一版主题，可切换回来
├─ docs/                        # 首页的桌面与手机预览图
├─ pnpm-lock.yaml               # pnpm 锁文件
├─ pnpm-workspace.yaml          # pnpm 11 构建许可配置
└─ README.md
```

`node_modules/`、`public/`、`db.json` 是安装或生成后出现的目录和缓存，已写入 `.gitignore`。

## 首页是怎么动起来的

- **双层环字**：外层写着站点 `title` 和 `ring_outer_note`，内层写着 `subtitle`，使用 SVG `textPath` 沿圆形排布；外层 58 秒、内层 88 秒顺时针转一圈。
- **斜线**：`--axis-angle: -28deg` 的轴线以页面中心为原点旋转，穿过文字环的圆心；线上有细刻度，两端有小注记。
- **两条滑轨**：`rail--top` 是左上方的「光面」，取最新三篇；`rail--bottom` 是右下方的「影面」，取接下来的三篇。卡片轨道与轴线角度相同，所以移动时看起来是沿斜线滑动。滑轨没有中途的裁切盒子：卡片只会被真正的屏幕边缘挡住，拖动时看起来是从屏幕边缘滑入、滑出。
- **毛玻璃卡片**：半透明背景配合 `backdrop-filter: blur(...)`，让后面的色雾透出来；每张卡片还有一点不同色调。卡片比之前略大，末尾一张会完整停在屏幕内。
- **交互**：可以拖动卡片、用触控板双指横滑或用 `Shift + 滚轮`，也可以点击轨道标题旁的小箭头，或者聚焦卡片区域后按键盘左右方向键；松手后会吸附到最近的卡片位置。每侧三张都能停进主要展示位：上轨继续点「下一批」可看到第三张，下轨点「上一批」可回看第一张。系统开启「减少动态效果」时，环字会停止旋转。

## 修改成你自己的博客

### 1. 站点信息

打开根目录的 `_config.yml`，修改：

```yaml
title: 拾光小站
subtitle: 在代码与文字之间，记录每一次生长。
description: 一个用 Hexo 与 Markdown 搭建的个人博客示例……
author: 示例作者
language: zh-CN
timezone: Asia/Shanghai
url: https://example.com
```

`title` 和 `subtitle` 会自动出现在首页的文字环里；`author` 出现在页脚。首页的其他主题文字（轨道标题、轴注记等）在 `themes/oblique/_config.yml` 里。

### 2. 写文章

```bash
npm run new -- "我的新文章"
```

文章会创建在 `source/_posts/我的新文章.md`。打开它，顶部写元信息，正文用 Markdown：

```markdown
---
title: 我的新文章
date: 2026-12-20 13:00:00
categories:
  - 随笔
tags:
  - 生活
---

这里是正文。
```

在正文中插入 `<!-- more -->`，它之前的内容会成为毛玻璃卡片上的摘要。首页只显示前六篇（上方三篇、下方三篇），其余文章仍可在「归档」中查看；要调整数量，改 `themes/oblique/_config.yml` 里的 `posts_per_rail`。

草稿流程：`npm run new:draft -- "草稿标题"` 新建草稿，`npm run publish -- "草稿标题"` 发布为正式文章。

### 3. 主题与样式

Oblique 是随示例提供的自绘主题，页面本身没有引入外部字体、图片或 CDN：

- 首页环字、轴线、轨道的结构：`themes/oblique/layout/index.ejs`。
- 顶部导航、页眉与页脚：`themes/oblique/layout/layout.ejs`。
- 文章页、页面、归档、标签与分类：同目录下的 `post.ejs`、`page.ejs`、`archive.ejs`、`tag.ejs`、`category.ejs`。
- 配色、字体、环与轨道的尺寸：`themes/oblique/source/css/style.css` 文件顶部的 `:root` 变量，例如 `--accent`、`--axis-angle`、`--orbit-size`、`--rail-width`。
- 环字重复次数、外层英文短句、轨道标题：`themes/oblique/_config.yml`。
- 滑轨的箭头、拖动和键盘控制：`themes/oblique/source/js/main.js`。
- 文章评论：`themes/oblique/layout/post.ejs` 里的 Giscus 配置；外层毛玻璃卡片在 `style.css` 的 `.comments` 段，评论框内部配色与字体在 `themes/oblique/source/css/giscus-oblique.css`。
- 页脚“本站已正常运行”的计时起点：`themes/oblique/_config.yml` 的 `uptime_since`（ISO 8601 时间）。
- 夜间模式：页眉的太阳/月亮按钮切换，选择保存在 `localStorage` 的 `oblique-theme`；首次访问跟随系统 `prefers-color-scheme`。切换时用 View Transitions API 从按钮圆心以圆形扩散，不支持或开启减少动态效果时直接切换。深色配色在 `style.css` 的“夜间模式”段，评论深色主题是 `themes/oblique/source/css/giscus-oblique-dark.css`。
- 文章入口过渡幕布：`themes/oblique/layout/layout.ejs` 的 `.page-veil`、`style.css` 的 `.page-veil` 段，以及 `main.js` 对 `.post-card__link`、`.archive-row`、`.post-row`、`.post-nav__link` 的点击处理；幕布状态通过 `sessionStorage` 带到文章页，中心 `.page-veil__spinner` 会旋转。
- 远山图片页：内容数据在 `source/shutter/index.md` 顶部的 `photos` 列表，布局在 `themes/oblique/layout/shutter.ejs`，样式在 `style.css` 的 `.shutter-*` 段，大图查看逻辑在 `main.js` 的 `shutterViewer` 段。

几个常用的调整入口：

```yaml
# themes/oblique/_config.yml
posts_per_rail: 3
ring_outer_repeat: 2
ring_inner_repeat: 3
ring_outer_note: "A SMALL ATLAS OF WORDS & LIGHT"
```

修改 `subtitle` 后，如果内圈文字有了空隙，可以适当调大 `ring_inner_repeat`；外层环字同理。`source/css/style.css` 顶部还有注释说明主要变量的用途。

### 远山图片页

「远山」页面把 `source/shutter/index.md` 的 `photos` 列表渲染成图片墙，图片文件放在 `source/images/shutter/`。每张照片有 `src`、`title`、`label`、`note`、`alt` 和 `width` / `height`：`title` 是图片标题，`label` 是上方英文小标签，`note` 是下方的一句描述，`alt` 用于无障碍描述；列表顺序决定编号。当前四张照片在桌面端排成两列、手机端排成单列；点击图片可打开大图，支持方向键切换、Esc 关闭。

如果想把配色换成别的气质，可以改 `:root` 里的：

```css
--bg: #ece8dd;       /* 纸张底色 */
--ink: #19251f;      /* 墨色文字 */
--accent: #d15836;   /* 朱橙强调色 */
--accent-deep: #a33e23;
```

`themes/aurora/` 是上一版主题，还保留在项目里。把 `_config.yml` 的 `theme: oblique` 改成 `theme: aurora`，再重新启动预览，就可以切回旧版。

## 发布到 GitHub Pages

项目已经包含 `.github/workflows/pages.yml`：推送到 `main` 分支后，GitHub Actions 会用 pnpm 安装依赖、运行 `pnpm run build`，再把 `public/` 发布到 GitHub Pages。也可以在 Actions 页面里手动点击 **Run workflow**。

1. 在 [_config.yml](_config.yml) 里确认 `url` 是自己 GitHub Pages 的地址：

   ```yaml
   url: https://你的用户名.github.io/
   ```

2. 把项目源码推送到 GitHub 仓库的 `main` 分支。`node_modules/`、`public/` 和 `db.json` 不用提交，`.gitignore` 已经排除它们。
3. 打开仓库的 **Settings → Pages → Build and deployment**，把 **Source** 设为 **GitHub Actions**。
4. 推送一次，或者打开 **Actions → Deploy Hexo site to GitHub Pages → Run workflow**。

如果仓库名不是 `你的用户名.github.io`，还要在 `_config.yml` 里加一行 `root: /仓库名/`，并把 `url` 改成 `https://你的用户名.github.io/仓库名/`。

使用 Actions 时不需要安装 `hexo-deployer-git`，也不需要运行 `npm run deploy`；`_config.yml` 里现有的 `deploy:` 字段可以保留，不影响自动部署。

## 遇到问题

- **`hexo: command not found`**：先在项目目录执行 `npm install`，然后优先使用 `npm run ...` 脚本。如果 `npx hexo ...` 在 Windows 上提示找不到模块，这是当前 npm 对本地命令转义的兼容问题，可以改用 `npm run ...`，或使用 `npx --call "hexo version"` 这种写法。
- **页面没有变化**：运行 `npm run clean` 后重新 `npm run build`；如果是 `hexo server` 预览，重新刷新浏览器。
- **Node 版本报错**：确认 `node -v` 至少是 v20.19.0。
- **部署后样式丢失**：检查 `_config.yml` 里的 `url` 与 `root` 是否和实际访问路径一致。
- **环字重叠或太挤**：改 `subtitle` 之后可以调整 `ring_outer_repeat` / `ring_inner_repeat`，或者直接修改 `themes/oblique/source/css/style.css` 中的 `--orbit-size` 与 `--rail-width`。

更完整的入门说明可查看 [Hexo 官方中文文档](https://hexo.io/zh-cn/docs/)。
