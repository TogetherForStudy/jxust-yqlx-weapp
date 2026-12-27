<div align="center">

# 江理一起来学 · 微信小程序

**专为江西理工大学学子打造的效率与校园信息服务小程序**

[![Taro](https://img.shields.io/badge/Taro-4.2-1E88E5?style=flat-square)](https://docs.taro.zone/)
[![Vue](https://img.shields.io/badge/Vue-3.5-42B883?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Bundler-Vite_4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://weapp-tw.icebreaker.top/)
[![Pinia](https://img.shields.io/badge/State-Pinia-FFD859?style=flat-square)](https://pinia.vuejs.org/)
[![Privacy](https://img.shields.io/badge/Telemetry-Zero--PII_%26_Opt--Out-0F766E?style=flat-square)](#telemetry)
[![License](https://img.shields.io/badge/License-MIT-22C55E?style=flat-square)](./LICENSE)

[核心功能](#features) · [客户端架构](#architecture) · [工程与技术亮点](#engineering) · [目录结构](#structure) · [快速开始](#quickstart) · [贡献指南](#contributing)

📦 **三端开源生态**：[**jxust-yqlx-server（服务端）**](https://github.com/TogetherForStudy/jxust-yqlx-server) · [**jxust-yqlx-admin（管理后台）**](https://github.com/TogetherForStudy/jxust-yqlx-admin) · [**jxust-yqlx-weapp（微信小程序）**](https://github.com/TogetherForStudy/jxust-yqlx-weapp)

</div>

---

## 📖 项目简介

**江理一起来学**（`jxust-yqlx-weapp`）是基于 **Taro 4.2 + Vue 3.5 + Vite + Tailwind CSS v4** 构建的开源微信小程序客户端。项目从江理学子的日常学习与校园生活痛点出发，将离线优先课表、全校教室/师资检索、沉浸式期末题库、多级资料库、选课评价、校园就餐推荐及 AI MCP 接入聚合于一体，致力于打破校园信息差、提升学习专注度。

---

<a id="features"></a>

## 🌟 核心功能

### 📅 1. 智能课程表与全校课表索引
- **离线优先与跨端版本同步**：课表本地持久化缓存支持无网秒开；基于 `last_modified` 时间戳增量校验更新，课表重置或编辑后跨设备自动失效过期缓存。
- **紧凑单行顶栏与沉浸排课网格**：顶栏单行集成帮助指南、当前班级（点击换绑）、严格居中的周次切换器，以及周末显示、非本周课程显隐（偏好本地记忆）与学期切换开关；浏览非本周时提供「回到本周」悬浮胶囊，底部学期不一致/假期胶囊不遮挡晚课点击。
- **灵活手势与单格编辑**：支持左右滑动手势切周，支持单个课程格子的自定义新增、编辑与删除；绑定班级时透明展示剩余可绑次数，未登录与未绑班采用极简无打扰引导。
- **全校课表索引三件套**：内置**空教室查询**、**旁听（蹭课查询）**与**寻师（老师在哪）**，复用高密度课表网格组件直观呈现排课分布。

### ✍️ 2. 沉浸式期末刷题系统
- **三级清晰架构**：拆分为**题库列表页**（搜索框、分类标签筛选、「继续上次复习」快捷卡、圆环进度 `ProgressRing`）→ **项目概览与设置页**（实时在学人数、多槽位进度续刷、历史成绩摘要）→ **独立沉浸式刷题会话页**（`final-review/session`）。
- **多模式 · 多范围**：支持**背题模式**（含答案遮罩默背）与**刷题/考试模式**；范围支持全部题、错题本、**按组刷题**（每 50 题自动分组，完卷可一键直达下一组）、**随机模拟抽测**（20 / 30 / 50 题）及顺序/乱序切换。
- **可拖动进度条与答题卡**：吸顶状态栏集成高热区细滑块进度条与网格答题卡（`AnswerSheetPopup`），拖动时实时高亮预览目标题号，随时纵览判分状态与任意跳题。
- **五槽位进度隔离与本地成绩单**：按学习、练习、错题本、分组、模拟 5 类槽位独立持久化进度；自动记录本地历史考试成绩（最近 / 最高 / 平均正确率，`ScoreHistoryModal`），支持本轮错题一键重刷与 6 项判题/翻页偏好定制。

### 🏠 3. 模块化首页与每日一词
- **可定制动态卡片流**：集成**今日课表**（同时段多课折叠）、**信息海洋（通知）**、**今天吃什么**、**学习清单**、**番茄钟**（专注计时与排行榜）及**倒数日**，支持右上角自定义卡片排序与显隐。
- **每日一词（四六级核心词搭）**：首页顶栏展示精选词条（针对高频多义词优先提炼介词/副词短语搭配以锚定词义），依据本地记忆曲线触发「还记得吗？」间隔回顾提示；点击展开音标、释义、例句、短语、同义词与词根弹窗，支持左右滑词切换。

### 🍱 4. 今天吃什么（校园美食摇奖）
- **分校区按餐次抽签**：记住常驻校区并支持随时切换，按午餐、晚餐、夜宵时段抽取菜品（同餐次防重复抽取），内置老虎机滚动与揭晓彩带微动效，并针对夜宵无供应场景提供友好提示。
- **同学建议与口味评价**：联动后端 `mealTips` 配置在首页卡片与历史页展示真实**同学建议**；支持对历史推荐标记「好吃 / 不好吃」。

### 📚 5. 资料库 · 选课评价 · 发现页聚合
- **多级资料库**：面包屑多级分类导航、搜索历史与热搜词推荐、7 天 / 30 天下载榜与评分榜、资料打分，以及按扩展名自动渲染的语义色文件类型徽标（PDF / Word / PPT / 表格 / 压缩包 / 音视频等）。
- **选课助手（教师评价）**：支持教师检索、多校区必填校验、匿名文字评价与推荐度分布统计。
- **发现页四大网格与动态配置跳转**：重构为「**江理一起来学**」（实时轮询展示在线共学人数、信息海洋、资料库、英雄榜、了解我们）、「**学业**」（期末刷题、选课助手、挂科率高榜 Top 50、毕业论文、教务指南、绩点计算器含云端备份、毕业条件、保研）、「**校园**」（成绩打印、校历、快递地址、地图、空教室、旁听、寻师）与「**发展**」（交换生、转专业、竞赛、考级考证）。外链与专题页通过 `pageLinks` JSON 配置统一下发，自动路由至内置 WebView、通知详情或原生页面。

### 🤖 6. MCP 接入与个人中心
- **MCP 凭证中心**：面向命中内测白名单的用户开放，支持创建、脱敏查看、事务化轮转与吊销永久 MCP Token，内置一键复制 AI 客户端接入配置示例。
- **个人中心**：账号 ID 复制、用户等级徽章与近 100 天登录升级进度面板、班级绑定、积分流水、客服反馈及使用条款（底部内置**匿名体验统计自主开关**）。

---

<a id="architecture"></a>

## 🏗️ 客户端架构

```mermaid
flowchart TB
    subgraph Packages["主包 + 14 个独立分包 (preloadRule + lazyCodeLoading)"]
        TabPages["主包核心页 · 首页 / 课表 / 发现 / 我的 / 餐次历史 / 挂科率 / 校历地图"]
        SubPages["按需分包 · 期末刷题(三级) / 资料库 / 通知公告 / 课表索引 / 绩点计算 / 教师评价 / MCP / 积分等"]
    end

    subgraph UIAndTheme["设计系统与通用交互层"]
        ThemeSys["跟随系统深浅色 (--theme-* 语义令牌 + page-meta 首帧定色)"]
        FixedPx["固定逻辑像素字号体系 (大写 PX 绕过 rpx 缩放 + Vite 构建还原)"]
        CommonUI["通用组件 · AppModal 统一弹窗/抽屉 · OfferingScheduleGrid · ConfigImageView · MealTip"]
    end

    subgraph StateAndLogic["状态管理与组合式逻辑"]
        Composables["Composables · useHomeSection / useDailyWord / useScheduleIndex / useThemePage"]
        PiniaStores["Pinia Stores · auth / schedule / notifications / study-tasks / countdown / reviews / theme"]
    end

    subgraph Infra["通信、安全存储与离线缓存底座"]
        HomeBatch["首页微任务聚合器 (合并同轮可见卡片至 /api/v0/home/overview + 404 无缝降级)"]
        ReqLayer["请求拦截层 (UUIDv4 幂等 Key · X-Request-ID · 401 单飞无感续签 · 统一错误弹窗)"]
        AuthVault["凭据保险箱 (内存闭包隔离 + 微信 Storage encrypt:true 异步加密存储)"]
        LocalCache["多级本地缓存 (homeCache 按用户 TTL · courseTableCache 版本缓存 · semesterCache)"]
        TelemetryQ["零隐私遥测队列 (白名单路由模板 · 远端采样率 · 切后台批量上报 · 用户 Opt-Out)"]
    end

    TabPages & SubPages --> UIAndTheme --> StateAndLogic --> Infra
```

---

<a id="engineering"></a>

## 🔧 工程与技术亮点

### 1. 跟随系统主题与全站固定 `px` 字号体系
- **零闪烁原生联动**：通过 `--theme-*` CSS 变量统一定义页面、表面、层级、语义色与柔和阴影令牌；监听系统深浅色变化同步调用微信原生导航栏、TabBar 与 `page-meta` 首帧背景色接口，彻底消除切页白闪。
- **跨设备一致排版**：字号令牌（`--text-xs` 至 `--text-4xl`）统一采用固定逻辑像素（源码以大写 `PX` 绕过 Taro `pxtransform` 与 `weapp-tailwindcss` 的 `px2rpx`，构建产物自动还原为标准 `px`），解决不同屏宽及高 DPI 安卓机型下 `rpx` 字号缩放失衡问题。

### 2. 首页微任务请求聚合与按账号隔离缓存
- `src/api/home.js` 在同一事件循环内自动收集当前可见首页卡片的数据需求，合并为单次 `GET /api/v0/home/overview?sections=...` 请求（被用户隐藏的卡片零请求；服务端未升级返回 `404/405` 时自动平滑回退至独立旧接口）。
- `useHomeSection` 搭配 `homeCache.js` 实现按 `userId` 严格隔离的本地 TTL 缓存，实现冷启动秒开并在账号切换或 403 权限变更时即时失效清理。

### 3. 微信原生加密凭据存储与 Pinia 状态隔离
- 登录下发的 `Access Token` 与 `Refresh Token` **不进入 Pinia 响应式 State**，仅保存在 `auth.js` 独立模块闭包中，防止被状态快照或调试工具暴露。
- `authStorage.js` 调用微信基础库 `2.21.3+` 的 `Taro.setStorage({ encrypt: true })` 异步加密持久化凭据（启动时自动迁移并彻底删除历史明文键，旧基础库自动降级为仅当次运行内存有效），通过递增 `revision` 锁确保退出或换号时在途异步写入绝不脏写回盘。

### 4. 客户端加密级幂等保护与单飞续签
- 基于微信小程序加密随机数生成器构造 UUID v4，针对写请求按 `method + url + payload` 自动注入 `Idempotency-Key`（1 分钟防重保护窗口）与全链路 `X-Request-ID`（详见 [`docs/idempotency_implementation.md`](./docs/idempotency_implementation.md)）。
- 响应拦截器内置 Refresh Token 单飞锁与 `expireToken` 重入防护，并发请求遇到过期时共享同一次无感续签。

### 5. 自定义 Vite 构建优化管线与分包预加载
- 采用 **主包 + 14 个独立分包** 架构，配合 `preloadRule`（首页预热通知分包，发现页预热期末刷题、资料库与空教室分包）与 `lazyCodeLoading: 'requiredComponents'` 严控首屏包体积。
- 自研 `config/vite-plugin-weapp-optimize.js` 构建插件：自动抽离并按选择器分组合并 `@iconify-json/lucide` 图标的重复 CSS 遮罩声明、还原固定像素单位，并在生产构建阶段调用 `esbuild` 深度压缩全部分包 `.wxss` 产物。
- Markdown 渲染通过 `patches/marked@18.0.11.patch` 与 `vite-plugin-marked-compat.js` 锁定小程序运行时的安全兼容行为，图片工具链透明兼容又拍云与服务端本地 `_ims` 签名图。

<a id="telemetry"></a>

### 6. 可自主开关的零隐私匿名遥测
- `src/utils/telemetry.js` 仅采集枚举化功能交互、路由模板（剥离一切 ID / MD5 / 搜索词原文）及刷题分段续答聚合指标（`reviewTelemetry.js` 按题号去重防重计），支持服务端 `/api/v0/config/telemetry` 动态控制开关与采样率（拉取失败时严禁恢复全量）。
- 用户可在「**我的 → 使用条款**」底部的「**匿名体验统计**」随时一键关闭，关闭瞬间立即清空本地内存待发队列并持久化 `Opt-Out` 偏好。

---

## 🛠️ 技术栈

| 类别 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| **跨端框架** | Taro `4.2.0` | 微信小程序编译运行时与分包生命周期管理 |
| **前端视图** | Vue `3.5` (Composition API) | `<script setup>` 响应式组件与 `composables` 逻辑复用 |
| **构建工具** | Vite `4.2` (`@tarojs/vite-runner`) | 极速开发热更新 + 自定义 WXSS 图标去重与 `esbuild` 压缩插件 |
| **状态管理** | Pinia `2.0` | 模块化 Store 管理（认证、课表、通知、学习清单、倒数日、评价、主题） |
| **样式与图标** | Tailwind CSS `v4.3` + `weapp-tailwindcss` `v5.1` | 原子化样式小程序适配、`@iconify-json/lucide` 纯 CSS 矢量图标 |
| **富文本与测试** | Marked `18.0` (Patched) + Node Test Runner | 通知 Markdown 解析渲染、`node --test` 核心工具与状态机单元测试 |

---

<a id="structure"></a>

## 📂 目录结构

```text
jxust-yqlx-weapp/
├── config/                         # Taro & Vite 编译配置及自定义小程序优化插件
│   ├── index.js                    # 主配置（环境变量注入、WeappTailwindcss、分包构建）
│   ├── vite-plugin-weapp-optimize.js # Lucide 图标 CSS 合并去重、PX 单位还原与 esbuild WXSS 压缩
│   └── vite-plugin-marked-compat.js  # Marked 小程序运行时兼容插件
├── docs/                           # 接口设计、幂等性实现说明与每日一词交互原型文档
├── patches/                        # pnpm 依赖补丁（marked@18.0.11.patch）
├── src/
│   ├── api/                        # 按业务域拆分的接口层（含 home.js 微任务聚合器）
│   ├── assets/                     # TabBar 图标（icons/）与本地静态图片（images/）
│   ├── components/                 # 全局通用组件
│   │   ├── AppModal.vue            # 统一居中弹窗与底部抽屉（Sheet）容器
│   │   ├── ConfigImageView.vue     # 后端动态配置与签名图片渲染组件
│   │   ├── MealTip.vue              # 校园美食「同学建议」共享配置组件
│   │   ├── OfferingScheduleGrid.vue # 课表索引（寻师/旁听）复用排课网格
│   │   ├── ScheduleNotOpen.vue      # 课表索引未开放兜底态
│   │   └── SkeletonDetail.vue       # 详情页骨架屏
│   ├── composables/                # 组合式函数（useHomeSection / useDailyWord / useScheduleIndex / useThemePage）
│   ├── pages/                      # 主包与 14 个分包页面（共 29 个业务目录）
│   │   ├── home/                   # 首页（每日一词顶栏 + 6 大可排序动态卡片）
│   │   ├── schedule/               # 智能课程表与 schedule-bind 班级绑定
│   │   ├── discover/               # 发现页（四大板块功能网格与在线人数）
│   │   ├── profile/                # 个人中心（等级进度、积分、MCP 入口、匿名统计开关）
│   │   ├── final-review/           # 期末刷题（题库列表 / detail 项目设置 / session 沉浸式刷题会话）
│   │   ├── materials/              # 资料库列表、热榜检索与 detail 资料详情
│   │   ├── notifications/          # 信息海洋（通知列表与 detail Markdown 详情）
│   │   ├── empty-classroom/        # 空教室查询
│   │   ├── find-teacher/           # 寻师（老师在哪）
│   │   ├── audit-course/           # 旁听（蹭课查询）
│   │   ├── meal-history/           # 今天吃什么历史记录与好差评打分
│   │   ├── teacher-reviews/        # 选课助手（教师评价）
│   │   ├── gpa-calculator/         # 绩点计算器（含反向计算、保研均分与云端备份）
│   │   ├── failrate/               # 挂科率查询（高榜 Top 50 与随机抽样）
│   │   ├── mcp/                    # MCP 永久凭证管理与客户端配置示例
│   │   ├── points/                 # 积分明细与规则
│   │   └── ...                     # 校历 / 地图 / 快递地址 / 成绩打印 / 毕业条件 / 转专业 / 竞赛 / 考证 / 交换生 / 英雄榜 / 登录 / 服务条款 / WebView
│   ├── stores/                     # Pinia 状态模块
│   ├── utils/                      # 请求拦截、加密凭据存储、多级缓存、图片签名、动态链接与零隐私遥测
│   ├── app.config.js               # 小程序全局配置、分包路由表与 preloadRule
│   ├── app.css                     # Tailwind CSS v4 入口、语义色令牌与固定逻辑像素字号定义
│   └── theme.json                  # 微信原生窗口与 TabBar 深浅色主题映射
├── tests/                          # Node 原生单元测试（auth.test.mjs / telemetry.test.mjs）
├── .env.example                    # 环境变量模板
└── pnpm-workspace.yaml             # pnpm patchedDependencies 声明
```

---

<a id="quickstart"></a>

## 🚀 快速开始

### 1. 环境要求

- **Node.js** `18.18+`（运行 `pnpm test` 推荐 `20+`）
- **pnpm** `8.0+`
- **微信开发者工具**（最新稳定版，建议基础库版本 `3.0+`）

### 2. 安装依赖与环境配置

```bash
# 克隆仓库
git clone https://github.com/TogetherForStudy/jxust-yqlx-weapp.git
cd jxust-yqlx-weapp

# 安装依赖（pnpm 会自动根据 pnpm-workspace.yaml 应用 patches/marked@18.0.11.patch）
pnpm install

# 配置本地环境变量
cp .env.example .env.local
```

编辑 `.env.local` 填入后端服务地址：

```ini
TARO_APP_API_BASE_URL=http://localhost:8080
TARO_APP_ID=your_wechat_appid
```

> 学期列表、动态页面图片与发现页跳转链接均由后端配置接口下发并在本地自动缓存（`semesterCache.js` / `pageImages.js` / `pageLinks.js`），无需手动硬编码维护。

### 3. 开发调试与生产构建

```bash
# 启动微信小程序监听编译（产物输出至 dist/）
pnpm dev:weapp

# 运行核心模块单元测试（加密凭据状态机与遥测队列校验）
pnpm test

# 构建生产环境微信小程序包（启用 Terser 与 WXSS 图标去重压缩）
pnpm build:weapp
```

打开**微信开发者工具**，导入项目根目录（`project.config.json` 已预置 `miniprogramRoot` 为 `dist/`），即可实时预览与真机调试。

---

<a id="contributing"></a>

## 🤝 参与贡献

欢迎江理同学与开源社区开发者一起完善小程序体验、设计新校园工具！

1. Fork 本仓库并从 `main` 拉出特性分支。
2. 编写样式时请优先复用 `src/app.css` 中的语义色类名（如 `bg-page`、`bg-surface`、`text-fg`、`text-fg-muted`、`bg-brand-soft`）与 `AppModal` 弹窗组件，确保浅色/深色主题自动适配且字号符合固定 `px` 规范。
3. 请勿删除 `pnpm-workspace.yaml` 与 `patches/marked@18.0.11.patch`；仓库统一采用 **LF** 换行符（`.gitattributes`）。
4. 提交前运行 `pnpm test` 与 `pnpm build:weapp` 验证通过，按规范撰写 Commit Message 并发起 Pull Request。

---

## 📄 开源许可

本项目基于 [MIT License](./LICENSE) 开源发布。
