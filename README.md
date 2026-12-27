# 江理一起来学 · 微信小程序

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-0F766E?style=flat-square)](./LICENSE)

面向江西理工大学学生的微信小程序，使用 Taro 4.2、Vue 3、Pinia 和 Tailwind CSS 4。

[服务端](https://github.com/TogetherForStudy/jxust-yqlx-server) · [管理后台](https://github.com/TogetherForStudy/jxust-yqlx-admin) · [微信小程序](https://github.com/TogetherForStudy/jxust-yqlx-weapp)

## 本地开发

建议使用 Node.js 24、pnpm 11.22.0 和微信开发者工具。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
cp -n .env.example .env.local
```

在 `.env.local` 中填写 `TARO_APP_API_BASE_URL=http://localhost:8080`，使用后端站点根地址。执行 `pnpm dev:weapp`，在微信开发者工具中导入仓库根目录并核对 AppID。[project.config.json](project.config.json) 将小程序目录指向 `dist/`。

| 命令 | 作用 |
| --- | --- |
| `pnpm dev:weapp` | 监听修改并编译微信小程序 |
| `pnpm test` | 运行凭据、缓存与遥测用例 |
| `pnpm build:weapp` | 构建生产微信包 |

构建入口为 [config/index.js](config/index.js)。pnpm 安装时通过 [工作区配置](pnpm-workspace.yaml) 应用 [marked 兼容补丁](patches/marked@18.0.11.patch)。

面向 `main` 的相关 PR 在创建、重新打开或转为待评审时触发 [CI](.github/workflows/ci.yml)，执行单元测试并构建微信小程序。追加提交后可在 Actions 中手动运行。

## 页面与开发资料

| 模块 | 功能 |
| --- | --- |
| 首页 | 按需加载通知、清单、倒数日与就餐卡片，按账号保存每日一词复习进度 |
| 课表 | 离线读取、班级绑定、课程编辑、空教室与教师检索、旁听查询 |
| 期末复习 | 选题、背题、练习、进度恢复和错题记录 |
| 校园服务 | 资料、选课评价、挂科率、今天吃什么、番茄钟和 GPA |
| 个人中心 | 登录与会话、偏好、匿名遥测开关及 MCP 凭据 |

- [客户端开发说明](docs/client.md) 包含登录、请求重试、缓存、遥测与主题约定。服务端维护统一的 [OpenAPI](https://github.com/TogetherForStudy/jxust-yqlx-server/blob/main/docs/openapi/openapi.json)。
- [每日一词设计](docs/prototypes/cet-word-card.md) · [单词卡原型](docs/prototypes/cet-word-card.html) · [交互预览](docs/prototypes/interaction-preview.html)。在本地浏览器打开 HTML 可体验示例交互。

## 许可

项目自有且有权按本协议授权的内容采用 [MIT + NO CLAUDE 1.0](./LICENSE)（`LicenseRef-MITNC-1.0`）。这是带使用主体限制的源码可用许可。第三方内容与原有 MIT 版本按各自授权使用。
