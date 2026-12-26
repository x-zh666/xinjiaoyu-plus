# 新教育++ 更新源

本仓库仅为「新教育++」安卓客户端的自动更新源，应用本身非新教育官方作品。

- `version.json`：最新版本清单（versionCode / versionName / apkName / size / publishedAt / notes）
- `apk/`：对应版本的安装包

客户端启动时会读取 `version.json`（优先 jsDelivr，失败再试 raw.githubusercontent.com），若 `versionCode` 大于当前安装版本，则弹窗提示更新。

## 发布新版本

1. 修改 `app/build.gradle` 与 `app.js` 顶部的版本号（versionCode +1，versionName 同步）。
2. 打包 APK，重命名为 `xinjiaoyu-plus-v<版本>.apk` 上传到 `apk/`。
3. 更新 `version.json`（versionCode、versionName、apkName、size、publishedAt、notes），提交到 main 分支。
4. 如需立刻刷新 jsDelivr 缓存：访问 `https://purge.jsdelivr.net/gh/x-zh666/xinjiaoyu-plus@main/version.json`。
