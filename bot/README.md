# 电脑玩家

单人玩家或房主可在大厅的「电脑模型」一行选择 danMCai、GuanZero 或 Clint，默认使用 danMCai。出牌评价和 Top 5 始终使用 danMCai `029`。

| 目录 | 用途 |
| --- | --- |
| [danmcai/](danmcai/README.md) | danMCai `029`，默认出牌模型，也是评价和推荐模型 |
| [guanzero/](guanzero/README.md) | GuanZero `058`，使用最近 20 步公开出牌历史的实验模型 |
| [neural/](neural/) | 特征编码、候选出牌、两人残局求解及推理，`vendor/` 提供本地 ONNX Runtime Web |
| [clint/](clint/) | 可直接选用的 Clint 规则机器人，无需加载权重，也负责进贡、还贡、异常和超时处理 |

## 来源

权重取自 [guandanai 的模型发布](https://github.com/stevensun1005/guandanai/releases)，发布编号、训练版本及 SHA-256 记录在 [models.json](models.json)。
浏览器端的推理与评分代码移植自 guandanai，已对照提交 `a1f5348` 下的 [出牌逻辑](https://github.com/stevensun1005/guandanai/tree/a1f53484a8901121bfb1620c7d772e1a011c3e2c/web/src/ai) 和 [评价逻辑](https://github.com/stevensun1005/guandanai/blob/a1f53484a8901121bfb1620c7d772e1a011c3e2c/web/src/coach/evaluation.mjs) 核对。

## 工作方式

[neural-bot.js](neural/neural-bot.js) 只根据本座位手牌和公开信息决策。能一手出完时直接出完，只有一种合法出法时直接采用，否则比较候选出法的模型分数。
如果只剩分属两队的两人有牌，且合计不超过 24 张，电脑可从公开出牌和自己的手牌推算对手余牌，尝试找出必胜走法。

[出牌评价](../web/src/coach/coach.js) 调用 `NeuralBot.rate`，用 danMCai 为玩家的合法出法打分。Top 5 按模型分数推荐出牌方案，`relativeRating` 将分数换算为 0–100% 的相对评价。

## 更新模型

1. 从 guandanai 的 Release 获取权重，在对应目录中替换 `.onnx` 文件，核对各模型说明中的输入和输出格式。
2. 更新 [models.json](models.json) 中的 `guandanaiId`、`path`、`file`、`sha256`、`bytes`、`label`、`config` 和 `source`，同步更新模型说明。
3. 在仓库根目录运行 `python3 web/build.py` 校验权重并生成页面。运行 `python3 -m http.server 8000` 后打开 [本地牌桌](http://localhost:8000/)，分别验证两个模型及出牌评价。
