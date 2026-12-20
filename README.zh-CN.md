# DeskHarbor · 摸鱼小镇

**你在工作，小镇在长大。** 把一座像素港口放到屏幕角落。敲键盘、移动鼠标，码头旁就会开出一家咖啡馆。活跃满 100 秒，第一班沿海电车进站。下班时可以把一天的变化导出成 12 秒 GIF。

[**在线玩一下**](https://twentyseven1114.github.io/deskharbor/#zh) · [**下载 Windows 版**](https://github.com/TwentySeven1114/deskharbor/releases/latest/download/DeskHarbor-Windows-x64.zip) · [下载离线网页](https://github.com/TwentySeven1114/deskharbor/releases/latest/download/DeskHarbor.html) · [English](README.md)

<a href="https://twentyseven1114.github.io/deskharbor/#zh"><img width="800" alt="从海边小屋到夜间灯会，游戏内示例日导出的真实动图" src="docs/replay.gif"></a>

上方是内置示例日实际导出的回放。小屋、电车、渡船、灯塔和烟花都由代码绘制。

## 在桌面养一座小镇

1. 解压 [Windows 压缩包](https://github.com/TwentySeven1114/deskharbor/releases/latest/download/DeskHarbor-Windows-x64.zip)，保留文件夹中的 DLL，双击 `DeskHarbor.exe`。
2. 拖动小镇放到屏幕角落。右上角可以暂停统计、置顶、展开面板、隐藏到系统托盘或退出。双击托盘图标即可恢复。
3. 正常办公、画画、写代码。想看看今天的进度，展开面板，拖动时间轴，点「导出 GIF」。

![桌面版小窗实拍，使用隔离的测试进度](docs/desktop.png)

需要 Windows 10/11 x64、.NET Framework 4.8 和 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)。应用免安装，无需注册。当前版本没有代码签名，Windows 可能提示发布者未知。运行前可以核对发布页的 SHA-256 校验值并检查源码。

**手机、Mac 和 Linux** 可以直接玩[网页版](https://twentyseven1114.github.io/deskharbor/#zh)。启动时展示模拟的示例日，点「开始建我的小镇」后才会统计本页操作。跨应用感知活动和桌面置顶小窗目前只在 Windows 提供。离线 HTML 的本地存储行为取决于浏览器。

## 今天会建成什么？

| 累计活跃时间 | 港口变化 |
| --- | --- |
| 10 秒 | 码头咖啡馆开门 |
| 45 秒、100 秒 | 车站建成，电车通车 |
| 3 分半、6 分钟、10 分钟 | 面包房、风车、集市 |
| 15、24、35 分钟 | 书店、山间小屋、灯塔 |
| 50、70、90 分钟 | 渡船、大钟楼、灯会 |

光照跟随本地时间，傍晚亮灯。每天零点换一座新镇，之前的港口可以在日期菜单中回看。

**码头的橘猫可以互动。** 点它一次抛竿，出现咬钩提示后再点一次收竿。共有 6 种鱼获，跨天保留。钓鱼不影响建设进度。

![中文回放面板与建设进度](docs/dashboard-zh.png)

## 它会看到我输入的内容吗？

Windows 版每秒检查一次[当前会话最近输入的时间](https://learn.microsoft.com/zh-cn/windows/win32/api/winuser/nf-winuser-getlastinputinfo)。时间发生变化且输入足够近，就累计一秒。同一秒内敲十次键也只计一次。应用不读取按键内容、剪贴板、窗口标题、代码或桌面画面。

这是近似活动统计。看书、思考、开会或等编译时，如果没有输入，小镇会休息。隐藏到托盘会继续统计，可以手动暂停或退出。

- 按分钟保存活跃秒数，最多保留 30 个有记录的日期，另外保存鱼获和设置。Windows 版数据在 `%LOCALAPPDATA%\DeskHarbor`，网页版使用浏览器本地存储。
- 展开面板，点「玩法 → 清除本地活动和鱼获」可删除进度。
- 绘制和 GIF 导出均在本机完成。回放按分钟数据推算进度，包含本地时间和大致活动节奏，分享前请确认。

## 开发

使用 Node.js 22 或更新版本，在项目目录运行 `npm ci`、`npm run build`、`npm test`。Windows 上再用 PowerShell 运行 `./windows/build.ps1` 生成桌面压缩包。

[测试记录](docs/testing.md) · [像素绘制源码](src/world.js) · [桌面程序源码](windows/DeskHarbor.cs) · [MIT 许可证](LICENSE)
