# `_test` 测试目录说明

本目录放的是**不参与业务流程**的测试/诊断工具，用来验证
`SheetDemoForTable.html`（Sheet 表格页）在指定表（默认 `m_temp`）上能不能正常工作。

| 文件 | 作用 |
| --- | --- |
| `TestCaseRunner.html` | **网页版测试台**：打开就是全部用例一览，点按钮一键全跑，绿灯=通过 / 红灯=不通过 |
| `TestCaseRunner.css` | 测试台样式（独立，不依赖工程里其它 css） |
| `test-cases.js` | 用例定义（前端静态检查 + 接口/数据契约 + 可选写库用例） |
| `runner.js` | 执行引擎（顺序跑、单个失败不影响其它、汇总/复制结果） |
| `Test-Mtemp.ps1` | 可选：命令行版预检（直连数据库，检查表结构/主键/样例数据/类型兼容） |
| `web.config` | 禁止 IIS 下发 `.ps1/.sql/.md`（`Test-Mtemp.ps1` 里含数据库口令） |

---

## 一、怎么用（网页版）

1. 用 IIS / Visual Studio 把本工程（`CmsdnSheetWebS`）跑成站点，不要双击 html 用 `file://` 打开
   （`file://` 下浏览器禁止 `fetch` 读本地文件，静态用例会全部"跳过"）。
2. 浏览器打开：

   ```
   http://<你的站点>/_test/TestCaseRunner.html
   ```

3. 顶部三个参数按需改：

   | 参数 | 默认值 | 说明 |
   | --- | --- | --- |
   | asmx 基址 | `../WebService_MsSqlserver.asmx` | 被测服务（不是本工程里的文件，需要与站点同目录可访问） |
   | DbKey | `sapfront_if_cooperation_39` | 与服务端连接键一致（其它页面里写死的就是这个值） |
   | 表名 | `m_temp` | 要验证的目标表 |

4. 点 **▶ 运行全部用例**：逐条跑，右侧状态实时变绿/变红，顶部大灯总览。
   只想验证前端代码（比如刚改完 `Sheet` / `SheetDemoForTable.js`，asmx 还没起）就点
   **只跑前端静态检查**：不访问后端，S01~S29 全部只读工程里的文件（S28/S29 就是滚动加载 A15 的回归闸门）。
5. 需要的话点 **复制结果 JSON**，把整份报告贴进工单/聊天。

> 写库用例（A16/A17）默认不跑：只有勾选「包含写库用例」才会执行，
> 而且执行的是**幂等 UPDATE（把原值写回原值）**，不会改变数据；A17 还会再确认一次总行数没变。

---

## 二、用例一览（共 46 条）

### 1. 前端静态检查（`kind = static`，29 条，不需要后端）

这些用例直接用 `fetch` 读工程里的真实文件做断言，对应《SheetDemoForTable_优化点.md》里的条目；
**修好了就自动变绿**，可以当"回归闸门"用。

| 编号 | 用例 | 什么情况会红灯 | 对应优化点 |
| --- | --- | --- | --- |
| S01 | HTML 必需 id 全部存在 | 少 `#loading`、`#sheetTable`、`#page_number` 等 25 个 id 之一 | 维护注意项 |
| S02 | `#loading` 默认应隐藏 | `SheetDemoForTable.css` 里 `display:none` 仍被注释、或 `min-height:1000px` | E3 |
| S03 | lang / viewport / 无内联 onclick | 缺 `lang`、缺 viewport、按钮上仍写 `onclick=` | E1 / E8 |
| S04 | `#debugDiv` 不应残留占位文字 | 里面还是 `fffaaaa…` | E6 |
| S05 | `validateValue` 可抽出并实例化 | 函数被重命名/移走（S06~S09 会连挂） | A2 |
| S06 | 白名单类型的合法值应 `true` | int/decimal/varchar/datetime/bit 的正常值被判非法 | A2 |
| S07 | 未支持类型不应 `throw` | `bigint`/`date`/`datetime2`/`money`/`uniqueidentifier` 等直接抛异常 | **A2** |
| S08 | `bit` 传布尔值不应 TypeError | `value.toLowerCase()` 对 `true/false/1/0` 崩溃 | A2 |
| S09 | `char/nchar` 不应写死长度=1 | `char(5)`、`nchar(20)` 列用户永远填不进去 | A2 |
| S10 | `document.keydown` 只绑一次 | 构造里又出现实例级 keydown 绑定、`keydown.__sheet` 不是 1 处、或缺 `Sheet._active = this` | **A5** |
| S11 | 不应到处 `alert/confirm` | 计数 > 0（提示不可统一、阻塞脚本） | E4 |
| S12 | `MainParam` 不应顶层执行 | 顶层仍在跑 `sessionStorage`/`MainParamInit()`/`SheetInit()`；或缺 `#sheetTable` 守卫、`JSON.parse` 容错、写缓存前的 `Array.isArray` 判断 | **A1** |
| S13 | 静态资源应带版本号 | `<script src>`/`<link href>` 没有 `?ver=` | B10 |
| S14 | jQuery UI 是否真被用到 | 引了 `jquery-ui.js/.css` 但自有代码 0 处组件调用 | B7 |
| S15 | 列显示名字典无重复键 | `TableInfo.js` 里同一个列名出现两次 | D5 |
| S16 | `renderHeader` 会先删旧的 `<colgroup>` | 新建 `colgroup` 前没有 `querySelectorAll('colgroup')` + 移除（翻页 N 次挂 N 个） | **A4** |
| S17 | `#sheetTable` 的 `mouseleave` 只绑一份 | 还在用 `$(...).mouseleave(handler)` 追加，或 `renderMs()` 里没有 `off("mouseleave.__sheet")` + `on(...)`（翻页 N 次叠 N 个 handler） | **A6** |
| S18 | 【更新】流程无论成败都要关 loading | `#btnUpd` 的处理里 `UpdateData(...)` 不在 `try` 中，或 `HideLoading()` 不在 `finally` 中（异常时遮罩永久不消失） | **A2** |
| S19 | `G_FixWhere` 支持对象/数组且切页签重设 | 没有 `normalizeFixWhere()`（缺 `Array.isArray` 或对象分支）、`G_FixWhere = normalizeFixWhere(...)` 少于 2 处（初始化 + 页签切换）、`BindData()` 仍直接按下标取 `G_FixWhere[i]` | **A3** |
| S20 | `BindMsData()` 用 `this.title_source` | 方法体里仍读全局 `arrTableInfo`，或不引用 `this.title_source`（列信息与 render 用的不是同一份） | **A7** |
| S21 | 单元格样式回填不再 `eval` | `Cmsdn_Sheet.js` 去注释后还有 `eval(`、缺 `SHEET_STYLE_WHITELIST`、或 `CreateTdEle()` 没调 `applySheetStyles(td, …)` | **A8** |
| S22 | Ctrl+C 的 `textToCopy` 先声明后用 | `writeText(textToCopy)` 用到的变量没有在调用点之前声明（`.then()` 里 ReferenceError → 复制成功却提示失败） | **A9** |
| S23 | 拖选结束位置写 `endC` | `tdMouseUp` 里仍是 `endR = c`（列号覆盖行号），或缺 `endR = r` / `endC = c` | **A13** |
| S24 | `SetAttr` / `SetStyle` 写对字段并判空 | 仍是 `["attr"] = { attr: { ["name"]: … } }` 或往不存在的 `["style"]` 里写；方法体里没有 `this.Cells(row, col)` + `if (!cell)` | **A14** |
| S25 | 导出列索引一致 + `#tblExcel` 收尾 | `OutputExcel()` 里没有 `colIdx`（表头/数据行各写各的）、或 `finally` 里没清空/隐藏 `#tblExcel` | **A10** |
| S26 | 计划按钮跳页签失败要关 loading | 仍是 `$("#m_chk_plan_gnfm_new…").click()`，或 `jumpToTab()` 里缺 `HideLoading()` / 不触发 `click()` | **A11** |
| S27 | `WebMethod` 不污染全局、不弹服务端原文 | 还有 `$.ajaxSetup(`；或 `error` 回调把 `responseText` 拼进 `alert`、缺 `console.error` | **A12** |
| S28 | 滚动加载：`RenderRow` / `AppendRows` / 占位行 | `Cmsdn_Sheet.js` 里没有带参的 `RenderRow(r,isBlankRow)`、`AppendRows()` 没写 `data_source.push(` 或没调 `RenderRow()`、`RenderRow()` 没把空白行记到 `blankRowElem`（追加后中间多一行空白、首行重复）、没有 `SetBottomSpacer()`（缺 `colSpan`/`height`）、或 `renderMs()` 仍按 `this.rowCount` 画满整页 | **A15** |
| S29 | 滚动加载：滚到底自动追加，条件与首次一致 | `SheetDemoForTable.js` 没有 `G_scrollLoad`（或没接到 `MainParam[i]`）、`BindData()` 没快照 `whereObjs`、`loadMoreRows()` 缺 `GetTableInfoAndData/AppendRows/whereObjs/sortStr/G_loadMoreRunning` 之一、`checkScrollLoad()` 不看 `bottomSpacer` 或没校验 `document.body.contains`、`bindScrollLoad()` 没有 `scroll.sheetLoad` 命名空间 | **A15** |

> S05~S09 不是"体检"而是**真单测**：把 `SheetDemoForTable.js` 里的 `validateValue`
> 源码整段抽出来 `new Function` 实例化再调用，测的就是页面跑的那份逻辑，不是复制品。

> S16 是 A4 的**回归闸门**：`Cmsdn_Sheet.js` 的 `renderHeader()` 每次执行都会新建 1 个
> `<colgroup>`，所以必须把 `Cmsdn_Sheet.js` 里该方法体整段抽出来做静态断言
> （`createElement('colgroup')` 之前必须出现 `querySelectorAll('colgroup')` 且随后有 `remove()`）。

> S17 是 A6 的**回归闸门**：`renderMs()` 每渲染一次都会跑，而它挂事件的 `#sheetTable` 是长期存在的
> 元素（只替换 `thead`/`tbody`），所以断言两件事 —— ① 文件里不再有 `$(...).mouseleave(handler)`
> 这种追加式绑定；② `renderMs()` 方法体里 `.off('mouseleave.__sheet')` 必须在
> `.on('mouseleave.__sheet', ...)` **之前**（先解绑再绑定 ⇒ 无论渲染多少次都只有 1 个 handler）。

> **S28/S29（优化点 A15，和接口用例 A15 无关）是"滚动加载"的回归闸门**：`Cmsdn_Sheet.js` 必须提供带参的
> `RenderRow(r, isBlankRow)` / `AppendRows(rowsData)` / `SetBottomSpacer(restRows)`，且 `renderMs()`
> 只通过 `RenderRow()` 画"已加载行 + 1 行空白行"、末尾调 `SetBottomSpacer()`（不再按 `this.rowCount`
> 画满整页）；`SheetDemoForTable.js` 必须有 `G_scrollLoad` 开关、`BindData()` 里的条件快照
> `G_lastWhereObjs = whereObjs.slice()`、以及 `loadMoreRows()` / `checkScrollLoad()` / `bindScrollLoad()`。
> S28/S29 基线是**绿**。

### 2. 接口 / 数据契约（`kind = api`，15 条，需要 asmx 可访问）

调用方式与页面完全一致：`POST {asmx}/方法名` + `Content-Type: application/json;charset=utf-8`，
参数名也照抄 `SheetDemoForTable.js` 里 `BindData()` 的那一版
（`DbKey / tableName / pageNumber / pageSize / whereObjs / sortStr`）。

| 编号 | 用例 | 什么情况会红灯 |
| --- | --- | --- |
| A01 | asmx 可访问（网络层） | 404 / 500 / 被 CORS 拦 / 响应不是 JSON（红灯后其余接口用例自动跳过） |
| A02 | `GetTableInfoAndData` 参数契约被接受 | 返回纯字符串 `"NG"`（异常被吞）或结构里没有 `Table0/Table1/Table2` |
| A03 | `Table0` 列信息非空 | 表不存在 / 当前登录没权限（页面会渲染成一张没有列的空表） |
| A04 | 列信息字段齐全 | 缺 `ColumnName`/`DataType`/`IsPrimaryKey`/`DataLength` |
| A05 | 表存在主键 | 没有 `IsPrimaryKey` 列 → `UpdRows` 无法定位行 |
| A06 | 表里每种 `DataType` 都不让 `validateValue` 抛异常 | 接口返回的类型里出现了会让 `validateValue` 抛异常的实现（A2 回归；清单外的类型现在走放行） |
| A07 | 字符串列都有可用的 `DataLength` | 字符串列缺 `DataLength`（页面字符长度校验被静默跳过，超长值一路怼到 DB） |
| A08 | `Table2[0].cnt` 是数字 | `Table2` 空数组或 `cnt` 非数字 → 页面页码显示 `NaN` |
| A09 | 单页行数不超过 `pageSize` | 请求 `pageSize=10` 却返回更多行（分页被忽略） |
| A10 | 数据行的键与列名一一对应 | 行里缺列 / 多出列 → 表头与单元格错位 |
| A11 | 第 1、2 页无重复行 | SQL `ORDER BY` 不稳定 → 翻页重复/漏数据 |
| A12 | `whereObjs` 过滤生效 | 过滤后仍返回不匹配的行（条件被忽略） |
| A13 | 非法过滤参数不泄露 SQL 异常 | 服务把 `SqlException`/`Incorrect syntax` 原文回传（既有注入面又泄露结构） |
| A14 | `pageSize=0` 表示"取全部" | 下拉框选 0 时返回行数与 `cnt` 不符（总数 > 500 时本用例自动跳过） |
| A15 | 宽表规模检查 | 列数 > 40：`列 × 30 行 × 8 个监听` ≈ 十万级监听器，翻页明显卡（B1） |

### 3. 写库用例（`kind = write`，2 条，需勾选才跑）

| 编号 | 用例 | 做什么 | 判定 |
| --- | --- | --- | --- |
| A16 | `UpdRows` 幂等更新 | 取第一行，`key` = 主键原值，`value` = **整行原值**，发一次 `UpdRows` | 返回 `"NG"` 或回读后（除 `ins_*/upd_*` 审计列）数据有变化 → 红灯 |
| A17 | 不存在的主键 | `key` 换成 `__NO_SUCH_KEY_<时间戳>`，再发一次 `UpdRows` | 总行数变化 → 红灯（说明后端把"定位不到"当成了新增/无条件更新） |

> A16 顺带验证了页面 `UpdateData()` 的一个坑：`rtv == "NG"` 时**什么都不提示**
> （只有非 NG 才 `alert("更新完了")`），用户会以为保存成功。

---

## 三、结果怎么看

* 顶部大灯：**绿** = 本次跑的全部通过（含跳过），**红** = 至少 1 条不通过。
* 每行左侧色条与状态胶囊：`PASS` 绿、`FAIL` 红、`SKIP` 灰（"详情"列会写清为什么跳过，比如"未勾选写库用例"、"总行数 ≤ 5 没有第 2 页"）。
* `耗时` 列只有接口用例有参考意义（本地文件读取常在 1~10ms）。
* 想看机器可读的结果：点 **复制结果 JSON**，结构是
  `{ summary: { total, pass, fail, skip, verdict: "GREEN"|"RED" }, cases: [ { id, group, name, expect, status, ms, detail } ] }`。

---

## 四、常见红灯原因与处置

| 现象 | 原因 | 处置 |
| --- | --- | --- |
| A01 红：`Failed to fetch` / `请求超时` | `asmx 基址` 写错，或 `WebService_MsSqlserver.asmx` 不在站点可访问路径 | 在浏览器里直接打开 `http://站点/WebService_MsSqlserver.asmx` 看是否出现服务说明页 |
| A01 红：HTTP 404 | 服务在别的虚拟目录 / 大小写不符 | 把「asmx 基址」改成正确相对路径（如 `../WebServices/WebService_MsSqlserver.asmx`） |
| A02/A03 红：`"NG"` / `Table0` 为空 | `DbKey` 在服务端没登记，或该库连不上、表不存在、没 SELECT 权限 | 换一个其它页面在用的 DbKey 试；核对表名大小写（SQL Server 不区分，但参数名区分） |
| A06 红 | `validateValue` 又被改回"未知类型 throw"（或新加的类型分支写错） | 按优化点 A2 的写法，`default` 一律放行；`UpdateData` 外层保留 `try/finally` |
| A07 红 | 字符串列的 `DataLength` 为 `null`/非数字 | 让 `GetTableInfoAndData` 回传 `CHARACTER_MAXIMUM_LENGTH`（字符数）；`0` 表示不限长度，属正常 |
| A11 红 | 后端分页 SQL 没有稳定 `ORDER BY` | 让后端按主键排序（工作表翻页必需） |
| A13 红 | 后端拼 SQL 且把异常原文回传 | 参数化查询 + 统一错误信息（安全项，优先级高） |
| S02/S03/S04/S11/S13/S14/S15 红 | 前端历史遗留问题（遮罩、内联事件、`alert` 遍地、资源没版本号、白打包 jQuery UI、字典重复） | 见《SheetDemoForTable_优化点.md》对应条目 |
| S10 红 | `document.keydown` 又变回"每实例绑一次"（A5 回归） | 用静态方法/模块级绑一次，构造函数里只留 `Sheet._active = this` |
| S16 红 | `renderHeader()` 新建 `colgroup` 前没删旧的（A4 回归） | 在 `Cmsdn_Sheet.js` 的 `renderHeader()` 里补 `querySelectorAll('colgroup')` + 逐个 `remove()` |
| S17 红 | `renderMs()` 里 `mouseleave` 又变回追加式绑定 / off-on 顺序反了（A6 回归） | 改回 `$(this.HtmlSheetTable).off('mouseleave.__sheet').on('mouseleave.__sheet', this.tbodyMouseleave)` |
| S18 红 | `#btnUpd` 的 `try/finally` 被改回去了（A2 回归） | 把 `UpdateData(...)` 放回 `try`，`HideLoading()` 放回 `finally` |
| S19 红 | `G_FixWhere` 归一化 / 页签重设被删掉了（A3 回归） | 恢复 `normalizeFixWhere()`，并在 `MainParamInit()` 与页签 click 里各赋值一次 |
| S20 红 | `BindMsData()` 又回去读全局 `arrTableInfo`（A7 回归） | 列名从 `this.title_source` 取，`length` 提到循环外 |
| S21 红 | 样式回填又用回 `eval`（A8 回归） | 只用 `applySheetStyles(td, cell.styles)` + `SHEET_STYLE_WHITELIST` 白名单 |
| S22 红 | Ctrl+C 的 `textToCopy` 变成"先用后声明"（A9 回归） | 先 `const textToCopy = arr.join('\r\n') + '\r\n';`，再 `writeText(textToCopy)` |
| S23 红 | `tdMouseUp` 又写成 `endR = c`（A13 回归） | 结束位置 = `endR = r` + `endC = c` |
| S24 红 | `SetAttr` / `SetStyle` 又写成写死键名 / 无判空（A14 回归） | 用 `this.Cells(row, col)` + `if (!cell) return;`，写 `cell.attrs[name]` / `cell.styles[name]` |
| S25 红 | 导出又按"表头过滤、数据行全列"各写一套（A10 回归） | 表头与数据行共用 `colIdx`，并在 `finally` 里 `$("#tblExcel").html("").hide()` |
| S26 红 | 计划按钮又直接 `$("#页签名").click()`（A11 回归） | 统一走 `jumpToTab()`：找不到页签先 `HideLoading()` 再提示 |
| S27 红 | `WebMethod` 又加回 `$.ajaxSetup` 或把 `responseText` 弹出来（A12 回归） | 完整信息只进 `console.error`，`alert` 只给状态码 + 方法名 |
| S28 红 | `Sheet` 的 `RenderRow`/`AppendRows`/`SetBottomSpacer` 被删或改名，`renderMs()` 又回到"按 rowCount 画满整页"（A15 回归） | 恢复"只画已加载行 + 1 行空白行 + 底部占位行"，追加走 `AppendRows()` |
| S29 红 | 滚动加载的监听/条件快照被删（A15 回归） | 恢复 `G_scrollLoad`、`G_lastWhereObjs = whereObjs.slice()`、`loadMoreRows()/checkScrollLoad()/bindScrollLoad()` |

### 当前代码的基线（第一次跑就是这么红，属正常）

按现在的 `SheetDemoForTable.html/.css/.js`、`Cmsdn_Sheet.js`、`TableInfo.js` 跑一遍，
**预期**是下面这些红，其余（S01、S05~S10、S12、S16~S29 及大部分 A 开头的接口用例）绿：

| 红 | 说明 |
| --- | --- |
| S02 | `#loading` 的 `display:none` 被注释掉 + `min-height:1000px` |
| S03 | `<html>` 无 `lang`、无 viewport、按钮上有内联 `onclick` |
| S04 | `#debugDiv` 里还留着 `fffaaaa…` 占位文字 |
| S11 | `alert/confirm` 计数 > 0 |
| S13 | `<script src>` / `<link href>` 大多没有 `?ver=` |
| S14 | 引了 `jquery-ui.js/.css`，自有代码 0 处组件调用 |
| S15 | `G_Column_Kanji_Name` 里 `temp_id`、`xingfan` 重复 |

**这些红灯就是待办清单**：把对应代码改好，再点一次【运行全部用例】，该行会自动变绿。
接口用例的红灯则取决于目标库/服务（见下表），不是代码问题。

> **S07/S08/S09/S18（A2）已修**：`SheetDemoForTable.js` 的 `validateValue()` 改成白名单式
> （字符串类只判类型、各种数值/日期/`bit`/`guid` 都有分支、`default` 一律放行不再 `throw`），
> 长度校验交给 `charLimitOf()` 按"字符数"判断，`#btnUpd` 的 `UpdateData()` 外面套了
> `try/catch/finally`（`HideLoading()` 必执行）。所以这四个用例基线是**绿**，留作 A2 回归闸门。

> **S12（A1）已修**：`MainParam` 的读取/写入全部下沉到 `$(document).ready` 回调里，
> 并加了 `#sheetTable` 入口守卫、`JSON.parse` 容错（脏键顺手清掉）、"只写非空数组"。
> `_test/test-cases.js` 的 S12 会把文件顶层（函数体掏空后）扫一遍做静态断言，基线是**绿**。

> **S19（A3）已修**：`normalizeFixWhere()` 同时支持数组与对象形态，`MainParamInit()` 和页签
> click 里各重设一次 `G_FixWhere`，`BindData()` 拼条件前再挡一次空项。S19 基线是**绿**，
> 留作 A3 回归闸门。

> **S16（A4）已修**：`Cmsdn_Sheet.js` 的 `renderHeader()` 现在会在新建 `<colgroup>` 之前
> 先 `querySelectorAll('colgroup')` 并逐个 `remove()`，所以连续翻页 50 次后
> `document.querySelectorAll('#sheetTable colgroup').length === 1`，用例 S16 基线是**绿**；
> 留着它只是防止以后有人把这段清理逻辑删掉（A4 回归）。

> **S10（A5）已修**：`Cmsdn_Sheet.js` 里 `document` 级 `keydown` 现在只在静态方法
> `Sheet._bindDocumentKeydown()` 里**绑一次**（命名空间 `keydown.__sheet`），
> 构造函数只做 `Sheet._active = this`。所以翻页 20 次后
> `getEventListeners(document).keydown.length === 1`，`Delete` 只执行一次，
> 旧 `Sheet` 实例（连同它的 `cells`）可以被 GC 回收。S10 基线是**绿**，留作 A5 回归闸门。

> **S17（A6）已修**：`Cmsdn_Sheet.js` 的 `renderMs()` 里原来是
> `$(this.HtmlSheetTable).mouseleave(this.tbodyMouseleave)` —— `#sheetTable` 这个 `<table>`
> 是长期存在的（只替换 `thead`/`tbody`），于是每渲染一次就往同一个元素上再挂一个 handler。
> 现在改成 `$(this.HtmlSheetTable).off('mouseleave.__sheet').on('mouseleave.__sheet', this.tbodyMouseleave)`，
> 先解绑再绑定 ⇒ 翻页 20 次后仍是 1 个。
> 注意 jQuery 3.6 把 `mouseleave` 映射成原生的 `mouseout`，所以 `getEventListeners()` 里看到的
> 原生监听永远是 1 个、**看不出泄漏**；要数真实 handler 数请用
> `jQuery._data(document.getElementById('sheetTable'), 'events').mouseleave.length`。
> S17 基线是**绿**，留作 A6 回归闸门。

> **S20~S27（A7~A14）已修**：这一批是"代码看着能跑、实际静默出错"的缺陷，都在
> `Cmsdn_Sheet.js` / `SheetDemoForTable.js` 里改掉了，对应的静态用例基线**都是绿**：
> * **A7（S20）**：`BindMsData()` 改读 `this.title_source`（列名和 `renderMs()` 用同一份），
>   不再依赖全局 `arrTableInfo`；`length` 提到循环外。
> * **A8（S21）**：删掉 `eval("a.style.color = …")`（`a` 根本不存在，且样式值可注入），
>   改为 `SHEET_STYLE_WHITELIST` 白名单 + `applySheetStyles(td, styles)` 直接写 `td.style`；
>   键名 `background-color` / `backgroundColor` 两种写法都认。
> * **A9（S22）**：Ctrl+C 先 `const textToCopy = …` 再 `writeText(textToCopy)`，
>   成功弹"已复制 N 行"、失败弹"请手动复制"（不再出现"复制成功却提示失败"）。
> * **A10（S25）**：导出的表头与数据行共用一份 `colIdx`（设了 `G_SHOW_COLS` 也不会错位），
>   内容仍是"网格上已经加载出来的行"（A15 之后可能不止一批；要全量请滚动到底或把每页条数切到 `0`），导出后
>   `#tblExcel` 在 `finally` 里被清空并 `hide()`，`SheetDemoForTable.css` 里也默认 `display:none`。
> * **A11（S26）**：计划三按钮统一走 `jumpToTab(页签名)`，页签不存在时先 `HideLoading()`
>   再提示，不再出现"点了计划按钮画面一直转圈"；`一括➡假计划➡真计划` 里 `UpdateData()` 返回
>   `false` 时也会关遮罩。
> * **A12（S27）**：`WebMethod()` 不再每次调用都 `$.ajaxSetup({…})`（那是在改全局 jQuery 默认值），
>   失败时完整信息（状态码 / 请求参数 / 响应原文）只进 `console.error`，界面只弹
>   `通信失败(状态码)：asmx.方法名`，不再把服务端堆栈 / SQL 片段怼给用户。
> * **A13（S23）**：`tdMouseUp` 的 `this.SelectCells.endR = c` 改成 `endC = c`
>   （原来列号覆盖了行号，多格选择的结束位置错乱）。
> * **A14（S24）**：`Sheet.SetAttr` / `SetStyle` 改为 `this.Cells(row, col)` + 判空，
>   分别写 `cell.attrs[name]` / `cell.styles[name]`（原来键名写死成 `"attr"/"name"`，
>   `SetStyle` 还会往不存在的 `style` 字段里写而抛 `TypeError`）；`SetStyle` 会顺带用白名单
>   把样式应用到已渲染的单元格上，下次 `render` 也会按 `cell.styles` 回填。
> * **A15（S28 / S29）**：分页浏览改成**滚动加载**——`Sheet` 抽出 `RenderRow()`（末尾空白行记到
>   `blankRowElem`）、新增 `AppendRows()` / `GetRowHeight()` / `SetBottomSpacer()`，`renderMs()` 只画
>   "已加载行 + 1 行空白行"，剩下的长度由占位行撑；`SheetDemoForTable.js` 新增 `G_scrollLoad` 开关、
>   `G_lastWhereObjs` 条件快照、`loadMoreRows()` / `checkScrollLoad()` / `bindScrollLoad()`，
>   分页区多了 `#loadProgress`（"已加载 x / 共 y 行"）。


## 五、和 `Test-Mtemp.ps1` 的关系

* 网页版（本目录的 `TestCaseRunner.*`）：**从页面视角**验证，能测到"页面能不能用"这条链路（前端代码 + asmx 契约 + 数据形状）。
* `Test-Mtemp.ps1`：**从数据库视角**预检，直连 SQL Server 看 `sys.columns / sys.indexes`、行数、样例数据、类型兼容性。
  两者互补：网页版红了先用 PS 脚本确认是"表的问题"还是"服务/前端的问题"。

  命令行示例（需 PowerShell 5.1+，连接串按需改）：

  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\Test-Mtemp.ps1 `
      -ConnectionString "Server=10.160.200.39;Database=sapfront_if_cooperation;User Id=sa;Password=***;TrustServerCertificate=True" `
      -Table m_temp -CheckWrite -AsJson -SampleSize 20
  ```

## 六、安全 / 维护注意

* `Test-Mtemp.ps1` 内含数据库口令，**不要提交到公开仓库**，也不要让 IIS 能下载（`web.config` 已拒绝 `.ps1/.sql/.md`）。
* 写库用例（A16/A17）默认关闭，勾选后执行的也是幂等 UPDATE；确认目标库是**开发库**后再勾。
* 加用例只要在 `test-cases.js` 里 `CASES.push({ id, group, kind, name, expect, run })`，
  页面表格会自动多一行，不用改 HTML/CSS/引擎。
  `run(ctx)` 里可用 `ctx.api(方法名, 参数对象)`、`ctx.fetchText(相对路径)`、`ctx.state`（跨用例缓存）。
