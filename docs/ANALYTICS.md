# FitFlow 埋点与增长入口

## 1. 为什么先做埋点

访问量低通常有两种完全不同的原因：

- **没人进**：搜一搜、分享、广告等入口没有带来用户；
- **进来就走**：首页有内容，但没有完成一次训练。

只有先把「进入 → 选择 → 开始训练 → 完成 → 分享」这条漏斗记录下来，才能判断问题出在获客还是产品。因此本次改造先接入了轻量埋点，再补了搜索落地页。

## 2. 代码位置

- `utils/analytics.js`：埋点封装，优先调用 `wx.reportAnalytics`，同时写入本地环形缓冲 `ff_analytics_buffer`（最近 200 条），方便开发调试。
- `docs/ANALYTICS.md`：本文档，事件清单与后台配置说明。

> 未在微信后台创建的事件会被静默忽略，不会影响业务；但也就不会产生数据。上线前请按第 4 节配置。

## 3. 事件清单

| 事件名 | 触发时机 | 参数 |
| --- | --- | --- |
| `app_launch` | 小程序冷启动 | `scene` 场景值、`path` 启动路径 |
| `app_show` | 小程序回到前台 | `scene`、`path` |
| `home_view` | 首页展示 | `from_share` 是否从分享进入（1/0） |
| `collection_view` | 打开专题页 | `key` 专题标识、`title` 专题名 |
| `collection_open` | 点击专题入口 | `preset` 目标专题、`from` 来源 |
| `pref_change` | 修改训练目标/时间/器械/难度 | `goal`、`time`、`equipment`、`level` |
| `recommend_start` | 首页点「开始训练」 | `plan_id` |
| `recommend_view` | 首页点「查看安排」 | `plan_id` |
| `weekly_start` | 从每周 3 练开始训练 | `plan_id`、`from` |
| `weekly_open` | 打开每周 3 练中的计划 | `plan_id`、`from` |
| `beginner_plan_open` | 打开 7 天入门计划页 | `from`（home/plans） |
| `beginner_plan_view` | 7 天入门计划页展示 | 无 |
| `beginner_day_start` | 从 7 天计划开始训练 | `plan_id`、`day`、`from` |
| `beginner_day_open` | 打开 7 天计划中的计划详情 | `plan_id`、`day` |
| `weekly_report_open` | 打开本周训练周报 | `from`（home/profile） |
| `weekly_report_view` | 周报页展示 | `sessions`、`sets` |
| `weekly_report_generated` | 周报分享卡生成成功 | `sessions` |
| `weekly_report_save` | 保存周报卡到相册 | `sessions` |
| `weekly_report_train` | 从周报页去训练 | 无 |
| `records_view` | 训练记录 Tab 展示 | `count` |
| `records_open_plan` | 从训练记录打开计划 | `plan_id` |
| `filter_apply` | 选择部位/器械/肌群筛选 | `dim`、`value` |
| `search_submit` | 确认搜索或点常用词 | `keyword`、`source`（input/hot） |
| `exercise_view` | 打开动作详情 | `exercise_id`、`name` |
| `favorite_add` / `favorite_remove` | 收藏/取消收藏 | `exercise_id` |
| `favorites_view` | 收藏页展示 | `count` 当前收藏数 |
| `favorites_suggestion_open` | 空收藏页点开推荐动作 | `exercise_id` |
| `favorites_empty_cta` | 空收藏页点击引导按钮 | `target`（library/plans） |
| `plans_view` | 训练计划页展示 | `from_share` |
| `plan_open` | 从计划列表进入详情 | `plan_id`、`from` |
| `plan_view` | 打开计划详情 | `plan_id`、`from_share` |
| `training_click` | 计划详情点开始 | `plan_id`、`from` |
| `training_start` | 进入跟练页 | `plan_id`、`resumed` 是否恢复上次训练 |
| `set_complete` | 完成一组 | `plan_id`、`exercise_id`、`set_number`、`set_total` |
| `exercise_skip` | 跳过当前动作 | `plan_id`、`exercise_id` |
| `training_complete` | 完成整套训练 | `plan_id`、`duration`、`completed`、`total`、`sets`、`total_sets` |
| `share_card_generated` | 训练成绩卡生成成功 | `plan_id` |
| `share_card_save` | 点击保存成绩卡到相册 | `plan_id` |
| `share_menu` | 打开转发菜单 | `page`，以及 `plan_id`/`exercise_id`/`phase`/`has_card`/`has_image` |

## 4. 微信后台配置步骤

1. 登录微信公众平台 → 小程序后台。
2. 进入「数据分析 → 自定义分析 → 事件管理」。
3. 按上表逐个新建事件，事件名与上表完全一致。
4. 为每个事件添加对应参数（字符串或数值类型），参数名与上表完全一致。
5. 发布后等 1 天左右，在「自定义分析」里查看事件趋势。

如果只想先看基础数据，不配置自定义事件也可以：后台「数据分析 → 访问分析」自带访问来源、留存和页面路径，不需要改代码。

## 5. 搜索落地页

- 页面：`pages/collection/collection`
- 专题配置：`utils/collections.js` 的 `PRESETS`
- 首页入口：首页「热门专题」区块
- 分享：专题页支持转发给好友和分享到朋友圈，路径带 `preset` 参数

新增专题只需在 `PRESETS` 里加一条，首页和专题页的「相关专题」会自动出现。筛选条件复用 `utils/exercises.js` 的 `filterList` 选项：

```js
{ id: 'shoulders', short: '练肩', title: '肩部训练动作大全', desc: '…', filter: { bodyPart: 'shoulders' } }
```

## 6. 下一步（需要产品或资源确认）

- 分享成绩卡：已完成，完成页用 Canvas 2D 生成 5:4 成绩卡，可预览、保存、作为分享缩略图。
- 订阅消息：需要在小程序后台申请「训练提醒」模板，拿到模板 ID 后才能调用 `wx.requestSubscribeMessage`。
- 媒体迁移：需要把 GIF/图片上传到微信云存储或腾讯云 COS，替换 `utils/exercises.js` 里的 CDN 域名。
- 云端同步：需要 CloudBase 环境 ID，迁移收藏与训练记录。
