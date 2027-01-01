# danMCai 029

这是本项目的默认模型。出牌评价和 Top 5 也固定使用该模型。

`danmcai-v000061013.onnx` 来自 guandanai 的 [`web-model-029`](https://github.com/stevensun1005/guandanai/releases/tag/web-model-029)，原文件名为 `bot-029.onnx`。

| 项目 | 值 |
| --- | --- |
| 训练任务 | `overnight017-20261112` |
| 版本 | `v000061013` |
| 步数 | 61,013 |
| SHA-256 | `4f5d8ef453f9627d73130ffccf320b49fff0a77dbed1bf390032a5e66f849768` |
| 大小 | 5,368,650 字节 |
| 输入 | `state [1,513]`、`actions [N,54]` |
| 输出 | `values [N,1]` |

详见 [guandanai 模型清单](https://github.com/stevensun1005/guandanai/blob/a1f53484a8901121bfb1620c7d772e1a011c3e2c/web/src/ai/model-catalog.json) 和 [本项目的机器人说明](../README.md)。
