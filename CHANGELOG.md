# 更新记录 / Changelog

## 0.5.6 · 2026-12-02

- SQL 编辑区支持拖动、方向键调整高度，本机保存高度，双击分隔条恢复默认。
- 执行 SQL 预览支持折叠和纵向调整；新增最大化、还原窗口及侧栏显隐。
- 小屏主区域支持滚动，按钮自动换行，表格保留可读高度。
- 修复布局设置恢复时的初始化顺序，避免过早点击入口漏掉连接检查。
- 验证：24 项单元测试；扩展查询、批次、模板、函数确认和布局浏览器测试通过。布局覆盖 1366×768、1280×720、1024×600、800×600、640×480。本地模拟验证，未连接生产库。

Adjustable and locally persisted SQL editor height, collapsible/resizable SQL preview, maximize/restore and sidebar controls. Small screens scroll instead of clipping results. Initialization installs handlers before restoring layout settings. Validated with 24 unit tests and local browser suites; no production database validation.

## 0.5.5 · 2026-12-02

函数提醒改为工作台内手动继续或取消；可选择自动确认，默认关闭，仅对当前工作台提交且唯一识别的函数提醒生效。

Optional function-reminder handling, with manual continuation/cancellation by default and guarded local opt-in automation.

## 0.5.4 · 2026-12-01

关闭查询完成后的自动下载；保留手动复制、下载本批结果、JSON 和可选 Codex 导出。批次失败后仍可导出先前成功结果。

Removed automatic downloads while retaining manual copy/download, partial-batch exports and optional Codex exports.

## 安装与升级 / Installation and upgrade

1. 下载 Release 附件中的安装 ZIP，完整解压。
2. Edge 打开 edge://extensions；Chrome 打开 chrome://extensions；360 使用极速模式的扩展管理页。
3. 开启开发者模式，加载 extension 文件夹；升级前保存现有结果，重新加载扩展后刷新 CDAS。
4. 在原平台选择数据库并登录，再打开工作台。查询仍走原平台会话和授权。

Extract the installation ZIP, load the extension directory in a Chromium browser, save results before upgrading, reload the extension and refresh CDAS. Queries continue through the existing platform session and authorization.

私有仓库仅对获授权账号可见；下载链接不授予额外权限。Private repository downloads require existing repository access.