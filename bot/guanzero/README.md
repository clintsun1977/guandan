# GuanZero 058

这是 guandanai 的实验模型，尚未通过独立留出验收。`history` 输入取自最近 20 步公开出牌记录。

`guanzero-adp-io48-1436184.onnx` 来自 guandanai 的 [`web-model-058`](https://github.com/stevensun1005/guandanai/releases/tag/web-model-058)，原文件名为 `bot-058.onnx`。

| 项目 | 值 |
| --- | --- |
| 训练任务 | `guanzero-adp-io48` |
| 版本 | `model-000001436184` |
| 步数 | 1,436,184 |
| SHA-256 | `e8ac32731f8f78883d432dd0b3a4aa33584e4cbe774df3eef944f53ee3111f47` |
| 大小 | 6,346,014 字节 |
| 输入 | `state [1,513]`、`actions [N,54]`、`history [1,5,216]` |
| 输出 | `values [N,1]` |

详见 [guandanai 模型清单](https://github.com/stevensun1005/guandanai/blob/a1f53484a8901121bfb1620c7d772e1a011c3e2c/web/src/ai/model-catalog.json) 和 [本项目的机器人说明](../README.md)。
