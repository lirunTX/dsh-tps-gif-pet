# 大肥鱼 · TPS 变速桌宠（dsh-tps-gif-pet）

[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)

![大肥鱼 TPS 变速桌宠封面](docs/cover_16x9.png)

DSH 插件：输入框旁边的透明小鱼挂件。实时读取流式正文的每秒输出速度（TPS），尾巴摇动快慢跟着变；带四相形态、左键 360° 互动、右键控制室、左右吸附与跨中线镜像翻转。

- 版本：v0.2.7
- 运行环境：DeepSeek Harness（Web / Desktop）
- 外部依赖：无（零 npm 依赖，纯本地，不联网）
- 开源协议：MIT

## 快速安装（npm 发布后）

```bash
dsh plugin --profile desktop add dsh-tps-gif-pet
```

或直接从 GitHub 安装：

```bash
dsh plugin --profile desktop add github:lirunTX/dsh-tps-gif-pet
```

装完重启 DSH。也可以下载 Release 里的 zip，解压后双击 `安装.cmd`（见下方「安装（给下载了压缩包的人）」）。

## 特点

1. **实时 TPS 联动**
   - 监听 DSH 的流式正文容器（`[data-streaming]`），每 0.2s 采样一次，把新增文字换算成 tok/s。
   - 尾巴帧速度按摇尾倍率实时变化：空闲 0.35×，最快 6.6×。
   - 实时 TPS 为客户端流式估算，用于驱动动画与显示，不是服务端计费 token 统计；页面结构变化时有 DOM 变更兜底。

2. **四相形态（按摇尾倍率与运行状态）**
   - **待机**：灰色气泡，文字「待机」；只在任务真正结束/完全空闲时出现。
   - **白色**：工作第一档，气泡白底深字；任务进行中即使 0 tok/s 也保持白色，不误回待机。
   - **蓝色**：摇尾倍率约 2.5× 起，气泡深蓝，鱼身与气泡亮起环境光。
   - **橙色**：摇尾倍率约 5.0× 起，气泡橙色，尾巴多帧残影 + 小火星。
   - 工作态由 DSH 运行标记（`[data-chat-running]:not([data-holding])`，辅以 `[data-streaming]`）判断；结束信号到达后才回待机。
   - 形态门槛可在控制室分别调整：待机≤ / 白→蓝 / 蓝→橙。

3. **左键互动**
   - 单击小鱼或上方白底气泡：整只 360° 旋转 + 缩放弹跳。
   - 互动台词显示在鱼上方的**独立白底聊天气泡**，内置 20 条鲸鲸梗/大肥鱼梗（如「哦鲸鲸...」「我是吃白饭的蓝色大肥鱼！」「DeepSleep...」）。
   - 连点保护：最多排队一次下一圈，两圈之间留 90ms；不会把回调越堆越多、卡住页面。

4. **右键控制室**
   - 形态强制：自动 / 待机 / 白 / 蓝 / 橙。
   - 阈值：待机≤、白→蓝、蓝→橙（摇尾倍率）。
   - 外观：环境光、残影强度、**放大（56–280px）**、**白气泡大小（60–220%）**。
   - 行为：吸附（自动/左/右）、跨中线镜像开关、恢复默认。
   - 所有配置写入 `localStorage`，重载后保留。

5. **贴边吸附 · 跨线翻转**
   - 拖动小鱼换边，松手吸附到输入框左/右侧（空间不足贴窗口边）。
   - 拖动越过窗口垂直中线立即水平镜像；支持保留垂直偏移。
   - 鼠标停在鱼上按 `Ctrl + 滚轮` 可快速缩放。

6. **清晰度与性能**
   - 使用 512×480 逐帧精灵，以 512×480 画布重采样显示，放大不糊。
   - 单 `requestAnimationFrame` 循环；残影/发光用 Canvas + CSS 滤镜；残影与火星仅橙色档开启。
   - 无后台进程、无外部服务；跟随 DSH 插件加载。

7. **DSH 原生插件结构**
   - `package.json` 声明 `dsh.bundle.patch` → `cordis.patch.yml` → 插件 `lib/index.js`。
   - `lib/index.js` 注册 Web 资源路由与脚本注入；`lib/widget.js` 为独立客户端脚本，不改 DSH 源码。
   - 资源：`assets/spritesheet.png`（12 帧高清精灵）、`assets/xiaoyu.gif`。

## 安装（给下载了压缩包的人）

1. 解压压缩包，得到 `dsh-tps-gif-pet` 文件夹（放在 D 盘更稳，如 `D:\dsh-plugins\dsh-tps-gif-pet`）。
2. **完全退出 DeepSeek Harness**（托盘图标右键退出）。
3. 双击文件夹里的 `安装.cmd`（或运行 `install.ps1`）：脚本会把插件复制到 `%USERPROFILE%\.dsh\plugins\dsh-tps-gif-pet`，并自动给本机已初始化的 DSH `desktop` / `web` profile 写入依赖和 `dsh.profile.bundles`、建好 `node_modules` 链接。
4. 重新打开 DeepSeek Harness，输入框旁出现蓝色小鱼即安装成功。

手动安装（等价做法）：把 `dsh-tps-gif-pet` 文件夹放到任意英文路径；在对应 `~/.dsh/profiles/<profile>/package.json`：
- `dependencies` 添加 `"dsh-tps-gif-pet": "link:<插件目录>"`；
- `dsh.profile.bundles` 数组添加 `"dsh-tps-gif-pet"`；
- `node_modules\dsh-tps-gif-pet` 指向插件目录（或用 `dsh plugin --profile <profile> add "link:<插件目录>"` 让 pnpm 安装）。
卸载时移除上述依赖、bundles 项和文件夹即可。

## 使用

- **左键** 小鱼/气泡：旋转互动 + 随机鲸鲸梗；拖动小鱼：换边吸附、跨中线镜像。
- **右键** 小鱼/气泡：开关控制室。
- **Ctrl + 滚轮**（悬停小鱼）：快速缩放。
- 控制室「恢复默认」可回到默认阈值与外观。

## 配置项（localStorage: `dsh-tps-gif-pet.config.v2`）

```json
{
  "mode": "auto",
  "idleMax": 0.8,
  "blueMin": 2.5,
  "hotMin": 5.0,
  "size": 116,
  "speechScale": 1.0,
  "side": "auto",
  "offsetY": 0,
  "autoFlip": true,
  "glow": 0.85,
  "ghost": 0.65
}
```

## 文件

```
dsh-tps-gif-pet/
├─ package.json
├─ cordis.patch.yml
├─ README.md
├─ assets/
│  ├─ manifest.json
│  ├─ spritesheet.png
│  └─ xiaoyu.gif
└─ lib/
   ├─ index.js
   └─ widget.js
```

## 说明

- 实时 TPS 是流式正文的估算值（中文约 1 token/字，英文/符号约 4 字符/token），与输入框下方会话平均 TPS 不是同一统计口径。
- 形态切换有一档一档的最小展示时间（白约 0.42s、蓝约 0.34s），确保「白→蓝→橙」依序可见；工作结束则直接回待机。
- 不修改 DSH 源码；页面结构大变时如运行标记失效，会退回检测 `[data-streaming]` 或 DOM 文字增长。
