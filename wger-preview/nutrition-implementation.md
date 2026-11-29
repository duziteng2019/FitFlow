# 营养模块实施小结 · feat/nutrition-module

> 按决策落地（decision.md）：做营养模块 / 纯分包精选子集（不搭 CloudBase）/ 二级入口（动作库首页，tabBar 留后续）。

## 1. 数据精选
- **源**：`~/wger-data/ingredients.json`（3029 条中文食材，ODbL）
- **脚本**：`wger-preview/build_nutrition.py`
- **策略**：
  - 必须含中文名 + 有热量数据
  - 常见食材关键词加权（鸡蛋/米饭/鸡肉/牛奶/苹果…）
  - 名称越短越像基础食材（加权）
  - 加工/饮料/品牌特征词降权
  - 按得分降序取前 1000
- **输出**：`packageNutrition/utils/nutrition.js`（CommonJS，215.6 KB）
  - 字段：`id / name / commonName / brand / energy / protein / carbs / fat / fiber / sodium / isVegan / isVegetarian`
  - 辅助：`searchNutrition(q, limit)` / `getById(id)` / `count`
- 命中常见食材关键词 **69.1%**

## 2. 分包页面（自包含样式，主绿 #00C896）
| 页面 | 内容 |
|---|---|
| `packageNutrition/pages/list` | 搜索框 + 列表（名称/品牌/热量/宏量） + 分页(60/次) + ODbL 署名 |
| `packageNutrition/pages/detail` | 热量主卡 + 营养网格(蛋白质/碳水/脂肪/纤维/钠) + 素食标识 + ODbL 署名 |

> 分包样式自包含、不依赖全局 `var(--ff-*)`，规避分包样式继承风险，视觉与 FitFlow 一致。

## 3. 接入点
- `app.json` 注册 `subpackages`（root=`packageNutrition`）
- 动作库首页 `pages/index` 顶部加绿色「营养食材查询」卡片，`navigateTo` 到分包列表页
- **未改动 profile**（避免与现有未提交改动混淆）—— 二级入口后续可移至 tabBar

## 4. 校验结果
- JS 语法：`node --check` 4 文件全部 OK
- JSON 合法性：app.json / list.json / detail.json 全部通过
- **分包体积 226.3 KB（< 2MB ✓）**
- **主包体积 1.10 MB（< 2MB ✓）**

## 5. 提交
- 分支 `feat/nutrition-module` 已推送 GitHub（commit `93018ba`，14 文件 / 1748 行）
- 暂存范围隔离：仅营养模块文件，profile 未提交改动与其他无关文件保留在工作区
- **未发起合并/PR 到 main**（按工作流规范，待验证确认后再合并）

## 6. 后续可选
- tabBar 加「营养」入口（需主包加轻量页 + 改 tabBar 配置）
- 若需完整 3029 条，后续搭 CloudBase 集合按需拉取
- wger 48 条误译动作名（如 id=981 `Step-ups`→「仰卧起坐」）如并入需人工复核（本次未动动作库）
