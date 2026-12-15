# FitFlow 健身动作库小程序

基于开源健身数据集的可视化动作库微信小程序。提供动作 GIF 动态图解、按部位/器械/目标肌群检索、训练计划与收藏功能，帮助用户学习标准动作、科学规划日常训练。

## 功能特性

| 模块 | 说明 |
| --- | --- |
| **动作库（首页）** | 1324 条健身动作，支持关键词搜索与「身体部位 / 训练器械 / 目标肌群」三维分类筛选；带返回顶部悬浮按钮。 |
| **动作详情** | 动作 GIF 动态图解 + 静态图、标准要领分步说明、部位/器械/目标肌群标签、一键收藏。 |
| **训练计划** | 预设训练计划列表与计划详情（组合多个动作）。 |
| **今日建议** | 按减脂 / 增肌 / 舒展 / 保持健康、可用时间、器械和难度推荐一套可执行计划。 |
| **每周 3 练** | 按偏好生成 3 套不同计划的周安排，标记已完成 / 下一次 / 待完成，可直接开始或查看计划。 |
| **7 天入门计划** | 面向新手的 7 天起步安排（3 次力量 + 1 次舒展 + 3 天恢复），支持逐日查看、开始和分享。 |
| **周报分享卡** | 汇总本周次数、时长、组数、动作次数和 7 天打卡，生成 5:4 周报图，可保存和分享。 |
| **跟练流程** | 动作逐组推进，记录实际次数/秒数、重量和主观感受，显示组间休息倒计时，支持跳过、断点续练和完成。 |
| **训练记录** | 完成训练后在本机保存最近 120 次记录（含逐组次数/秒数/重量/感受），在「记录」Tab 和个人中心展示。 |
| **训练成绩卡** | 完成后生成 5:4 分享图（时长 / 完成动作 / 日期），支持长按保存、保存到相册和作为分享缩略图。 |
| **品牌分享图** | 首页和计划页预生成 5:4 品牌分享图，转发给好友时作为卡片缩略图。 |
| **本周进度** | 首页与个人中心展示本周完成次数（默认目标 3 次）和连续训练天数，完成页显示「连续训练第 X 天」。 |
| **我的收藏** | 从个人中心进入，收藏的动作集中查看，本地持久化；空收藏时展示收藏指引和新手徒手动作推荐。 |
| **营养食材** | 内置 1000+ 条常见食材营养数据（能量 / 蛋白质 / 碳水 / 脂肪 / 膳食纤维 / 钠），支持搜索与详情查看，独立分包 `packageNutrition`。 |
| **个人中心** | 用户信息、收藏数等入口。 |
| **自定义 TabBar** | 动作库 / 训练计划 / 记录 / 我的，激活态使用统一森林绿色。 |

## 技术架构

- **平台**：微信小程序（原生开发，非 uni-app / Taro）。
- **UI 方案**：WXML + WXSS，颜色、字号、间距等语义令牌集中于 `app.wxss`，图标为 `styles/icons.wxss` 内联 SVG（CSS `background-image`），无第三方 UI 库。
- **数据加载**：动作与营养数据构建时静态打包，训练偏好和记录使用本地 Storage。
- **媒体资源**：动作 GIF / 图片按 URL 从 [jsDelivr CDN](https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/) 实时加载（需在小程序后台配置 `downloadFile` 合法域名）。
- **云环境**：已开通 CloudBase 环境，当前未接入业务代码（收藏等功能仍走本地 Storage）。

### 目录结构

```
FitFlow/
├── app.js / app.json / app.wxss     小程序入口与全局配置
├── custom-tab-bar/                   自定义底部 TabBar 组件
├── components/
│   └── weekly-plan/                 每周 3 练组件
├── pages/
│   ├── index/                       动作库（首页：搜索 + 分类筛选）
│   ├── detail/                      动作详情（GIF 图解 + 要领 + 收藏）
│   ├── plans/                       训练计划列表
│   ├── records/                     训练记录（记录 Tab）
│   ├── collection/                  专题聚合页（搜一搜落地 / 分享直达）
│   ├── beginner-plan/               7 天入门计划
│   ├── weekly-report/               本周训练周报与分享卡
│   ├── plan-detail/                 计划详情
│   ├── training/                    跟练播放器与完成页
│   ├── favorites/                   我的收藏（从个人中心进入）
│   └── profile/                    个人中心
├── packageNutrition/                营养食材分包（列表 + 详情）
├── styles/
│   └── icons.wxss                  矢量图标库（内联 SVG）
├── utils/
│   ├── exercises.js                构建生成的动作数据模块（运行时数据源）
│   ├── plans.js                    人工维护的可执行训练计划
│   ├── training.js                 计划推荐与跟练状态机
│   ├── profile.js                  训练偏好读写
│   ├── collections.js              搜索专题配置（练胸 / 哑铃 / 拉伸…）
│   ├── weekly.js                   每周 3 练安排
│   ├── beginnerPlan.js             7 天入门计划
│   ├── stats.js                    周统计与周报
│   ├── sessionStore.js             断点续练存储
│   ├── analytics.js                轻量埋点封装
│   ├── shareCard.js                Canvas 2D 分享卡（成绩卡 / 品牌卡 / 周报卡）
│   └── records.js                  本地训练记录
├── tests/                          Node.js 内置测试
├── dataset-ref/
│   ├── exercises.json               原始数据集（1324 条动作）
│   └── build.js                    将 JSON 转换为 utils/exercises.js
├── design/                         设计规范 / 设计稿
├── project.config.json
└── sitemap.json
```

## 数据来源与构建

动作数据来源于开源项目 [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)（代码与数据 MIT，媒体资源 © GymVisual）。营养食材数据来源于公开营养数据库。

本地仓库已包含完整数据集与构建产物，克隆即可运行：

```bash
# 如需重新生成动作数据模块（数据集更新后）
node dataset-ref/build.js
# 输出: utils/exercises.js  (含 EXERCISES / OPTIONS / getById / filter 等方法)
```

`build.js` 的策略：
- 仅保留中文说明（`instructions.zh`）以控制包体积；
- 身体部位 / 器械 / 目标肌群的中英文映射在 `build.js` 的 `MAP` 中维护；
- 媒体（GIF / 图）走 jsDelivr CDN，不打包进代码；
- 动作要领按标点切分为分步 `steps`。

> **重要限制**：数据集是「构建时快照」。上游仓库新增动作**不会**自动反映到线上小程序，必须重新运行 `build.js` 并重新发布。

## 隐私合规

本项目遵循微信《用户隐私保护指引》：
- 复制外链使用剪切板接口；
- 计算引导提示位置使用窗口信息接口；
- 切换 TabBar 使用振动接口；
- 保存训练成绩卡使用相册（仅写入）接口。
上述接口的采集目的已在小程序后台声明。具体声明内容请在微信公众平台「用户隐私保护指引」中查看。

## 本地开发

1. 用**微信开发者工具**导入本项目目录。
2. 在 `project.config.json` 中填入你的 AppID（或使用测试号），**仓库不包含具体 AppID**。
3. 在「详情 → 本地设置」中确认已开启「不校验合法域名」（或已配置 jsDelivr CDN 为合法域名）。
4. 编译预览。`project.config.json` 已开启 `bigPackageSizeSupport`（数据集较大）。

## 数据存储现状

| 数据 | 存储位置 | 说明 |
| --- | --- | --- |
| 动作主数据 | `utils/exercises.js`（代码包内） | 静态快照，更新需重新构建 + 发版。 |
| 收藏数据 | 用户手机**本地 Storage** | 换机 / 清缓存 / 卸载会丢失，多设备不互通。 |
| 训练偏好 | 用户手机**本地 Storage** | 保存目标、器械与难度。 |
| 训练记录 | 用户手机**本地 Storage** | 最多保留最近 120 次，含逐组明细；换机或清缓存可能丢失。 |
| 进行中的训练 | 用户手机**本地 Storage** | 断点续练，保存当前动作、组次、休息剩余和已记录组；完成或重新开始后清空。 |
| CloudBase 云库 | 环境已开，未接入 | 后续可迁移收藏、计划、训练记录以实现跨设备持久化。 |

## Roadmap

- [ ] 接入 CloudBase：收藏、训练偏好与记录迁移至云数据库，支持跨设备与多用户。
- [ ] 动作库改为云库运行时拉取，解决「数据集不自动更新」问题。
- [ ] 订阅消息提醒与连续训练周报。
- [x] 分享成绩卡与 5:4 分享图。
- [x] 逐组记录（次数/秒数/重量/感受）与中断续练。
- [x] 可用时间筛选（10/15/20/30 分钟）并纳入推荐评分。
- [x] 每周 3 次训练安排，并在首页与计划页展示完成状态。
- [x] 7 天入门计划与分享。
- [x] 周报分享卡（本周次数 / 时长 / 组数 / 连续天数）。
- [x] TabBar 调整：记录取代收藏，收藏移至个人中心。
- [ ] 动作媒体从 jsDelivr 迁移到微信云存储 / 腾讯云 COS。

## 增长优化与埋点

为提升访问量与转化，当前版本已加入两类基础能力：

### 1. 关键漏斗埋点

`utils/analytics.js` 封装了 `track(event, data)`，优先调用 `wx.reportAnalytics`，并保留最近 200 条本地事件用于调试。已覆盖：

- 启动与页面：`app_launch`、`app_show`、`home_view`、`plans_view`
- 转化：`pref_change`、`recommend_start`、`plan_open`、`training_start`、`training_complete`
- 内容：`exercise_view`、`search_submit`、`filter_apply`、`favorite_add`
- 分享：`share_menu`、`collection_open`

事件名与参数需在小程序后台「自定义分析」中创建，完整清单和配置步骤见 [`docs/ANALYTICS.md`](docs/ANALYTICS.md)。

### 2. 搜索落地页

新增 `pages/collection/collection`，把「练胸」「腹肌」「哑铃」「拉伸」等搜索意图落到独立页面，每个页面都有稳定路径、正文说明和动作列表，便于微信搜一搜索引与分享直达。

- 专题配置集中在 `utils/collections.js`；
- 首页「热门专题」提供入口；
- 专题页之间通过「相关专题」互相链接；
- 支持 `?preset=chest` 以及 `?dim=bodyPart&value=chest` 两种打开方式。

### 3. 本周进度与连续训练

- 首页顶部显示「本周 X/3 次」进度条和连续训练天数；
- 个人中心展示本周七天打卡、最长连续记录和达标提示；
- 完成页显示「连续训练第 X 天 · 本周 X/3 次」；
- 统计逻辑在 `utils/stats.js`，纯函数实现，周目标默认 3 次，可从 `WEEKLY_GOAL` 调整。

### 4. 分享图

- 训练完成页用 `utils/shareCard.js` 生成 5:4 成绩卡，可保存到相册；
- 首页和计划页预生成 5:4 品牌分享图，转发给好友时作为卡片缩略图；
- 朋友圈分享保持默认图，避免 5:4 图片被裁成 1:1。

## 测试

```bash
node --test tests/*.test.js
node dataset-ref/build-plans.js
```

计划数据已改为人工维护，确保动作顺序、组次和休息时间不随数据集排序变化。`build-plans.js` 现在只负责校验计划引用与字段完整性。

## 许可证

- 代码：MIT
- 动作数据：MIT（[hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)）
- 媒体（GIF / 图片）：© GymVisual，遵循原仓库授权说明
- 营养数据：来自公开营养数据库（如 wger、Open Food Facts），遵循其对应授权
