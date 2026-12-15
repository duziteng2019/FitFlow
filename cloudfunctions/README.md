# Cloud Functions

## sendTrainingReminder

训练提醒云函数，定时扫描 `training_reminders` 集合中到期的提醒并发送订阅消息。

### 依赖的模板

- 标题：训练提醒
- 模板 ID：`-YgzcGMrLPOYOqMjASWpsBPmlaE5hs1s-zFKVCRHifQ`
- 类型：一次性订阅
- 关键词：`thing9` 训练名称、`time2` 预约时间、`thing7` 温馨提示

### 数据库集合

`training_reminders`

客户端写入字段：

| 字段 | 说明 |
| --- | --- |
| `planId` | 计划 ID |
| `planName` | 计划名称 |
| `remindAt` | 提醒时间戳（毫秒） |
| `status` | `pending` / `sent` / `failed` |
| `templateId` | 订阅消息模板 ID |
| `tip` | 温馨提示 |
| `createdAt` | 创建时间 |

集合权限建议：**仅创建者可读写**。云函数使用管理端权限读取全部记录。

### 部署

在微信开发者工具中：

1. 右键 `cloudfunctions/sendTrainingReminder` → **上传并部署：云端安装依赖**。
2. 云函数配置中确认已开启 `subscribeMessage.send` 云调用权限（`config.json` 已声明）。
3. 添加定时触发器：`0 */5 * * * * *`（每 5 分钟一次）。
4. 云函数环境变量如无特殊需要保持默认。

### 提醒时间

客户端默认在训练完成后的第二天 19:00 提醒，和「隔天练一次」的周节奏一致。
