# web：网页端

每个功能一个文件，放在 `src/` 下；主页面 [src/index.html](src/index.html) 只有页面结构，和按顺序列出的要加载的文件：

```text
//@include web/src/core/cards.js      ← 构建时这一行换成该文件的内容
```

运行 `python web/build.py` 把它们按顺序合成仓库根目录的 `index.html`（GitHub Pages 发布的页面）。
所有文件共用同一个作用域（和原来的单文件一样），**顺序有意义**：用到的常量要排在前面，新文件按功能插到合适的位置。

| 目录 | 内容 |
| --- | --- |
| `styles/` | 样式：基础布局、顶栏、牌堆、牌桌、手牌、牌面、弹层、大厅、庆祝动画、电脑宽屏、训练版 |
| `core/` | 规则：牌与花色（`cards.js`）、牌型判断与大小（`combinations.js`）、所有出法（`moves.js`） |
| `game/` | 牌局流程：状态（`state.js`）、整场（`match.js`）、每局（`round.js`）、洗切发牌（`dealing.js`）、进还贡（`tribute.js`）、轮转（`turns.js`）、计时（`clock.js`、`ticker.js`）、电脑选择与神经网络接入（`computer-players.js`）、出牌与结算（`play.js`）、事件（`events.js`）、下一局（`next-round.js`）、提示排序（`hint-order.js`） |
| `ui/` | 界面：牌面 HTML（`cards.js`）、桌面出牌区（`pile.js`）、整体刷新（`render.js`）、进贡信息、提示文字、手机布局、操作按钮位置、弹层（结算、暂停）、规则页（`rules.js`：左侧分类、顶部分页、每条规则配牌面示例）、牌背、观战、选项菜单、窗口尺寸与转屏 |
| `hand/` | 手牌：显示（`view.js`）、布局与成组区（`layout.js`）、各种排法的几何（`geometry.js`）、横式／竖式／手持（`views.js`）、同花顺（`straight-flush.js`）、提示（`hints.js`） |
| `input/` | 操作：出牌、过、提示、还贡、出牌需确认（`actions.js`）；点选、扫选、拖动、成组（`hand-input.js`） |
| `effects/`、`audio/` | 洗牌切牌和发牌动画、头游／胜负庆祝、接风；Web Audio 合成音效、播放普通话语音 |
| `lobby/` | 大厅：昵称（`lobby.js`）、规则与电脑选择、选级（`rules.js`）、单人／开房间／进房间（`modes.js`） |
| `training/` | 训练版：入口与牌桌、记牌器、出牌记录、单步与撤回、回看、文本导出导入 |
| `network/` | 联机：房间与版本（`connection.js`）、语音（`voice.js`）、房主（`host.js`）、掉线重连（`resume.js`）、加入者与观战（`guest.js`） |
| `coach/` | `coach.js` 使用 danMCai `029` 为选牌和上一手评分，并生成 Top 5 推荐 |
| `collection/` | 牌谱采集：记录两名以上真人的每一局（`record.js`），上传到 guandanai 的云端并在失败时重试（`upload.js`），中途关掉后在选级里点「继续上一把」接上同一把的编号（`match-link.js`） |
| `social/` | 表情：送礼物、表情、快捷语，联机经房主转发，电脑回礼（`emotes.js`，引用 guandanai） |
| `app/` | 启动：恢复热更新状态（`boot.js`）、主入口（`main.js`） |

节日装饰在 `styles/festive.css` 和 `effects/new-year.js`。每场第一局在洗牌时显示当期节日祝福，结局动画和结算卡也使用当期主题。无活动时，开局回到「2027，好牌常来」，打 A 通关时金色 2027 在烟花里逐字亮起。对局中连续点“掼蛋”七次，四家挂件或名牌一起弹跳并掉落金星。平安夜和圣诞节主题带有圣诞帽，切换到其他主题时自动摘下。新年表情在 `social/emotes.js`，包括全屏烟花、送红包时的全屏红包雨和画面中央的双杯碰杯动画。观众也可发送，房主按实际连接分配发送者身份并限流。

[节日限定](../docs/holidays.md)按多伦多日期切换。`effects/holiday-dates.js` 按当天、即将到来、刚过去的顺序排列活动，组内优先离今天最近的节日。`effects/holidays.js` 定义开局祝福、昵称装饰、限定表情与结算寄语，`effects/holiday-fx.js` 绘制预览和全屏动画。样式在 `styles/holidays.css`、`styles/holiday-fx.css` 和 `styles/holiday-frames.css`。腊月二十三至二十四共用一个小年活动，按首日和末日分别向前、向后延伸 7 天。`little` 和 `littlesouth` 两套主题的语音和表情沿用原编号。小年或同日多节时，房主在开场事件中附带轮换序号 `holidayOffset`，快照保留该序号，确保重连或观战时四家主题一致。新增主题时同步更新日期规则、主题表、`effects/holiday-pairs.js` 的南北与东西挂件、开局语音和 `tests/holiday-dates.cjs` 的基准日期。浏览器回归见 `tests/holidays.cjs` 和 `tests/spectator-emotes.cjs`。

`app/updates.js` 每分钟检查构建生成的 `version.json`。检测到更新后，等当前局结算动画完成，房主收到所有在座玩家和观众已保存的确认后才通知刷新。有人无法保存或 20 秒内没确认时推迟更新。单人模式同样等结算，训练模式不自动刷新。

`app/table-return.js` 只在计划更新时把恢复信息写进各自标签页的 `sessionStorage`，恢复成功后清除。房主按原房号恢复结算快照，玩家和观众用各自的凭据重连。原座位预留 60 秒，超时后交给电脑，玩家仍可回来。双方等级、打 A 次数、进贡顺序、规则和牌谱编号延续。重新点“下一局”后继续，已经通关或平局时点“再来一场”从 2 开始。已经打开的旧版页面尚未保存这些信息，首次更新无法自动回桌。

大厅提供 danMCai `029`（默认）和 GuanZero `058`。模型清单与推理代码见 [bot/](../bot/README.md)。浏览器从本站加载模型权重和 `bot/neural/vendor/` 中的 ONNX Runtime Web。Clint 规则负责进还贡、异常和超时处理。

## 普通话语音

默认祝福、60 条节日开局祝福和 10 条快捷语由 [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) 的 Serena 预设音色离线合成。浏览器只从本站加载 `audio/mandarin/<id>.mp3`。构建会核对预设编号并为每个文件生成缓存版本。普通构建和玩家设备都无需安装语音模型。

修改台词后可在 Apple Silicon 的 Python 3.11 虚拟环境中重录。下面以春节和「这把一定过 A」为例，省略最后两个编号可重录整套。试听确认发音和停顿后重新构建，浏览器测试需要 Chrome 和 Node 22 以上。

```sh
python -m pip install mlx-audio==0.6.13 imageio-ffmpeg==0.8.2
hf download mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-4bit --revision f35faf19b0cc2160865af64ecf0f22f83d335135 --local-dir "$HOME/.cache/guandan-tts"
python web/mandarin.py "$HOME/.cache/guandan-tts" spring p14
python web/build.py
node tests/mandarin.cjs
```
