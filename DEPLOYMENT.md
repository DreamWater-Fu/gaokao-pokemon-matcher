# 部署说明

## 项目类型

这是一个 Vite + React 应用。网页主体是静态前端，宝可梦数据随前端构建产物发布；全网统计使用 Vercel Serverless API 和 Upstash Redis REST。

## 本地验证

```bash
npm install
npm run build
npm run preview
```

构建产物生成到 `dist/`。本地生产预览默认地址：

```text
http://localhost:4173/
```

如需同一 Wi-Fi 下的手机访问：

```bash
npm run preview:host
```

然后在电脑上查看局域网 IPv4 地址，并用手机访问：

```text
http://电脑IPv4地址:4173/
```

手机和电脑需要连接同一个 Wi-Fi。如果打不开，检查 Windows 防火墙是否允许 Node.js/Vite 的局域网访问。

## 线上部署

推荐使用 Vercel 部署完整功能，因为项目包含 `api/stats/*` Serverless API。

Vercel 配置：

```text
Build command: npm run build
Output directory: dist
Install command: npm install
```

项目已包含 `vercel.json`，其中配置了静态资源回退和 API 路由。

## 统计环境变量

如需启用全网统计，在 Vercel 项目 Settings -> Environment Variables 中配置：

```text
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
```

可选配置：

```text
VITE_STATS_API_BASE=https://your-api-domain.example
VITE_SITE_SOURCE=global
```

未配置 Upstash 时，页面会显示统计服务未连接，不影响匹配主流程。

## 静态平台

Cloudflare Pages、Netlify、GitHub Pages 或阿里云 OSS/CDN 可以托管前端静态产物，但这些平台默认不运行本仓库的 Vercel Serverless API。

静态平台部署时有两种选择：

- 继续让前端调用已部署的 Vercel 统计 API。
- 将同一套统计 API 部署到其他云函数平台，并通过 `VITE_STATS_API_BASE` 指向新接口。

## 注意事项

- 不要直接上传源码目录作为静态网站入口，应发布 `dist/`。
- 若使用自定义域名，在部署平台中绑定域名并按平台提示配置 DNS。
- 前端不会暴露 Upstash Redis token，Redis 环境变量只配置在服务端环境。
