# 公网统计部署说明

## 架构

全网统计链路：

```text
React 前端 -> Vercel Serverless API -> Upstash Redis REST
```

统计接口或 Redis 未配置时，页面显示统计服务未连接，不会用单个浏览器的本地次数冒充全网数据。

## API

提交匹配结果：

```http
POST /api/stats/match
```

请求体：

```json
{
  "sessionId": "string",
  "pokemonId": 6,
  "pokemonName": "喷火龙",
  "site": "cn"
}
```

获取全网汇总：

```http
GET /api/stats/summary
```

核心返回字段：

```json
{
  "success": true,
  "source": "remote",
  "totalTests": 1,
  "topPokemon": [],
  "pokemonStats": {}
}
```

## 避免重复计数

- 前端每次提交有效成绩时生成 `resultSessionId`。
- 结果页首次拿到最终宝可梦时提交统计。
- 前端用 `sessionStorage` 标记同一个 `sessionId` 已提交，防止当前页面重复请求。
- 后端用 Redis `SET sessionId NX EX` 做幂等，重复提交不会重复计数。

## 环境变量

在 Vercel 项目 Settings -> Environment Variables 中添加：

```text
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
```

可选前端构建变量：

```text
VITE_STATS_API_BASE=https://your-api-domain.example
VITE_SITE_SOURCE=cn
```

变量只配置在对应部署环境中，不要把 Redis token 写入前端代码。

## 国内镜像

阿里云 OSS/CDN 只托管静态文件，没有 serverless API。国内镜像默认调用 Vercel API：

```text
https://gaokao-pokemon-matcher.vercel.app/api/stats
```

如果国内网络无法访问 Vercel API，应把同一套统计 API 部署到国内云函数，并让两个站点指向同一个数据库。
