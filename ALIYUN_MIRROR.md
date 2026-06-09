# 阿里云国内镜像部署方案

目标：保留 Vercel 海外/备用站，同时在中国内地用阿里云 OSS + CDN 提供稳定访问。

## 前提

1. 注册并登录阿里云账号。
2. 完成实名认证。
3. 购买域名并完成 ICP 备案。
4. 开通 OSS 和 CDN。

在 ICP 备案完成前，可以先创建 OSS Bucket、配置静态网站托管、上传 `dist/`，并使用 OSS 默认静态网站域名做临时预览。不要把未备案自定义域名绑定到中国内地 Bucket 或中国内地 CDN 作为正式访问入口。

## 推荐配置

```text
域名示例：gaokao-pokemon.cn
Bucket 示例：gaokao-pokemon-matcher-cn
地域建议：华东 1（杭州）或华东 2（上海）
Endpoint 示例：oss-cn-hangzhou.aliyuncs.com
```

## OSS 配置

创建 Bucket：

- 存储类型：标准存储
- 地域：中国内地，例如杭州/上海
- 权限：上传完成后按静态网站托管要求调整为公共读
- 版本控制：建议开启，方便误删回滚

静态网站托管：

```text
默认首页：index.html
默认 404 页：index.html
错误文档响应码：200
```

该 Bucket 只放网站静态资源，不放任何敏感文件。

## CDN 配置

添加加速域名：

```text
www.gaokao-pokemon.cn
```

配置建议：

- 业务类型：图片小文件/网页静态资源
- 加速区域：中国内地
- 源站类型：OSS 域名或 OSS 静态网站域名
- HTTPS：申请或配置证书后开启
- 缓存规则：`/assets/*` 缓存 30 天或更长，`/index.html` 缓存 0-10 分钟

DNS：

```text
www  CNAME  阿里云 CDN 分配的 CNAME
```

## 本地上传

先安装并配置 ossutil 2.0：

```powershell
ossutil config
```

建议在阿里云 RAM 中创建最小权限子用户，只授权该 Bucket 的上传和读取权限。

上传：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-aliyun-oss.ps1 -Bucket gaokao-pokemon-matcher-cn -Endpoint oss-cn-hangzhou.aliyuncs.com
```

确认需要删除远端旧文件时再使用：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-aliyun-oss.ps1 -Bucket gaokao-pokemon-matcher-cn -Endpoint oss-cn-hangzhou.aliyuncs.com -DeleteRemote
```

## 上线验证

1. 访问 OSS 静态网站域名，确认首页能打开。
2. 访问 CDN 域名，确认首页能打开。
3. 手机关闭 VPN，使用中国内地网络访问 CDN 域名。
4. 检查匹配按钮、图片、动画、雷达图和统计展示是否正常。
5. 刷新任意路径，确认不会 404。

## 统计接口

OSS/CDN 只托管静态文件。全网统计默认调用 Vercel API；如需国内链路稳定，应把 `api/stats/*` 部署到国内云函数，并在构建时设置：

```text
VITE_STATS_API_BASE=https://your-api-domain.example
VITE_SITE_SOURCE=cn
```

## 官方文档

- OSS 静态网站托管：https://help.aliyun.com/zh/oss/user-guide/hosting-static-websites
- ossutil 2.0：https://help.aliyun.com/zh/oss/command-line-tools-ossutil-quickstart
- OSS sync 上传：https://help.aliyun.com/zh/oss/developer-reference/synchronize-local-files-to-oss
- ICP 备案：https://help.aliyun.com/zh/icp-filing/
