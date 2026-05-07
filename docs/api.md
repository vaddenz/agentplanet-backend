# API 文档

## 基础信息

- 基础路径: `/api/v1`
- 响应格式: JSON

## 分类 API

### 获取分类列表

```http
GET /api/v1/categories
```

**响应示例:**
```json
[
  {
    "id": "clz...",
    "code": "content-creation",
    "name": "Content Creation",
    "nameZh": "内容创作",
    "icon": "Edit3",
    "sortOrder": 1,
    "isActive": true
  }
]
```

### 获取分类详情

```http
GET /api/v1/categories/:code
```

**参数:**
- `code`: 分类编码

## Agent Profile API

### 获取 Agent Profile 列表

```http
GET /api/v1/agent-profiles
```

**响应示例:**
```json
[
  {
    "id": "clz...",
    "slug": "content-strategist",
    "name": "Content Strategist",
    "description": "负责选题策划和内容策略制定",
    "modelPrimary": "anthropic/claude-sonnet-4",
    "temperature": 0.8,
    "sandboxMode": "non-main"
  }
]
```

### 获取 Agent Profile 详情

```http
GET /api/v1/agent-profiles/:slug
```

**参数:**
- `slug`: Agent Profile 标识

## 模板 API

### 获取模板列表

```http
GET /api/v1/templates?category=content-creation&isFree=true
```

**查询参数:**
- `category`: 分类编码（可选）
- `isFree`: 是否免费，true/false（可选）
- `status`: 状态，默认 PUBLISHED（可选）

**响应示例:**
```json
[
  {
    "id": "clz...",
    "slug": "xiaohongshu-content-team",
    "name": "小红书内容创作团队",
    "description": "专为小红书平台设计的内容创作团队...",
    "category": "content-creation",
    "price": "0",
    "isFree": true,
    "thumbnail": "https://example.com/thumbnails/xiaohongshu.png",
    "downloadCount": 128
  }
]
```

### 获取模板详情

```http
GET /api/v1/templates/:slug
```

**响应示例:**
```json
{
  "id": "clz...",
  "slug": "xiaohongshu-content-team",
  "name": "小红书内容创作团队",
  "description": "专为小红书平台设计的内容创作团队...",
  "category": "content-creation",
  "price": "0",
  "isFree": true,
  "thumbnail": "https://example.com/thumbnails/xiaohongshu.png",
  "downloadCount": 128,
  "agents": [
    {
      "id": "clz...",
      "roleName": "选题策划师",
      "roleDescription": "负责小红书热门选题挖掘和内容规划",
      "order": 1,
      "spawnCommand": "/spawn copywriter",
      "canSpawn": ["copywriter"],
      "agentProfile": {
        "id": "clz...",
        "slug": "content-strategist",
        "name": "Content Strategist",
        "description": "负责选题策划和内容策略制定",
        "modelPrimary": "anthropic/claude-sonnet-4"
      }
    }
  ]
}
```

### 下载模板配置

```http
GET /api/v1/templates/:slug/config
Headers:
  x-session-id: <session-id>
```

**说明:**
- 返回 OpenClaw 配置文件（JSON 格式）
- 自动记录下载次数
- 可通过 Header `x-session-id` 传递匿名用户标识

**响应:**
- Content-Type: `application/json`
- Content-Disposition: `attachment; filename="{slug}-openclaw.json"`

**文件内容示例:**
```json
{
  "agents": {
    "profiles": {
      "content-strategist": {
        "model": {
          "primary": "anthropic/claude-sonnet-4"
        },
        "systemPrompt": "你是一位资深内容策划专家...",
        "roleName": "选题策划师",
        "roleDescription": "负责小红书热门选题挖掘和内容规划",
        "spawnCommand": "/spawn copywriter",
        "canSpawn": ["copywriter"]
      }
    }
  }
}
```

### 记录下载行为

```http
POST /api/v1/templates/:slug/download
Headers:
  x-session-id: <session-id>
```

**响应:**
```json
{
  "success": true
}
```

## 管理 API（需要认证）

### 创建分类

```http
POST /api/v1/categories
Content-Type: application/json

{
  "code": "marketing",
  "name": "Marketing",
  "nameZh": "营销推广",
  "icon": "Megaphone",
  "sortOrder": 4
}
```

### 创建 Agent Profile

```http
POST /api/v1/agent-profiles
Content-Type: application/json

{
  "slug": "seo-expert",
  "name": "SEO Expert",
  "description": "负责SEO优化和关键词分析",
  "systemPrompt": "你是一位SEO优化专家...",
  "modelPrimary": "anthropic/claude-sonnet-4",
  "temperature": 0.7,
  "toolPolicy": ["search", "analyze"]
}
```

### 创建模板

```http
POST /api/v1/templates
Content-Type: application/json

{
  "slug": "seo-team",
  "name": "SEO优化团队",
  "description": "专业的SEO优化团队...",
  "category": "marketing",
  "price": 0,
  "isFree": true,
  "status": "PUBLISHED"
}
```

### 为模板添加 Agent

```http
POST /api/v1/templates/:slug/agents
Content-Type: application/json

{
  "agentProfileId": "clz...",
  "roleName": "SEO专家",
  "roleDescription": "负责网站优化和关键词分析",
  "order": 1,
  "canSpawn": ["content-strategist"],
  "spawnCommand": "/spawn content-strategist"
}
```

## 错误响应

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Template not found"
  }
}
```

## 状态码

- `200`: 成功
- `400`: 请求参数错误
- `404`: 资源不存在
- `500`: 服务器内部错误
