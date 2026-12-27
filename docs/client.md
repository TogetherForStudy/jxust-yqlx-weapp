# 微信客户端开发说明

## 请求与会话

[业务接口](../src/api/)通过 [request.js](../src/utils/request.js) 发送请求。完整路径、参数和响应结构见后端 [OpenAPI](https://github.com/TogetherForStudy/jxust-yqlx-server/blob/main/docs/openapi/openapi.json)。普通 JSON 请求检查 HTTP 状态及 `StatusCode`，出错时保留 `RequestId`。

1. [登录状态](../src/stores/auth.js)在模块内保存访问与续签凭据。[本地存储层](../src/utils/authStorage.js)负责加密持久化、旧数据迁移和退出清理。基础库能力不足或加密失败时仅保留内存登录态。
2. 冷启动请求等待凭据恢复。并发续签共享同一次请求。遇到可恢复的授权失败时只重试一次，并在重试前核对当前账号。切换账号后丢弃旧响应。
3. 每次请求生成 `X-Request-ID`。普通 POST、PUT、DELETE、PATCH 请求自动附带 `X-Idempotency-Key`，支持调用方显式指定。凭据请求单独处理。
4. 客户端根据请求方法、地址与排序后的数据识别进行中的同一操作。缓存键最多复用一分钟，请求完成时清理。服务端支持的幂等接口见[接口约定](https://github.com/TogetherForStudy/jxust-yqlx-server/blob/main/docs/api-conventions.md)。

## 首页与本地状态

[首页聚合](../src/api/home.js)合并同一轮事件循环中可见卡片的请求，按分组分发结果。遇到 HTTP 404 或 405 时回退到各卡片的独立接口。切换账号时重置请求队列，防止迟到的返回值写入新账号。

[每日一词](../src/composables/useDailyWord.js)按北京时间和账号保存学习日、当前词及回顾记录。资料、课表与刷题页面按各自的缓存策略处理网络失败。调整页面时优先复用 [app.css](../src/app.css) 的主题色和现有弹窗组件，检查深浅色与固定 px 字号。

## 遥测与构建

[遥测模块](../src/utils/telemetry.js)使用枚举事件与路由模板，按用户偏好和服务端配置控制上报。增加事件时同步后端校验与前端用例。事件属性只发送约定的分类或聚合值，动态标识和搜索原文留在本地。

[Vite 产物优化](../config/vite-plugin-weapp-optimize.js)负责小程序构建优化。[开发工具配置插件](../config/preserve-weapp-devtools.js)处理重编译时的本地配置。编译后在微信开发者工具检查分包加载和静态资源路径。
