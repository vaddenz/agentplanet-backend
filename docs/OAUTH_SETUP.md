# OAuth 配置指南

本文档说明如何配置 Google 和 GitHub OAuth 登录。

## 环境变量

在 `.env` 文件中添加以下配置：

```env
# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
```

## Google OAuth 设置

1. 访问 [Google Cloud Console](https://console.cloud.google.com/)
2. 创建一个新项目
3. 启用 **Google+ API** (或 Google People API)
4. 进入 **Credentials** → **Create Credentials** → **OAuth client ID**
5. 应用类型选择 **Web application**
6. 添加授权重定向 URI：`http://localhost:3000/auth/google/callback`
7. 复制 Client ID 和 Client Secret 到 `.env`

## GitHub OAuth 设置

1. 访问 GitHub → **Settings** → **Developer settings** → **OAuth Apps**
2. 点击 **New OAuth App**
3. 填写应用信息：
   - **Application name**: 你的应用名称
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**: `http://localhost:3000/auth/github/callback`
4. 点击 **Register application**
5. 生成并复制 Client Secret
6. 将 Client ID 和 Client Secret 添加到 `.env`

## API 端点

### 发起 OAuth 登录

```
GET /auth/google       - Google 登录
GET /auth/github       - GitHub 登录
```

访问这些端点会自动重定向到对应的 OAuth 提供商。

### OAuth 回调

```
GET /auth/google/callback?redirect=<frontend-url>
GET /auth/github/callback?redirect=<frontend-url>
```

回调后会重定向到前端：
```
<frontend-url>/auth/callback?access_token=xxx&refresh_token=xxx&provider=google
```

### 获取已绑定的 OAuth 账号

```
GET /auth/linked-providers
Authorization: Bearer <access_token>
```

响应：
```json
{
  "providers": ["google", "github"]
}
```

## 数据库模型

### User 表
- `passwordHash` 现在可为 null（OAuth 用户没有密码）

### UserOAuthAccount 表
存储用户与 OAuth 提供商的关联：
- `provider`: 'google' | 'github'
- `providerId`: OAuth 提供商的用户 ID
- `accessToken`: 访问令牌
- `refreshToken`: 刷新令牌（仅 Google）

一个用户可以绑定多个 OAuth 账号（支持同一邮箱的 Google 和 GitHub 账号关联到同一用户）。

## 前端集成示例

```javascript
// 登录按钮
const loginWithGoogle = () => {
  window.location.href = 'http://localhost:3000/auth/google?redirect=http://localhost:3001'
}

const loginWithGitHub = () => {
  window.location.href = 'http://localhost:3000/auth/github?redirect=http://localhost:3001'
}

// 回调处理（在 /auth/callback 页面）
const handleCallback = () => {
  const params = new URLSearchParams(window.location.search)
  const accessToken = params.get('access_token')
  const refreshToken = params.get('refresh_token')
  const provider = params.get('provider')

  // 保存 token
  localStorage.setItem('access_token', accessToken)
  localStorage.setItem('refresh_token', refreshToken)

  // 跳转到首页
  router.push('/')
}
```
