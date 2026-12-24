# 更新记录 / Changelog

## 0.5.11 · 2026-12-24

- Excel按钮直接生成原生.xlsx，使用标准OOXML/ZIP工作簿，单元格明确为文本。
- 新增“下载CSV”“下载TXT”按钮，UTF-8 BOM编码；TXT含表头，以制表符分隔。
- XLSX保留长编号、前导零和公式样式原文；CSV/TXT对公式前缀添加单引号保护，CSV用Excel直接打开时仍可能自动转换数字和日期。
- 独立openpyxl读取、ZIP完整性、字符往返及三个实际浏览器下载按钮验证通过。未在桌面Excel/WPS实机打开验证。

Native .xlsx exports use an OOXML/ZIP workbook with explicit text cells. Add UTF-8 BOM CSV and tab-delimited TXT downloads. Validated with independent openpyxl, ZIP integrity, value round-trips and all three browser download buttons. Desktop Excel/WPS opening has not been verified.

## 0.5.10 · 2026-12-24

- Excel导出由HTML伪装的.xls改为真实SpreadsheetML .xml，文件内容与后缀一致。
- 单元格明确按字符串保存，保留长编号、前导零和公式样式文本；超限或非法XML字符提示使用JSON，避免静默丢失。
- 25项单元测试及实际浏览器下载/XML解析/字符往返测试通过。未在桌面Excel/WPS实机打开验证。

Replace HTML disguised as .xls with real SpreadsheetML .xml. Explicit String cells preserve identifiers and formula-like text. Reject invalid/oversized XML data with a JSON recommendation. Validated with 25 unit tests and browser download/XML round-trip checks; desktop Excel/WPS opening has not been verified.

## 0.5.9 · 2026-12-14

- 修复第一条响应先返回、函数提醒尚未关闭时第二条被误拦截的问题。
- 仅等待工作台已确认弹窗退出，最长5秒；不重复确认，保留已有弹窗、审批及SQL变化保护。
- 保留500条上限；本地延迟关闭弹窗复现与函数确认回归通过，未执行生产SQL。

Wait for an already-handled function reminder to finish closing before submitting the next statement (up to five seconds). Preserve confirmation guards, single-click handling and the 500-statement cap. Validated with delayed-dialog reproduction and local confirmation regressions; no production SQL execution.

## 0.5.8 · 2026-12-14

- 单批只读 SQL 上限由100条提高到500条，501条在执行前整批拒绝。
- 保持逐条执行、失败停止和整批独立结果导出；不改变生产账号权限或平台响应行数限制。
- 本地模拟验证500条全部执行及结果完整导出、501条拒绝。

Raise the read-only batch limit from 100 to 500; reject 501 before execution. Preserve sequential execution, stop-on-failure and complete batch exports. Platform permissions and response row limits are unchanged. Validated with local simulated boundary tests.

## 0.5.7 · 2026-12-11

- 修复原页面捕获导出误取其他批次；批量按钮显示范围和组数。
- 导出保留逐条 SQL、统计、完整响应与分页标记，缺失结果不标为完整。
- 兼容函数提醒“确 定 / 取 消”按钮，保留自动确认选项和原有保护。
- 本地验证六组独立结果复制/下载/Codex与页签隔离、带空格函数确认、24项单元测试、批次与五种尺寸布局。未连接生产库。

Fixed capture export scope and spaced function-dialog labels. Batch exports retain per-query SQL, statistics, responses and pagination evidence. Validated locally with six-result capture/workbench scenarios, clipboard/download/Codex exports, guarded function confirmation, 24 unit tests, batch and layout suites. No production validation.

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

仓库与安装包公开可下载，无需邀请。The repository and installation package are publicly available.
