---
title: 把静态博客发布到 GitHub Pages
date: 2026-12-20 23:15:00
categories:
  - 教程
tags:
  - GitHub Pages
  - 部署
description: 从安装部署插件到开启 GitHub Pages，一步步把 public 目录里的静态网页发布上线。
---

GitHub Pages 适合托管纯静态页面，而且对公开仓库免费。

<!-- more -->

## 1. 创建仓库

登录 GitHub，新建一个名为 `你的用户名.github.io` 的公开仓库。例如用户名是 `alice`，仓库名就是 `alice.github.io`。

## 2. 安装部署插件

在项目根目录执行：

```bash
npm install hexo-deployer-git --save
```

## 3. 修改配置

打开根目录的 `_config.yml`，设置网址和部署信息：

```yaml
url: https://你的用户名.github.io/
root: /

deploy:
  type: git
  repo: https://github.com/你的用户名/你的用户名.github.io.git
  branch: main
```

## 4. 生成并发布

```bash
npm run clean
npm run build
npm run deploy
```

## 5. 开启 GitHub Pages

打开仓库的 **Settings → Pages**，把发布来源设置为 `Deploy from a branch`，选择 `main` 分支和 `/(root)` 目录。等待一两分钟，访问：

```text
https://你的用户名.github.io/
```

> 如果使用 HTTPS 推送时提示密码错误，请改用 Personal Access Token，或者配置 SSH Key 并把 `repo` 改为 SSH 地址。

## 自定义域名

在 `source/` 下新建名为 `CNAME` 的文件，写入你的域名，重新生成并部署，然后到域名服务商处添加 DNS 解析即可。

> 更省事的途径：把项目源码推送到 GitHub，然后用 Cloudflare Pages 或 Vercel 导入仓库，构建命令填 `npm run build`，输出目录填 `public`。

