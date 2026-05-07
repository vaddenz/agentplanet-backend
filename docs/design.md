# 数据库设计文档

## 1. 设计约束

- **OpenClaw完全自托管**：运行在用户本地，我们无法访问其API或任何信息
- **无法确认安装**：仅能记录下载行为，无法验证用户是否实际使用
- **完全匿名**：MVP阶段不强制登录，仅用sessionId标识用户

## 2. 数据模型

### 2.1 AgentProfile（Agent配置模板）

可复用的Agent基础配置，被多个Template引用。

| 字段 | 类型 | 说明 |
|-----|------|------|
| id | String | 主键，cuid(2) |
| slug | String | 唯一标识，如"content-writer" |
| name | String | 显示名称 |
| description | String | 一句话功能说明 |
| systemPrompt | String | 系统提示词 |
| modelPrimary | String | 主模型，如"anthropic/claude-sonnet-4" |
| modelFallback | String? | 备用模型 |
| temperature | Float | 默认0.7 |
| maxTokens | Int? | 最大token数 |
| toolPolicy | Json? | 工具权限策略 |
| sandboxMode | String | 沙盒模式：off/non-main/all |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

### 2.2 Template（团队模板）

业务场景化的Agent团队模板。

| 字段 | 类型 | 说明 |
|-----|------|------|
| id | String | 主键，cuid(2) |
| slug | String | 唯一标识，URL友好 |
| name | String | 模板名称 |
| description | String | 适用场景描述 |
| category | String | 分类编码 |
| price | Decimal | 价格，0表示免费 |
| isFree | Boolean | 是否免费 |
| thumbnail | String? | 封面图URL |
| downloadCount | Int | 下载次数统计 |
| teamConfig | Json? | 团队级配置（共享内存、路由规则） |
| status | TemplateStatus | DRAFT/PUBLISHED/ARCHIVED |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

### 2.3 TemplateAgent（模板中的Agent角色）

定义Template中Agent的角色关系，支持层级结构。

| 字段 | 类型 | 说明 |
|-----|------|------|
| id | String | 主键，cuid(2) |
| templateId | String | 外键关联Template |
| agentProfileId | String | 外键关联AgentProfile |
| roleName | String | 在此模板中的角色名，如"选题策划师" |
| roleDescription | String? | 覆盖默认描述 |
| order | Int | 排序，默认0 |
| parentId | String? | 上级agentId，支持层级 |
| canSpawn | String[] | 可创建的子agent slug列表 |
| spawnCommand | String? | 触发命令，如"/spawn researcher" |

**关系**：
- template → Template
- agentProfile → AgentProfile
- parent/children → 自关联层级结构

### 2.4 TemplateDownload（下载记录）

匿名记录模板下载行为，用于统计。

| 字段 | 类型 | 说明 |
|-----|------|------|
| id | String | 主键，cuid(2) |
| templateId | String | 外键关联Template |
| sessionId | String | 匿名用户标识（IP+UA hash） |
| downloadedAt | DateTime | 下载时间 |

### 2.5 Category（分类）

模板分类，支持中英文。

| 字段 | 类型 | 说明 |
|-----|------|------|
| id | String | 主键，cuid(2) |
| code | String | 唯一编码，如"content-creation" |
| name | String | 英文名 |
| nameZh | String | 中文名 |
| icon | String? | 图标 |
| sortOrder | Int | 排序，默认0 |
| isActive | Boolean | 是否启用 |

## 3. 枚举定义

```prisma
enum TemplateStatus {
  DRAFT       // 草稿
  PUBLISHED   // 已发布
  ARCHIVED    // 已归档
}
```

## 4. 索引设计

| 表 | 索引字段 | 用途 |
|---|---------|------|
| AgentProfile | slug | 唯一查询 |
| Template | slug | 唯一查询 |
| Template | category, status, isFree | 列表筛选 |
| TemplateAgent | templateId, agentProfileId | 唯一约束 |
| TemplateDownload | templateId, downloadedAt | 统计查询 |
| Category | code | 唯一查询 |

## 5. 生成的OpenClaw配置

用户下载的JSON格式：

```json
{
  "agents": {
    "profiles": {
      "content-strategist": {
        "model": { "primary": "anthropic/claude-sonnet-4" },
        "systemPrompt": "你是内容策划专家...",
        "tools": ["search", "analyze"],
        "sandbox": "non-main"
      },
      "copywriter": {
        "model": { "primary": "anthropic/claude-sonnet-4" },
        "systemPrompt": "你是文案撰写专家...",
        "tools": ["write", "edit"]
      }
    }
  }
}
```

层级关系通过`parentId`和`canSpawn`字段表达，用户根据`spawnCommand`在OpenClaw中手动触发。

## 6. 用户流程

1. 浏览模板列表 → 查看详情（角色列表、配置预览）
2. 点击"下载配置" → 下载JSON文件或复制配置内容
3. 用户手动将配置导入本地OpenClaw的`~/.openclaw/openclaw.json`
4. 重启OpenClaw Gateway完成配置

## 7. 北极星指标

| 指标 | 说明 |
|-----|------|
| 模板下载转化率 | 浏览 → 下载的比例 |
| 付费转化率 | 浏览付费模板 → 支付的比例 |
| 平均下载数 | 每用户平均下载模板数量 |

## 8. Prisma Schema

```prisma
model AgentProfile {
  id            String   @id @default(cuid(2))
  slug          String   @unique
  name          String
  description   String
  systemPrompt  String
  modelPrimary  String
  modelFallback String?
  temperature   Float    @default(0.7)
  maxTokens     Int?
  toolPolicy    Json?
  sandboxMode   String   @default("non-main")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  templateAgents TemplateAgent[]
}

model Template {
  id            String   @id @default(cuid(2))
  slug          String   @unique
  name          String
  description   String
  category      String
  price         Decimal  @default(0)
  isFree        Boolean  @default(true)
  thumbnail     String?
  downloadCount Int      @default(0)
  teamConfig    Json?
  status        TemplateStatus @default(DRAFT)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  agents        TemplateAgent[]
  downloads     TemplateDownload[]

  @@index([category, status, isFree])
}

model TemplateAgent {
  id              String @id @default(cuid(2))
  templateId      String
  agentProfileId  String
  roleName        String
  roleDescription String?
  order           Int    @default(0)
  parentId        String?
  canSpawn        String[]
  spawnCommand    String?

  template        Template     @relation(fields: [templateId], references: [id], onDelete: Cascade)
  agentProfile    AgentProfile @relation(fields: [agentProfileId], references: [id])
  parent          TemplateAgent? @relation("AgentHierarchy", fields: [parentId], references: [id])
  children        TemplateAgent[] @relation("AgentHierarchy")

  @@unique([templateId, agentProfileId])
}

model TemplateDownload {
  id            String @id @default(cuid(2))
  templateId    String
  sessionId     String
  downloadedAt  DateTime @default(now())

  template      Template @relation(fields: [templateId], references: [id])

  @@index([templateId, downloadedAt])
}

model Category {
  id          String @id @default(cuid(2))
  code        String @unique
  name        String
  nameZh      String
  icon        String?
  sortOrder   Int    @default(0)
  isActive    Boolean @default(true)
}

enum TemplateStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}
```
