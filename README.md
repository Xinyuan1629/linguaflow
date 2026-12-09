# LinguaFlow · B 站原声字幕与复听

LinguaFlow 是一个 Chrome 扩展与本地语音识别服务。它获取获准使用的 B 站视频独立音轨，在本机生成**与原声相同语言的字幕**，逐批显示到网页浮窗中；点击字幕时间戳即可跳回原句复听。

目前是可运行的概念验证项目（PoC）。支持可选 AI 逐句翻译，但不承诺实时听写：音轨先完整获取、解码，再进行识别，第一批字幕仍可能等待数十秒。分批显示意味着无需等全部识别完成即可开始复听。

## 当前能做什么

| 功能 | 实际行为与边界 |
|---|---|
| 在 B 站生成字幕 | 支持普通 BV 视频页；需要可用且获准获取的独立音轨，不支持无独立音轨时回退下载视频 |
| 选择原声语言 | 默认自动识别，也可指定中文、英语、意大利语、日语、韩语、法语、德语、西班牙语或葡萄牙语；不是选择翻译目标语言 |
| 分批显示与复听 | 已识别的字幕显示到网页浮窗，点击秒数跳转；关闭侧栏后台继续，重新打开同一标签页和分集可恢复进度；仅点击取消才请求停止 |
| 按分集使用 | 分集来自页面 URL 的 `p` 参数；切集后重新点击生成 |
| 复用字幕 | Chrome 本地按 BV 号、分集、原声语言选项缓存成功生成的字幕 7 天；有效缓存命中时无需本地服务 |
| AI 优化与翻译 | 可选 ChatGPT 授权或 OpenAI API，结合标题、简介和字幕纠错；逐句译文共享原时间戳，支持预览和恢复原文 |
| 导出 | 浮窗导出已加载的 TXT / SRT；应用翻译后导出双语 |
| 本地识别 | 音频不上传到云端识别服务；获取音轨、首次下载模型权重仍需联网 |

网页浮窗会随页面刷新消失；再次点击生成可恢复有效缓存。缓存的是字幕，不是音频，重复打开不会延长有效期。直播、DRM、多播放器及 iframe 场景不在当前验证范围内。

## 推荐：轻量下载包

[下载轻量版 ZIP（约 38 KB）](https://raw.githubusercontent.com/Xinyuan1629/linguaflow/main/dist/LinguaFlow-Lite.zip)，完整解压到准备长期保留的位置。Mac 双击 `LinguaFlow.command`，Windows 双击 `LinguaFlow.bat`。首次准备环境时请保留窗口。欢迎页打开后，按页面提示在 Chrome 中加载同目录的 `extension` 文件夹。

启动器优先复用个人目录下的 LinguaFlow 环境，也可识别当前项目里的 .venv、完整包内的 runtime 或启动时选中的 Python 环境。缺少依赖时，会使用个人目录下的 `.linguaflow/env`；缺少合适的 Python 时会联网获取运行时。首次识别的模型单独下载。升级时先停止旧服务，再把新包解压到原位置，双击启动并在 Chrome 扩展管理页重新加载。已有模型和共享环境可以继续使用。

维护者运行 `python packaging/build_lite.py` 可生成双平台轻量包。

## 完整免 Python 下载包

拿到对应系统的 LinguaFlow ZIP 后，先完整解压到准备长期保留的位置。macOS 双击 LinguaFlow.command，Windows 双击 LinguaFlow.vbs。欢迎页打开后可关闭，服务在后台运行。在 Chrome 的扩展管理页启用开发者模式，点击「加载已解压的扩展程序」，选择下载包里的 extension 文件夹。首次识别仍需联网下载模型。

维护者在目标系统安装 uv 后运行 `python packaging/build.py`，生成的本机平台 ZIP 位于 dist/。GitHub 的「Download ZIP」下载的是源码。

## 从源码安装并启动

需要桌面 Chrome 116+。首次先从 [Python 官网](https://www.python.org/downloads/) 安装 Python 3.12，使用图形安装器即可。

1. 下载本仓库 ZIP 并**完整解压**。
2. macOS 双击 `Start-LinguaFlow.command`；Windows 双击 `Start-LinguaFlow.bat`。
3. 首次自动创建环境、安装依赖；成功后自动打开「LinguaFlow 已就绪」页面。
4. 保留启动窗口，再按下面步骤加载 Chrome 扩展。以后使用只需双击同一个启动文件，不用输入任何命令。

启动器会打开终端/命令窗口显示进度，但不需要手动输入命令。需要联网安装依赖和首次下载识别模型。服务绑定本机 127.0.0.1；重复双击会打开已有服务页面，不重复启动。关闭启动窗口会停止服务和正在进行的任务。

若 macOS 不允许执行下载的启动文件，请按系统提供的安全提示处理；本项目尚未提供签名、公证的安装包。Windows 与 macOS 的完整首次安装体验仍需在目标系统验收。Linux 用户可运行 `python3 launcher.py`。

1. 在 Chrome 打开 `chrome://extensions`，启用开发者模式，加载本项目的 `extension/` 文件夹。已安装时点击重新加载。
2. 打开获准获取音轨的普通 B 站视频页，选好分集，播放一下。
3. 点击工具栏的 LinguaFlow 图标，选择原声语言，再点“为当前 B 站视频生成字幕”。
4. 第一批字幕出现后，就可以点击网页浮窗中的秒数复听；后续字幕会继续追加。

详细图标操作、缓存说明与故障排查见 [插件使用指南](插件使用指南.md)。仅处理自己拥有或已获授权、且平台允许以此方式获取的音轨。

### 也可以使用终端启动

双击和命令行两种方式都保留，任选一种即可。先在终端进入解压后的项目目录（包含 `service.py` 的文件夹）。

**自动配置环境并启动：** macOS / Linux 运行 `python3 launcher.py`；Windows 运行 `py -3 launcher.py`。它与双击启动使用同一个启动器。

**手动安装与启动（macOS / Linux）：**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn service:app --host 127.0.0.1 --port 8765 --no-access-log
```

**手动安装与启动（Windows PowerShell）：**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn service:app --host 127.0.0.1 --port 8765 --no-access-log
```

以后启动只需运行对应的最后一行；更新依赖时再运行安装命令。无需激活虚拟环境。启动后可打开 <http://127.0.0.1:8765> 检查服务，保留终端窗口，按 `Ctrl+C` 停止。不要与双击启动的服务同时占用 8765 端口。

## 技术路线与数据去向

```text
Chrome 侧栏：读取 BV 号、分集和语言，检查字幕缓存
  → 本机 FastAPI：调用 yt-dlp 获取独立音轨
  → PyAV：解码为 16 kHz 单声道样本，清除临时音轨文件
  → faster-whisper / CTranslate2：本机识别，生成词级时间戳
  → 服务按标点整理字幕，通过进度接口增量返回
  → 侧栏每秒轮询，将字幕注入网页浮窗
  → 点击时间戳设置 video.currentTime；完成后缓存字幕
```

这里使用的是独立音轨转写，不是捕获扬声器声音。报告中关于 `tabCapture`、AudioWorklet 的记录属于早期实验，不是当前扩展主流程。

B 站入口的临时音轨文件在解码后删除，解码样本在本机内存中用于识别；字幕写入 Chrome 本地存储。可选 AI 功能会把字幕、标题、简介和用户补充背景发送到 OpenAI，音频仍留在本机。

默认模型为 `small`，使用 CPU / int8；B 站入口采用 beam size 1。模型可以通过启动服务时的环境变量设置：

```sh
MODEL=medium .venv/bin/python -m uvicorn service:app --host 127.0.0.1 --port 8765 --no-access-log
```

`MODEL` 也可指定完整的本地 CTranslate2 模型目录。`DEVICE` 和 `PRECISION` 控制运行设备与精度；当前报告主要验证 CPU / int8，未验证本项目 GPU 部署。

## 精简公开版

本仓库包含完整主流程所需的 Chrome 扩展和本地服务。首次使用必须按上面的步骤启动服务；扩展不能独立完成音轨识别。

| 文件 | 用途 |
|---|---|
| `extension/` | 侧栏、缓存、字幕浮窗、复听、优化翻译交互和导出 |
| `service.py` | 音轨获取、本机识别、后台任务与取消 |
| `ai_service.py` | ChatGPT 授权、API 接入、字幕优化与翻译 |
| `transcribe_file.py` | 音频解码 |
| `requirements.txt` | 服务依赖 |

公开版不包含旧下载后本地播放方案、实验分段算法、测试媒体、基准数据、开发脚本或私有仓库历史。

## 状态与限制

实验性项目，尚未发布到 Chrome Web Store。识别和翻译可能有误，建议结合原声核对。取消在处理步骤边界生效，不能保证立即终止模型计算。AI 优化结果与译文目前仅用于侧栏会话，请及时导出。ChatGPT 授权的可用性取决于账户；也可使用 API。

从不同本地路径加载扩展可能生成不同扩展 ID，已有版本缓存不会自动迁移。仅处理自己拥有或获准获取的媒体。

允许个人学习、研究及非商业使用。
