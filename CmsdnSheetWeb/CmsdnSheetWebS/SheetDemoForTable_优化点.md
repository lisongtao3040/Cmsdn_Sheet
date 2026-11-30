# SheetDemoForTable 优化点清单

> 配套文档：`SheetDemoForTable_调用说明.md`（调用方式 / 参数 / 接口契约 / 已知坑）
> 代码基准：`SheetDemoForTable.html/.js`、`Cmsdn_Sheet.js`、`TableInfo.js`、`Common.js`、`SheetDemoForTable.css`、`Cmsdn_Sheet.css`
> 代码位置尽量用 **函数名 / 方法名 / 按钮 id** 定位（行号会随改动漂移，A 类条目已全部换成名字）；
> 个别仍写行号的地方是历史记录，改动前请再核对一次。

---

## 0. 这份文档怎么用

- **P0**：会导致功能不可用 / 数据错误 / 页面卡死，必须先修。
- **P1**：影响性能、安全、可运营性，下一批修。
- **P2**：可维护性、体验、架构，随手改或排入重构。
- 每条格式统一为：**现象 → 根因（位置）→ 建议改法 → 验收标准**，可直接当工单用。
- 所有结论来自静态走查（逐行读代码），未做运行时 profiling；带「待实测」标记的条目建议先用 DevTools Performance / Memory 快照确认量级再动手。

---

## 1. 优化点总览

| # | 严重度 | 类别 | 摘要 |
|---|---|---|---|
| A1 | P0 | 正确性 | 顶层无条件初始化，被别的页面引用即抛错，并写入脏 sessionStorage —— **已修** |
| A2 | P0 | 正确性 | `validateValue` 对多种 SQL 类型抛异常，更新时画面永久转圈 —— **已修** |
| A3 | P0 | 正确性 | `G_FixWhere` 传对象被静默忽略；切页签不重设固定条件 —— **已修** |
| A4 | P0 | 正确性 | 每次渲染都追加 `<colgroup>` 且不删旧的，DOM 单调增长 —— **已修** |
| A5 | P0 | 正确性/内存 | 构造器里绑 `document.keydown`，每翻一页多一份，Delete/Ctrl+C 重复执行 —— **已修** |
| A6 | P0 | 内存 | `renderMs` 每次重复 `mouseleave` 绑定到同一个 table —— **已修** |
| A7 | P0 | 正确性 | `BindMsData` 依赖全局 `arrTableInfo`，与 `title_source` 隐藏耦合 —— **已修** |
| A8 | P0 | 正确性/安全 | 单元格样式回填用了 `eval`，且引用未定义变量 `a` —— **已修** |
| A9 | P0 | 正确性 | Ctrl+C 成功回调里 `textToCopy` 未定义，用户永远看不到“已复制” —— **已修** |
| A10 | P1 | 正确性 | 导出仅当前页 + 隐藏列时表头与数据错位 + `#tblExcel` 常驻可见 —— **已修**（仍只导当前页，全量需把每页条数切到 0） |
| A11 | P0 | 正确性 | 计划按钮跳转目标页签不存在时不关 loading，画面卡死 —— **已修** |
| A12 | P1 | 安全/体验 | `WebMethod` 把服务端 `responseText` 弹窗；每次调用都改全局 `ajaxSetup` —— **已修** |
| A13 | P1 | 正确性 | `tdMouseUp` 把列号赋给了 `endR`，拖选结束位置错误 —— **已修** |
| A14 | P2 | 正确性 | `Sheet.SetAttr` 键名写死、`SetStyle` 无判空 —— **已修** |
| A15 | P1 | 体验/性能 | 分页式浏览（点【后页】才换页、整表重画）→ 改为**滚动加载**：滚到占位区自动追加下一批 —— **已修** |
| B1 | P1 | 性能 | 每个单元格绑 8 个事件（160k listeners 量级），大页卡顿主因 |
| B2 | P1 | 性能/体验 | 每个 `td` 都是 `tabindex="1"`，焦点顺序表爆炸 |
| B3 | P1 | 性能 | `async:false` 同步 AJAX + 固定 500ms 假 loading |
| B4 | P1 | 性能 | 每次翻页整表重建、逐格 jQuery 包装，无 DocumentFragment |
| B5 | P1 | 性能 | `pageSize=0` 全量渲染无上限保护 |
| B6 | P2 | 性能 | 渲染热路径里逐格调用 `logToScreen` |
| B7 | P1 | 性能 | 引入完整 jQuery UI（js+css），自有代码零使用 |
| B8 | P2 | 性能 | 引用未压缩的 `jquery.table2excel.js`（已有 `.min.js`） |
| B9 | P2 | 性能 | 列循环内反复 `map().indexOf()` 计算只读列 |
| B10 | P1 | 运维 | 除 `SheetDemoForTable.js?ver=` 外所有静态资源无版本号，部署后吃旧缓存 |
| C1 | P1 | 安全 | `DbKey/表名/user_id/whereObjs` 全部由前端传，服务端必须白名单+参数化 |
| C2 | P1 | 安全 | `eval` 使用点（同 A8） |
| C3 | P1 | 安全 | 错误弹窗输出服务端堆栈/SQL 片段 |
| C4 | P1 | 安全 | 父页仍 `postMessage(…,"*")`，子页监听已注释 → 死代码且示范不安全用法 |
| C5 | P1 | 安全 | 【删除DB所有数据】默认可见、仅 `confirm`、无角色校验 |
| C6 | P2 | 安全 | `G_o_columns`/`G_Column` 的 style 字符串直接拼进 `<style>` |
| D1 | P2 | 可维护 | 30+ 全局变量 |
| D2 | P2 | 可维护 | 页签状态重设与按钮显隐两套重复逻辑 |
| D3 | P2 | 可维护 | 魔法字符串/数字散落 |
| D4 | P2 | 可维护 | 死代码：`ChangePage`、`G_DataSourceServ`、`#btnAddEmptyRow`、`bodyScroll`、裸 `alert()` |
| D5 | P2 | 可维护 | `TableInfo.js` 手写映射且存在重复键 |
| D6 | P2 | 架构 | `Sheet` 类 1100+ 行、构造器塞近 700 行 |
| D7 | P2 | 工程化 | 无自动化测试 |
| D8 | P2 | 工程化 | 未见 lint / format 约束 |
| E1 | P2 | UI | 三层嵌套 table 布局 + 固定 1000px 最小宽，不响应式 |
| E2 | P2 | UI | 登录者区域 `position:fixed` 会压住页签 |
| E3 | P2 | UI | `#loading` 用 `min-height:1000px` 撑满，层级与 `#debugDiv` 混乱 |
| E4 | P2 | UX | 全靠 `alert/confirm`，无统一提示 |
| E5 | P2 | 无障碍 | 表头无 `aria-sort`、键盘/读屏路径不可用 |
| E6 | P2 | UI | `#debugDiv` 残留占位文本 |
| E7 | P2 | UX | 中/日文案混排且硬编码 |
| E8 | P2 | UI | 缺 `lang` / `viewport`，存在内联 `onclick` |
| F1 | P1 | 接口 | 返回 `Table0/Table1/Table2` 无名结构 |
| F2 | P1 | 接口 | 无 Insert 接口；`UpdRows` 只回 `"NG"`，无法定位失败行 |
| F3 | P1 | 接口 | 无分页上限/超时；`whereObjs` 直接参与 SQL 拼接 |
| F4 | P2 | 接口 | 无并发控制（`old_value` 只定位、不校验是否被他人改过） |

---

## 2. A 类：正确性 / 缺陷（P0 为主）

### A1 顶层无条件初始化，被别的页面引用即报错

**现象**：`SheetDemoForTable.js` 被 `AutoMackJava*.html`、`AutoMakeJavaCodeMenu.html` 等页面顺带引用了同一个脚本（这些页面并不需要这张表的 UI）。脚本顶层直接执行 `MainParamInit()`，此时没有 `?guid=`、`opener` 也可能是 `null`，于是抛 `TypeError`，把引用页面的后续脚本一起打断。

**根因**：`SheetDemoForTable.js` 顶层无条件执行的 `MainParamInit()` / 参数读取（A1 修复前）

```js
var guid = GetQueryString("guid");                          // 无 guid → ""
window.sessionStorage.setItem(guid, ParentMenuMainParam);   // key 为 "" / 值为字符串 "undefined"
```

- 没有任何“我是不是本页面”的判断；
- `ParentMenuMainParam` 不存在时被执行成字符串 `"undefined"` 写进 `sessionStorage`，下次进页面 `JSON.parse("undefined")` 直接抛错（脏数据会一直留着）。

**建议改法**

```js
// 1) 入口守卫：不是本页面就完全不动 DOM
var HAS_MAIN_PARAM = !!(document.getElementById("sheetTable") && GetQueryString("guid"));

// 2) 只在参数有效时写缓存
if (typeof ParentMenuMainParam !== "undefined" && ParentMenuMainParam && ParentMenuMainParam.length) {
    sessionStorage.setItem(guid, ParentMenuMainParam);   // 保持“对象数组”原样写入
}

// 3) 读取时容错
var arrParam;
try { arrParam = JSON.parse(sessionStorage.getItem(guid) || "[]"); }
catch (e) { arrParam = []; }
if (!arrParam.length) { /* 友好提示 + return，不要继续初始化 */ }
```

**验收**：在 `AutoMackJavaTestFacade.html` 这类页面打开控制台无红色报错；`sessionStorage` 中不再出现 `"undefined"` 值。

**已修（`SheetDemoForTable.js` 顶部，`MainParam` 相关全部下沉到 `$(document).ready`）**

```js
// 1) 入口守卫：不是本页面就完全不动 DOM（本文件也被 AutoMackJava*.html 等页面引用）
$(document).ready(function () {
    HAS_SHEET_HOST = !!document.getElementById("sheetTable");
    if (!HAS_SHEET_HOST) return;

    MainParam = resolveMainParam();              // sessionStorage → opener.ParentMenuMainParam
    if (!MainParam || !MainParam.length) {
        if (document.getElementById("loading")) HideLoading();
        showSheetError("没有取到页面参数：……");   // 写 #msg + 控制台 + 调试条（不再 alert）
        return;
    }
    MainParamInit();
    SheetInit();
});
```

- `getQueryGuid()` / `readMainParamFromSession()` / `writeMainParamToSession()` / `resolveMainParam()` 把"取参"拆开：
  `JSON.parse` 包在 `try` 里，解析失败**顺手清掉**脏键；`"undefined"` / `"null"` 直接当没有；
- 写缓存只写"非空数组"（`Array.isArray(param) && param.length`），不会再出现字符串 `"undefined"`；
- `MainParamInit()` 对 `G_SHOW_COLS`（必须数组）、`G_o_columns`（必须对象）、`G_FixWhere`（归一化）补了类型兜底，
  参数缺省时不会在 `G_SHOW_COLS.length` / `G_o_columns[列名]` 上抛 `TypeError`。

回归闸门：`_test/test-cases.js` 的 **S12** 把文件顶层（函数体掏空后）扫一遍，断言顶层没有
`sessionStorage` / `MainParamInit()` / `SheetInit()` 的裸执行，并要求存在 `#sheetTable` 守卫、
`JSON.parse` 容错、写缓存前的 `Array.isArray` 判断。

---

### A2 `validateValue` 抛异常导致“更新中”永久转圈

**现象**：点【更新】后 loading 一直不消失，控制台只有一条 `Uncaught`。只要当前页涉及 `date / datetime2 / smallint / bigint / money / time / uniqueidentifier` 等未覆盖类型的列，校验就会抛错。

**根因**：`SheetDemoForTable.js` 的 `validateValue`（A2 修复前）缺少类型分支且默认路径抛错；`UpdateData()` 没有 `try/finally`，异常从 `setTimeout` 回调冒出去后 `HideLoading()` 永远不会执行。

**建议改法**

```js
function validateValue(dataType, value) {
    if (value === "" || value == null) return true;          // 空值交给主键/非空校验处理
    var t = String(dataType || "").toLowerCase().split("(")[0].trim();
    switch (t) {
        case "char": case "varchar": case "nchar": case "nvarchar": case "text": case "ntext":
            return true;                                     // 长度校验见 A2-b
        case "tinyint":  return isIntInRange(value, 0, 255);
        case "smallint": return isIntInRange(value, -32768, 32767);
        case "int":      return isIntInRange(value, -2147483648, 2147483647);
        case "bigint":   return /^-?\d+$/.test(String(value).trim());
        case "decimal": case "numeric": case "money": case "smallmoney": case "float": case "real":
            return /^-?\d+(\.\d+)?$/.test(String(value).trim());
        case "bit":      return /^(0|1|true|false)$/i.test(String(value).trim());
        case "date": case "datetime": case "datetime2": case "smalldatetime": case "time":
            return !isNaN(new Date(String(value).replace(/-/g, "/")).getTime())
                || /^\d{1,2}:\d{2}(:\d{2})?$/.test(String(value).trim());
        case "uniqueidentifier":
            return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value).trim());
        default:
            return true;                                     // ★ 未知类型放行，绝不再抛错
    }
}
```

更新流程整体加保护：

```js
function UpdateData(NoAlert) {
    ShowLoading();
    try {
        // ...原有逻辑...
    } catch (e) {
        console.error("[UpdateData]", e);
        alert2("更新失败：" + (e && e.message ? e.message : e));
    } finally {
        HideLoading();                                        // ★ 无论如何都要关
    }
}
```

**补充（A2-b）**：`:363-378` 用 `value.length > DataLength` 判长度，但 `nvarchar/nchar` 的 `DataLength` 常是**字节数**。统一改用 `CHARACTER_MAXIMUM_LENGTH`（字符数）作为口径，否则中文会被误判/漏判。

**验收**：对含上述类型的表逐列改值并点【更新】，无未捕获异常；任何异常发生时 loading 一定关闭并给出提示。

**已修（`SheetDemoForTable.js`）**

1. `validateValue()` 重写为"白名单式"：
   - 字符串类（`char/nchar/varchar/nvarchar/text/ntext/xml`）只判类型，长度交给 `charLimitOf()`；
   - `tinyint/smallint/int/bigint`、`decimal/numeric/money/smallmoney/float/real`、`bit`、
     `date/datetime/datetime2/smalldatetime/datetimeoffset`（含"格式对但日期不存在"如 `2024-02-30` 的回读校验）、
     `time`、`uniqueidentifier` 全部有分支；
   - `binary/varbinary/image/timestamp/rowversion` 放行；
   - **`default` 一律 `return true`**（不再 `throw`），类型名先 `split("(")[0]` 再小写，`varchar(50)` 也能认；
   - 值统一先 `String(value).trim()`，不再对 `bit` 的 `true/false` 直接 `toLowerCase()`。
2. 长度校验抽出 `charLimitOf(dataType, dataLength)`：只对字符串类返回字符数上限，
   数值/日期/二进制列返回 0（不比），`text/ntext/xml` 也返回 0（`DataLength` 是内部指针长度，不是字符上限），
   取代原来"逐个 `!=` 排除 11 个类型"的写法（排除清单见文件顶部的 `NO_CHAR_LENGTH_TYPES`）。
3. `#btnUpd` 的 click 处理里 `UpdateData()` 用 `try/catch/finally` 包住，`HideLoading()` 放进 `finally`，
   异常走 `showSheetError()` 提示（不再静默中断）。
4. `validateValue` 保持"自包含"（不引用任何外部变量/函数），测试台可以直接抽出源码实例化调用。

回归闸门：**S05~S09**（真实 `validateValue` 抽样）、**S18**（`#btnUpd` 里 `UpdateData` 在 `try`、
`HideLoading()` 在 `finally`）、**A06**（接口返回的每种 `DataType` 都不抛异常）、**A07**（字符串列 `DataLength` 可用）。

---

### A3 `G_FixWhere` 只支持数组形态，且切页签不重设

**现象**：
1. 父页按“对象”方式传 `G_FixWhere: { status: "1" }` → 完全不过滤，且**无任何提示**；
2. 页签 A 上带的固定条件，切到页签 B 后仍然生效（或该带的不带）。

**根因**：`SheetDemoForTable.js` 的 `BindData()`（A3 修复前）只用下标访问 `G_FixWhere[i].name / .value`，对象形态取到 `undefined`；`SheetInit()` 里的页签切换只重设按钮与标题，没有重置/重设 `G_FixWhere`。

**建议改法**

```js
// 统一归一化（初始化时执行一次）
function normalizeFixWhere(src) {
    if (!src) return [];
    if (Array.isArray(src)) return src.filter(function (o) { return o && o.name; });
    return Object.keys(src).map(function (k) { return { name: k, value: src[k] }; });
}

// 页签切换时按当前页签参数重设，而不是沿用上一个页签
function applyTabState(param) {
    G_FixWhere = normalizeFixWhere(param["G_FixWhere"]);
    // ...按钮显隐 / 标题 / 页大小 一并在同一函数里设置（见 D2）
}
```

**验收**：对象/数组两种传参都能正确过滤；`A → B → A` 来回切换，过滤条件与行数每次一致。

**已修（`SheetDemoForTable.js`）**

```js
// 1) 归一化：数组 / 对象两种形态都接受，非法项丢弃（文件顶部）
function normalizeFixWhere(src) {
    var out = [];
    if (!src) return out;
    if (Array.isArray(src)) {
        for (var i = 0; i < src.length; i++) {
            var o = src[i];
            if (o && o.name) out.push({ name: o.name, value: o.value });
        }
        return out;
    }
    if (typeof src === "object") {
        for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) out.push({ name: k, value: src[k] });
    }
    return out;
}

// 2) 初始化（MainParamInit）与页签切换（$(div).click）各重设一次，切页签按当前页签重新算
G_FixWhere = normalizeFixWhere(MainParam[i]["G_FixWhere"]);

// 3) BindData() 拼条件前再挡一次空项
for (let i = 0; i <= G_FixWhere.length - 1; i++) {
    var fixWhere = G_FixWhere[i];
    if (!fixWhere || !fixWhere.name) continue;
    whereObjs.push([fixWhere.name, fixWhere.value]);
}
```

回归闸门：**S19** 断言 `normalizeFixWhere()` 同时有 `Array.isArray` 与 `for..in/Object.keys` 分支、
`G_FixWhere = normalizeFixWhere(...)` 至少出现 2 处（初始化 + 页签切换），且 `BindData()` 不再直接按下标取
`G_FixWhere[i].name/value`。

---

### A4 `renderHeader` 反复追加 `<colgroup>` 且不删旧的

**现象**：翻一页、筛一次，DOM 里就多一个 `<colgroup>`；翻 50 页后 `#sheetTable` 下挂着 50+ 个。视觉上通常看不出（浏览器只认第一个），但节点数、样式计算、内存都在涨。

**根因**：`Cmsdn_Sheet.js` 的 `renderHeader()` — 只移除了 `<thead>`，随后新建 `colgroup` 直接 append，旧 `colgroup` 从未移除。

**建议改法**

```js
renderHeader() {
    var table = this.HtmlSheetTable;
    var oldThead = table.querySelector('thead');
    if (oldThead) oldThead.remove();
    var oldColgroups = table.querySelectorAll('colgroup');     // ★ 可能有多份
    for (var i = 0; i < oldColgroups.length; i++) oldColgroups[i].remove();
    // ...再创建新的 colgroup / thead...
}
```

**验收**：连续翻页 50 次后 `document.querySelectorAll('#sheetTable colgroup').length === 1`；`#sheetTable.childElementCount` 保持常量。

**已修（`Cmsdn_Sheet.js` `renderHeader()`，紧随删除旧 `<thead>` 之后）**

```js
// 先清掉旧的 colgroup：每次 renderHeader() 都会新建一份，
// 不一并删除的话，翻页/筛选 N 次后 #sheetTable 下会挂着 N 个 colgroup，
// 节点数、样式计算、内存持续增长（优化点 A4）。
// querySelectorAll 返回的是静态 NodeList，边遍历边 remove 是安全的。
let oldColgroups = this.HtmlSheetTable.querySelectorAll('colgroup');
for (let cgIdx = 0; cgIdx < oldColgroups.length; cgIdx++) {
    oldColgroups[cgIdx].remove();
}
const colgroup = document.createElement('colgroup');   // 后面照旧建新的
```

回归闸门：`_test/test-cases.js` 的 **S16**（静态用例）会把 `renderHeader()` 整段抽出来断言
"`createElement('colgroup')` 之前必须先 `querySelectorAll('colgroup')` 并 `remove()`"，
以后谁把这段清理逻辑删掉，S16 立刻变红。

---

### A5 构造器里绑定 `document.keydown`：每翻一页多一份监听

**现象**：
- 翻过几页后按一次 `Delete`，会执行多次；按 `Ctrl+C` 复制多次、弹多次提示；
- 页面停留越久越卡，Memory 快照里 `Sheet` 实例与 `Cell` 数量成倍增长。

**根因**：`Cmsdn_Sheet.js` 构造器末尾的 `$(document).keydown(this.CellKeySousa)`（A5 修复前）位于 **constructor 内部**，而 `BindData()` 每次都会 `new Sheet(...)`，于是每取一次数据就往 `document` 上叠加一个闭包，每个闭包还攥着**旧实例**的全部 `cells`（几万个 Cell 对象）→ 内存泄漏。

**建议改法**（任选，推荐第 1 种）

```js
// 方案1：全局只绑一次，内部指向“当前实例”
Sheet._active = null;                     // 类静态属性
// 构造器里只做注册：
Sheet._active = this;

// 模块级（只执行一次）
$(document).off("keydown.__sheet").on("keydown.__sheet", function (e) {
    var s = Sheet._active;
    if (s && typeof s.CellKeySousa === "function") return s.CellKeySousa(e);
});

// 方案2：销毁式——绑定前先解绑
$(document).off("keydown", this.CellKeySousa).on("keydown", this.CellKeySousa);
```

**验收**：翻页 20 次后 DevTools 中 `getEventListeners(document).keydown.length === 1`；`Delete` 只执行一次；翻页后旧 `Sheet` 实例可被 GC。

**已修（按方案 1 落地）**

`Cmsdn_Sheet.js` 类里新增静态方法（只绑一次），构造函数里只登记"当前活动实例"：

```js
class Sheet {

    static _bindDocumentKeydown() {
        if (Sheet._keydownBound) return;
        if (typeof window.jQuery !== 'function') return;   // 没引 jQuery 的页面不绑
        Sheet._keydownBound = true;
        window.jQuery(document).on('keydown.__sheet', function (e) {
            var s = Sheet._active;
            if (s && typeof s.CellKeySousa === 'function') return s.CellKeySousa(e);
        });
    }

    constructor(rowCount, columnCount) {
        // ...（CellKeySousa 等照旧）
        Sheet._active = this;              // ★ 只切换活动实例
        Sheet._bindDocumentKeydown();      // ★ 内部有 _keydownBound 兜底，只会绑一次
    }
}

Sheet._active = null;        // 模块级：当前活动实例
Sheet._keydownBound = false; // 模块级：只绑一次的标记
```

要点：

- 监听只有一个，`return s.CellKeySousa(e)` 保留原来的返回值语义（返回 `false` 时 jQuery 照样阻止默认行为与冒泡）。
- `Sheet._active` 只指向最新实例，`document` 不再持有旧实例（旧实例连同几万个 `Cell` 可被 GC）。
- 转发时判空 + `typeof === 'function'`，`Sheet` 尚未实例化或实例已销毁时按原生行为处理，不会报错。
- 命名空间 `keydown.__sheet` 便于排查/必要时整组解绑（`$(document).off('keydown.__sheet')`）。

回归闸门：`_test/test-cases.js` 的 **S10** 同时断言三件事 —— ① 旧的实例级绑定不存在；
② `.on('keydown.__sheet', ...)` 有且只有 1 处；③ 构造函数里有 `Sheet._active = this;`。

---

### A6 `renderMs` 每次重复绑定 `mouseleave`

**根因**：`Cmsdn_Sheet.js` 的 `renderMs()`（A6 修复前）里的 `$(this.HtmlSheetTable).mouseleave(this.tbodyMouseleave)` — `#sheetTable` 这个 table 元素长期存在（只替换 thead/tbody），因此每次 `renderMs()` 都会再挂一个 handler。

**建议改法**：与 A5 同法（模块级绑一次或绑定前 `off`），或改绑到 tbody 上随 tbody 一起销毁。

**验收**：翻页 20 次后 handler 仍只有 1 个。注意 jQuery 3.6 把 `mouseleave` 映射成原生 `mouseout`
（`jQuery.event.special.mouseleave.bindType = "mouseout"`），所以 `getEventListeners(table).mouseleave`
永远是 `undefined`、`mouseout` 永远是 1 —— **原生监听数看不出泄漏**，要数真实 handler：

```js
jQuery._data(document.getElementById('sheetTable'), 'events').mouseleave.length   // 修前：N（翻页次数） / 修后：1
```

**已修（按"方案 2：绑定前解绑"落地，`Cmsdn_Sheet.js` `renderMs()` 开头）**

```js
// A6：#sheetTable 这个 <table> 元素是长期存在的（每次渲染只替换 thead/tbody），
//   原来的 $(...).mouseleave(handler) 每调一次 renderMs() 就往同一个表格上再挂一份：
//   翻 N 页就有 N 个 handler（每个闭包还攥着旧实例），mouseleave 时全部执行，
//   旧实例也永远回收不掉。改为"先按命名空间解绑、再绑定"——
//   无论 renderMs() 被调用多少次，表格上始终只有 1 个 mouseleave 处理，
//   旧实例随之失去引用可被 GC。命名空间 __sheet 是 Sheet 专用，不会误伤别人的绑定。
$(this.HtmlSheetTable)
    .off('mouseleave.__sheet')
    .on('mouseleave.__sheet', this.tbodyMouseleave);
```

要点：

- 命名空间沿用 A5 的 `__sheet`（`keydown.__sheet`），需要临时停用交互时可整组解绑：
  `$(document.getElementById('sheetTable')).off('mouseleave.__sheet')`。
- 这里没有用 A5 的"静态绑定 + `Sheet._active` 转发"，因为 `mouseleave` 的处理体只有
  `this.tdIsMouseDown = false`，逐实例绑定更直观；`off` 在前保证幂等，且旧实例不再被表格攥住。
- 事件语义不变：仍绑在 `<table>` 上（不是 tbody），鼠标移出整个表格才触发，与原来一致。
- 顺带说明：`CreateTdEle()` 里对每个 `td` 的 `mousedown/mouseenter/mouseup` 是**新元素**，
  随 tbody 一起销毁重建，不存在叠加问题；`mouseleave` 之所以出问题，唯一原因就是宿主元素复用。

回归闸门：`_test/test-cases.js` 的 **S17** 断言两件事 —— ① 文件里不再出现
`$(...).mouseleave(this.tbodyMouseleave)` 这类追加式绑定；② `renderMs()` 方法体里
`.off('mouseleave.__sheet')` 出现在 `.on('mouseleave.__sheet', ...)` **之前**。
以后谁把 `off` 删掉或顺序写反，S17 立刻变红。

---

### A7 `BindMsData` 依赖全局 `arrTableInfo`

**现象**：已经设置了 `sheet.title_source = arrTableInfo`，方法里却仍读全局。一旦“标题来源”与全局不同（缓存复用、按 `G_SHOW_COLS` 裁剪等），数据列就会错位且无人察觉。

**根因**：`Cmsdn_Sheet.js` 的 `BindMsData()`（列名取自全局 `arrTableInfo`）

```js
for (let c = 1; c <= arrTableInfo.length; c++) {
    newCell.value = this.data_source[r - 1]["" + arrTableInfo[c - 1].ColumnName + ""];
}
```

**建议改法**：改用 `this.title_source`（并把 `length` 提到循环外缓存）。

**验收**：回归测试时把全局 `arrTableInfo` 临时改名/清空，表格仍能正确绑定。

**已修（当前代码）**：`BindMsData()` 改为读 `this.title_source`（`BindData()` 里的赋值处不变），列名与长度都来自实例，全局 `arrTableInfo` 不再参与绑定；`length` 提到循环外缓存。静态用例 **S20** 守这条。

---

### A8 单元格样式回填用了 `eval` 且引用未定义变量

**根因**：`Cmsdn_Sheet.js` 的 `CreateTdEle()` 里回填 `tmpCell.styles` 的那段

```js
for (let key in tmpCell.styles) {
    eval("a.style.color = '" + tmpCell.styles[key] + "'");   // a 不存在；key 也没用上
    logToScreen(key, tmpCell.styles[key]);
}
```

`tmpCell.styles` 目前永远是空对象，所以是**死代码 + 定时炸弹**：一旦有人往里写样式就会立刻 `ReferenceError`；若样式值来自后端数据，则成为可注入的执行面。

**建议改法**

```js
for (let key in tmpCell.styles) {
    if (!Object.prototype.hasOwnProperty.call(tmpCell.styles, key)) continue;
    if (/^(color|background|background-color|font-weight|text-align)$/.test(key)) {
        td.style[key] = tmpCell.styles[key];        // 白名单属性，禁止 eval
    }
}
```

**验收**：`Cmsdn_Sheet.js` 中 `eval(` 出现次数为 0。

**已修（当前代码）**：`CreateTdEle()` 里不再 `eval`，改为 `applySheetStyles(td, tmpCell.styles)`；白名单 `SHEET_STYLE_WHITELIST`（`color` / `background-color` / `font-*` / `font-size` / `text-align` / `text-decoration` / `vertical-align` / `white-space`），键名 `background-color` 会自动转成 `backgroundColor`；`Sheet.SetStyle()` 也走同一条路（顺带把样式应用到已渲染的 `td`）。静态用例 **S21**。

---

### A9 Ctrl+C 提示里引用了未定义变量

**根因**：`Cmsdn_Sheet.js` 的 `CellKeySousa()` 里 `event.ctrlKey && event.key === 'c'` 分支

```js
navigator.clipboard.writeText(arr.join('\r\n') + '\r\n')
    .then(() => { alert('文本已复制到剪切板：' + textToCopy); })   // textToCopy 未定义
    .catch(err => { console.error('复制失败', err); });
```

`alert` 抛出的 `ReferenceError` 正好落进 `.catch` → **复制其实成功了，但用户永远看不到提示**，控制台还留下一条误导性的“复制失败”。

**建议改法**

```js
const textToCopy = arr.join('\r\n') + '\r\n';
navigator.clipboard.writeText(textToCopy)
    .then(() => { toast('已复制 ' + arr.length + ' 行'); })
    .catch(err => { console.warn('复制失败', err); alert2('复制失败，请手动选择后 Ctrl+C'); });
```

**验收**：选中多格按 `Ctrl+C`，剪贴板内容为制表符分隔文本，并出现成功提示。

**已修（当前代码）**：先 `const textToCopy = arr.join('\r\n') + '\r\n';` 再 `navigator.clipboard.writeText(textToCopy)`；成功 `alert('已复制 N 行到剪切板')`，失败 `alert('复制失败，请手动选择后用 Ctrl+C 复制')`；浏览器没有剪贴板 API 时也会明确提示，不再"静默成功"。静态用例 **S22**。

---

### A10 导出：列错位 + 仅当前页 + `#tblExcel` 常驻可见

**现象**：设置 `G_SHOW_COLS` 时，导出的表头按可视列裁剪，数据行却仍按全列写入 → **表头与数据错位**；导出内容只有当前页；页面底部一直挂着一张 `#tblExcel` 表。

**根因**：`SheetDemoForTable.js` 的 `OutputExcel()`（表头按 `G_SHOW_COLS` 过滤，数据行全写）；`SheetDemoForTable.html` 的 `#tblExcel` 没有任何 `display:none`，导出后也未清空。

**建议改法**

```js
// 表头与数据行共用同一份列索引
var colIdx = sheet.ShowColumns.length
    ? arrTableInfo.map(function (c, i) { return i; })
          .filter(function (i) { return sheet.ShowColumns.includes(arrTableInfo[i].ColumnName); })
    : arrTableInfo.map(function (c, i) { return i; });

// 导出必须收尾，避免残留可见表格
try {
    $("#tblExcel").table2excel({
        name: "Sheet",
        filename: G_DB_TABLE_NAME + "_" + getFormattedTimestamp() + ".xls"
    });
} finally {
    $("#tblExcel").empty().hide();
}
```

如需“导出全量”，应单独请求一次（`pageNumber=1, pageSize=0` 或专用 Export 接口），而不是拿当前页凑数。

**验收**：设置 `G_SHOW_COLS` 后导出，列数与表头一致、值与屏幕一致；导出后 `#tblExcel` 为 `display:none` 且内容为空。

**已修（当前代码）**：`OutputExcel()` 先算一份 `colIdx`（按 `G_SHOW_COLS` 过滤后的列下标），表头与数据行都用它取值，不会再错位；导出包在 `try/catch/finally` 里，`finally` 执行 `$("#tblExcel").html("").hide()`；`SheetDemoForTable.css` 里也加了 `#tblExcel { display: none; }`。
仍然只导"当前网格里的这一页"——要全量就把每页条数切到 `0`（全部）再导，而不是偷偷再发一次 `pageSize=0` 的全表请求（B5/F3 的有意取舍，避免大表把浏览器拖死）。导出前若当前页 < 全表，会在 `#debugDiv` 里留一条 `[导出] 仅当前页 N / 全表 M 行…` 的日志。静态用例 **S25**。

---

### A11 计划按钮跳转失败时不关 loading

**现象**：点【计划】按钮，确认后画面一直转圈，只能刷新页面。

**根因**：`SheetDemoForTable.js` 里三个计划按钮（`#btnMakeKariPlan` / `#btnKariPlanToRealPlan` / `#btnIkkatuToRealPlan`）的 click 处理用 `$("#" + 表名).click()` 触发页签切换；目标页签不在 `MainParam` 数组里时 `click()` 什么也不做，而 `ShowLoading()` 已生效、这条分支上不会调用 `HideLoading()`。

**建议改法**

```js
function jumpToTab(tabName) {
    var $tab = $("#" + tabName);
    if (!$tab.length) { HideLoading(); alert2("未找到页签：" + tabName); return; }
    $tab.click();
    // 更稳的做法：直接 applyTabState(对应参数) + BindData(1, G_pageSize)
}
```

**验收**：把某条参数的 `表名` 改成不存在的值后点跳转 → 有明确提示、loading 关闭、页面仍可用。

**已修（当前代码）**：新增 `jumpToTab(tabName)`：目标页签不存在 → 先 `HideLoading()` 再 `alert("跳转失败：本页面没有【…】页签…")`；存在 → 触发 `click()`（页签自己的处理里会开关遮罩并重新取数）。三个计划按钮（`#btnMakeKariPlan` / `#btnKariPlanToRealPlan` / `#btnIkkatuToRealPlan`）都改走它；`一括➡假计划➡真计划` 里 `UpdateData()` 返回 `false` 时也补了 `HideLoading()`。静态用例 **S26**。

---

### A12 `WebMethod` 的错误处理与全局 `ajaxSetup`

**根因**：`Cmsdn_Sheet.js` 的 `function WebMethod(asmxName, functionName, param)`

```js
error: function (message) {
    alert("提交失败:" + asmxName + "." + functionName + $.parseJSON(param) + message.responseText);
    rtv = "NG";
}
```

三个问题：
1. `message.responseText` 常含服务端堆栈/SQL/连接串片段，直接弹给用户 = 信息泄露（见 C3）；
2. `$.parseJSON(param)` 把整个请求参数（含敏感 where 值）拼进提示，且 `param` 非法 JSON 时二次抛错；
3. 每次调用都 `$.ajaxSetup({...})`，等于修改**全局** jQuery 默认配置，会牵连其他模块的 `$.ajax`。

**建议改法**

```js
// 初始化处设置一次
$.ajaxSetup({ contentType: "application/json; charset=utf-8", dataType: "json" });

function WebMethod(asmxName, functionName, param) {
    var rtv = { Table0: [], Table1: [], Table2: [] };
    $.ajax({
        type: "POST",
        url: asmxName + ".asmx/" + functionName,
        data: param,
        async: false,
        success: function (data) { rtv = data.d; },
        error: function (xhr) {
            console.error("[WebMethod]", asmxName + "." + functionName, xhr.status, xhr.responseText);
            alert2("通信失败（" + xhr.status + "）：" + asmxName + "." + functionName);
        }
    });
    return rtv;
}
```

**验收**：接口 500 时用户只看到“通信失败（500）+ 方法名”，完整内容仅在 console；其他模块的 `$.ajax` 行为不受影响。

**已修（当前代码）**：删掉每次调用都执行的 `$.ajaxSetup({ cache: false })`（`cache: false` 本来就写在本次 `$.ajax` 的选项里，不需要动全局默认值）；`error` 回调改成
`console.error("[WebMethod] asmx.方法 status= / textStatus= / 请求参数= / 响应=")` + `alert("通信失败(状态码)：asmx.方法名")`，
不再把 `$.parseJSON(param)`（含筛选值，且非法 JSON 时会二次抛错）和 `xhr.responseText`（堆栈 / SQL / 连接串）弹给用户。静态用例 **S27**。

---

### A13 拖选结束列号写错变量

**根因**：`Cmsdn_Sheet.js` 的 `tdMouseUp` 处理

```js
this.SelectCells.endR = r;
this.SelectCells.endR = c;     // ★ 应为 endC，导致 endR 被列号覆盖
```

**影响**：多格选择/复制的结束位置错误，复制出的区域可能与屏幕上高亮的区域不一致。

**建议改法**：改为 `this.SelectCells.endC = c;`。

**验收**：从 (r1,c1) 拖到 (r2,c2)，`Ctrl+C` 复制出的矩阵与高亮区域完全一致。

**已修（当前代码）**：`tdMouseUp` 里 `this.SelectCells.endR = c;` → `this.SelectCells.endC = c;`（行号不再被列号覆盖）。静态用例 **S23**。

---

### A14 `Sheet.SetAttr` / `SetStyle` 实现有误

**根因**：`Cmsdn_Sheet.js` 的 `SetAttr(row, col, name, value)` / `SetStyle(row, col, name, value)`

```js
SetAttr(row, col, name, value) {
    this.cells[...]["attr"] = { attr: { ["name"]: value } };   // 键名恒为 "attr"/"name"，参数 name 丢失
}
SetStyle(row, col, name, value) {
    this.cells[...]["style"][name] = value;                    // cell 无 style 字段、无判空 → TypeError
}
```

**建议改法**

```js
SetAttr(row, col, name, value) {
    const cell = this.Cells(row, col); if (!cell) return;
    cell.attr = cell.attr || {};
    cell.attr[name] = value;
}
SetStyle(row, col, name, value) {
    const cell = this.Cells(row, col); if (!cell) return;
    cell.styles = cell.styles || {};
    cell.styles[name] = value;
}
```

**验收**：调用 `sheet.SetStyle(1,1,"color","red")` 不报错，且（配合 A8 修复后）单元格真的变红。

**已修（当前代码）**：两个方法都先 `const cell = this.Cells(row, col);`，单元格不存在时只记一条日志、直接返回（不再 TypeError）；`SetAttr` 写 `cell.attrs[name]`（不再是写死键名的 `["attr"] = { attr: { ["name"]: value } }`），`SetStyle` 写 `cell.styles[name]`（`Cell` 里就是 `styles` 字段）。`SetStyle` 还会立刻用 A8 的白名单把样式应用到已渲染的 `td` 上，下次 `render` 时 `CreateTdEle()` 也会按 `cell.styles` 回填。静态用例 **S24**。

### A15 分页式浏览 → 滚动加载（像 Google 表格那样"滑到哪儿数据跟到哪儿"）

**现象**：`G_pageSize` 默认 30，要看后面的数据只能点【后页】，而且每翻一页整张表重画一次
（`tbody` 全删重建）—— 滚动位置、只改了一半的格子都会被打断。

**根因**：`SheetDemoForTable.js` 的 `BindData()` 一次只取一页
（`GetTableInfoAndData{pageNumber,pageSize}`），`new Sheet(pageSize + 1, …)` 之后
`Sheet.renderMs()` 把 `rowCount` 行全部画成 DOM；页与页之间没有任何"预取"。

**改法（三层）**

1. `Cmsdn_Sheet.js`
   - `renderMs()` 的循环体抽成 `RenderRow(r, isBlankRow)`，"全量重画"和"追加一批"共用一份渲染逻辑；
     `RenderRow()` 顺手把末尾空白行记到 `blankRowElem`（追加前要摘掉它，否则中间多一行空白、首行重复）；
   - `AppendRows(rowsData)`：`data_source.push` → 填 `Cell`（用户改过的格子不覆盖）→ 清掉 `base` 之后的 DOM 行
     （空白行 / 【追加100空白行】临时加的空行）→ `RenderRow` 逐个重画 → 补 1 行空白行 → 收占位高度；
   - `GetRowHeight()`：按已渲染行实测行高（一行都没有时 30px 兜底，结果缓存）；
   - `SetBottomSpacer(restRows)`：按"剩余行数 × 行高"撑出一段高度（上限 `Sheet.MAX_SPACER_HEIGHT`）；
   - `RemainRows()`：剩余行数 = 全表行数 − 网格起点之前的行数 − 已加载行数
     （`firstRowNumber` 由 `BindData()` 按起始页算好）。从第 1 页进来时退化成"总数 − 已加载"，
     从第 N 页进来时不会因为前面那 (N−1)×每页条数 行而把占位条算长；
   - `renderMs()` 只画"已加载行 + 1 行空白行"，剩下的长度交给底部占位行。
2. `SheetDemoForTable.js`
   - `BindData()`：`sheet.totalRowCount = msCount`、`sheet.firstRowNumber = (pageNumber−1)×每页条数+1`、
     `G_nextPage = pageNumber + 1`、条件快照 `G_lastWhereObjs = whereObjs.slice()`；
   - `loadMoreRows()`：用同一套参数（`pageSize=G_pageSize`、`whereObjs=G_lastWhereObjs`、`sortStr=#hidSort`）
     取下一页 → `sheet.AppendRows()`；`G_loadMoreRunning` 防重入、连续 3 次失败自动停手；
   - `checkScrollLoad()`：占位行 `getBoundingClientRect().top <= 视口高 + 400` 就加载；
     只认"还挂在 `document` 上"的占位行（切页签/重画期间旧实例的 rect 全是 0，会被误判成滚到底）；
   - `bindScrollLoad()`：`$(window).on('scroll.sheetLoad', …)` + `resize.sheetLoad`，只绑一次。
3. `SheetDemoForTable.html/.css`：分页区加 `#loadProgress`（"已加载 x / 共 y 行（继续向下滚动自动加载）"）、
   `tr.sheet_spacer` 的样式（占位行不显示边框/背景）。

**开关**：`MainParam[i].G_scrollLoad = false` 回到原来的"点【后页】才换页"（默认 `true`）。

**验收**

- 30 条/页、全表 1000 行时打开页面：滚动条长度约等于"1000 行"（不是 30 行）；
- 往下滚，行数自动 30 → 60 → 90 递增，表头与已显示行不被重建，改过的格子仍在；
- 滚到最后一批后占位行消失（滚动条缩回真实长度），`#loadProgress` 变成"已加载全部 N 行"；
- 中途改筛选条件再查询：追加出来的行与第 1 页属于同一结果集（条件走快照 `G_lastWhereObjs`）；
- 用【后页】先跳到第 N 页再往下滚：占位高度不会多出 (N−1)×每页条数 行，
  `#loadProgress` 也从"第 N 页第一行"的行号开始数（`Sheet.RemainRows()` / `firstRowNumber`）。

**已修（当前代码）**：静态用例 **S28**（`RenderRow`/`AppendRows`/`SetBottomSpacer` + `renderMs` 复用）、
**S29**（`G_scrollLoad` / 条件快照 / `loadMoreRows` / `checkScrollLoad` / `bindScrollLoad`）。
顺带修掉两个会被"追加"放大的坑：`#btnDelAllRowsThisPage` 会把末尾空白行拼成"空主键"删除条件
（现在先过滤掉空 keyObj）、`OutputExcel()` 导出的是 `sheet.data_source`（已加载的全部行）而不是只有第一批。

---

## 3. B 类：性能

### B1 每个单元格绑 8 个事件（最大热点）

**现象**：选 1000 条/页时翻页要等好几秒，滚动、点击都发涩；选 2000 条时几乎不可用。

**根因**：`Cmsdn_Sheet.js:601-611`，每创建一个 `td` 就绑 8 个监听：

```js
$(td).click(this.tdClick);
$(td).keydown(this.tdKeyDown);
$(td).focus(this.tdFocus);
$(td).blur(this.tdBlur);
$(td)[0].addEventListener('paste', this.tdPaste);
$(td).mousedown(this.tdMouseDown);
$(td).mouseenter(this.tdMouseEnter);
$(td).mouseup(this.tdMouseUp);
```

1000 行 × 20 列 = 20,000 个 `td` → **16 万个 listener**，外加 2 万次 jQuery 包装/`setAttribute`/`innerText` 赋值。

**建议改法**：改为 **tbody 级事件委托**（每类事件 1 个监听，共 5~8 个）。

```js
// 构造器里一次性绑定（tbody 是复用的，见 B4 建议）
const self = this;
const EVENTS = ["click", "keydown", "focusin", "focusout", "mousedown", "mouseenter", "mouseup"];
EVENTS.forEach(function (type) {
    self.HtmlSheetTbody.addEventListener(type, function (e) {
        const td = e.target.closest("td");
        if (!td) return;
        const r = +td.dataset.r, c = +td.dataset.c;
        switch (type) {
            case "click":     return self.tdClick(e, r, c);
            case "keydown":   return self.tdKeyDown(e, r, c);
            case "focusin":   return self.tdFocus(e, r, c);
            case "focusout":  return self.tdBlur(e, r, c);
            case "mousedown": return self.tdMouseDown(e, r, c);
            case "mouseenter":return self.tdMouseEnter(e, r, c);
            case "mouseup":   return self.tdMouseUp(e, r, c);
        }
    }, type === "mouseenter" || type === "focusin" || type === "focusout");
});
// paste 用 document 级一次监听 + 判断当前聚焦单元格
```

单元格上只写 `td.dataset.r / td.dataset.c`（替代 `className = "c"+c` 再 `extractNumbers(className)` 的取列方式，见 `Cmsdn_Sheet.js:525`）。

**验收**：1000 行/页时 `getEventListeners(document.getElementById('sheetTable').querySelector('tbody'))` 的数量 ≤ 8；翻页耗时对比改进前下降 60% 以上（待实测）。

---

### B2 每个 `td` 都是 `tabindex="1"`

**根因**：`Cmsdn_Sheet.js:572` — `td.setAttribute('tabindex', "1")`。`tabindex>0` 会被浏览器放进**独立的全局焦点顺序表**，2 万个格子就是 2 万条记录，且 `Tab` 顺序完全不直观（先跑完所有 `tabindex=1` 才轮到页面其他元素）。

**建议改法**：roving tabindex（“只有一个 0，其余 -1”）：

```js
td.tabIndex = (r === 1 && c === 1) ? 0 : -1;
// 焦点移动时：旧格 tabIndex = -1，新格 tabIndex = 0 后 .focus()
```

**验收**：`document.querySelectorAll('#sheetTable td[tabindex="0"]').length === 1`；`Tab` 不再在表格里“绕圈”。

---

### B3 `async:false` 同步 AJAX + 固定 500ms 假 loading

**根因**：
- `Cmsdn_Sheet.js:1126-1150` 的 `WebMethod` 使用 `async: false`，请求期间**整个 UI 线程冻结**，loading 动画都不动；
- `SheetDemoForTable.js:788-835` 等处用 `setTimeout(..., 500)` 假装加载 500ms，实际等待 = 网络时间 + 0.5s，白白多等半秒。

**建议改法**：`WebMethod` 提供 Promise 版（保留同步版给一次性初始化场景，逐步替换）；loading 跟随真实请求：

```js
function WebMethodAsync(asmxName, functionName, param) {
    return new Promise(function (resolve, reject) {
        $.ajax({
            type: "POST", url: asmxName + ".asmx/" + functionName, data: param,
            success: d => resolve(d.d),
            error: xhr => reject(new Error(asmxName + "." + functionName + " HTTP " + xhr.status))
        });
    });
}

// 调用侧
ShowLoading();
try { sheet = await BindDataAsync(1, G_pageSize); }
finally { HideLoading(); }
```

**验收**：请求期间进度条/页面仍可响应滚动；去掉 500ms 后操作体感更快，且不再出现“动画卡住不动”。

---

### B4 每次翻页整表重建 + 逐格 jQuery 包装

**根因**：`Cmsdn_Sheet.js:1077-1115`（`renderMs`）每次 `removeChild` 掉 tbody、重新 `createElement` 所有行与单元格；`render()` 还会连表头一起重画（并触发 A4 的 colgroup 泄漏）。插入方式是一格一格 append，没有批量。

**建议改法**：
1. 用 `DocumentFragment` 收集所有 `tr`，最后一次 `appendChild(fragment)`；
2. 用原生 DOM API 代替 jQuery 包装（`td.className/dataset/innerText` 直接赋值）；
3. `onlyMs=true` 时只替换 tbody 内容，不动 thead/colgroup；
4. 列样式 `<style>` 只在列定义变化时重算（见 B9）。

```js
const frag = document.createDocumentFragment();
for (let r = 1; r <= rowCount; r++) {
    const tr = document.createElement("tr");
    for (let c = 1; c <= colCount; c++) tr.appendChild(this.CreateTdEleFast(r, c));
    frag.appendChild(tr);
}
tbody.textContent = "";          // 比 innerHTML="" 更快且不触发解析
tbody.appendChild(frag);
```

**验收**：1000 行/页渲染时间对比下降（DevTools Performance 待实测）；`#sheetTable` 的 childElementCount 恒定。

---

### B5 `pageSize=0` 全量渲染无上限

**根因**：`SheetDemoForTable.js:715-717` — `pageSize == 0` 时用 `arrCount[0].cnt` 当页大小，配合 B1/B4 会直接渲染全表，几万行时浏览器无响应；`<select id="selpageSize">` 里 `0` 还是**第一个选项**（`SheetDemoForTable.html`），用户很容易误选。

**建议改法**：
- 加硬上限（如 `MAX_RENDER_ROWS = 5000`），超出时只取上限行并提示“数据量过大，请使用筛选或导出”；
- `0` 选项改名为“全部（≤5000）”，或从下拉里移除、改用导出按钮实现“全量导出”。

**验收**：10 万行表选 `0` 时页面不假死，出现明确提示；内存不爆。

---

### B6 渲染热路径里的 `logToScreen`

**根因**：`Cmsdn_Sheet.js:596`、`:1102` 在**每个单元格**的创建过程中都调用 `logToScreen(...)`。虽然函数内部有 `if (!isDebug) return;`，但调用本身仍要进函数、求值参数字符串（`"[TR] FOCUS:" + ...`、`key + value` 等），2 万格就是 2 万次无谓调用。

**建议改法**：

```js
if (isDebug) logToScreen(...);        // 把判断前移到调用点
```

或提供一个 `const trace = isDebug ? logToScreen : function () { };` 在模块顶部一次性决定。

**验收**：`isDebug=false` 时渲染循环里无 `logToScreen` 调用（Performance 火焰图确认）。

---

### B7 引入完整 jQuery UI，但自有代码零使用

**根因**：`SheetDemoForTable.html:6-8`

```html
<link href="jquery-ui-1.13.2/jquery-ui.css" rel="stylesheet" />
<script src="jquery-ui-1.13.2/external/jquery/jquery.js"></script>  <!-- 这就是 jQuery 本体 -->
<script src="jquery-ui-1.13.2/jquery-ui.js"></script>              <!-- 从未使用 -->
```

全工程自有代码里没有 `.dialog( / .tabs( / .datepicker( / .draggable( / .sortable(` 等任何 jQuery UI 组件的调用（相关文件只出现在 `jquery-ui-1.13.2/index.html` 的官方示例里）。也就是说：**为了拿 jQuery，打包了整套 jQuery UI 的 JS + CSS**（数百 KB，且 CSS 还会重置/污染部分样式，如 `.ui-widget` 的字体、`button` 的 appearance）。

**建议改法**：

```html
<!-- 只保留 jQuery 本体：要么直接用 external 目录里那份，要么单独放一份 jquery-3.x.min.js -->
<script src="js/jquery-3.6.0.min.js"></script>
<!-- 删除 jquery-ui.js / jquery-ui.css 两行 -->
```

删除后需回归：按钮外观（`Button.css` 是否依赖 `.ui-button`）、`#selpageSize` 样式。

**验收**：页面功能不变；Network 面板 JS+CSS 体积显著下降；`$().dialog` 之类若被隐藏使用会立刻暴露（先跑一遍全流程确认）。

---

### B8 使用未压缩的 `jquery.table2excel.js`

**根因**：`SheetDemoForTable.html:14` 引的是 `js/jquery.table2excel.js`，同目录下已有 `js/jquery.table2excel.min.js`。

**建议改法**：换 min 版；长期建议用 `Blob` 直接生成 `\t` 分隔的 CSV 或真 xlsx（SheetJS），既可去掉对 table2excel（依赖 `#tblExcel` 中转 DOM）的依赖，也解决 A10 的列错位根因。

**验收**：导出结果与原来一致，脚本体积下降。

---

### B9 列循环里反复 `map().indexOf()`

**根因**：`Cmsdn_Sheet.js:796`、`:877` 在“每一列”的循环体内执行

```js
READONLY_COLUMNS_NAME.map(function (s) { return s.toLowerCase(); }).indexOf(colName.toLowerCase())
```

每次迭代都新建一个数组再做线性查找，列数 × 只读列数 的复杂度，还伴随大量临时对象。

**建议改法**：循环外一次构造 `Set`：

```js
const readonlySet = new Set(READONLY_COLUMNS_NAME.map(s => String(s).toLowerCase()));
// 循环内
const isReadonly = readonlySet.has(String(colName).toLowerCase());
```

**验收**：渲染函数里不再出现 `.map(` 于循环体内；40 列时表头渲染时间下降（待实测）。

---

### B10 静态资源没有版本号，部署后吃旧缓存

**根因**：`SheetDemoForTable.html:10-18` 中只有 `SheetDemoForTable.js?ver=1.002`（第 13 行）带版本，`Cmsdn_Sheet.js`、`TableInfo.js`、`Common.js`、三个 CSS 全部裸引用。改完 `Cmsdn_Sheet.js` 上线后，用户浏览器仍可能用旧缓存，出现“代码已改但现象没变”的假故障（尤其 IE/内嵌浏览器）。

**建议改法**：统一加构建号，例如 `Cmsdn_Sheet.js?v=20261130`，或由后端在模板里注入 `{version}`；并给 `.css` 同样处理。

**验收**：发布后 DevTools Network 中所有本地 js/css 请求都带 `?v=`，响应为 200 而非 304 缓存命中。

---

## 4. C 类：安全

> 前提：前端一切参数都不可信。这里的每一条都要求**服务端配合**，前端改动只是“减少误导”。

### C1 表名/DbKey/where 全由前端决定

**风险**：`DbKey`、`G_DB_TABLE_NAME`、`user_id`、`whereObjs`（列名 + 值）全部来自父页参数或输入框，直接进 `WebService_MsSqlserver`。若服务端用字符串拼接 SQL，等于开放了**对任意表的读取与增删改**（任意 `WHERE` 注入、`DROP`/`UNION` 探测）。

**建议改法**：
1. 服务端维护**可维护表白名单**（`DbKey + tableName` 组合），不在白名单直接拒绝；
2. `whereObjs` 的列名必须存在于该表元数据中（防注入），值一律走参数化（`SqlParameter`）；
3. `user_id` 不信任前端值，以服务端会话/Windows 认证为准；
4. 前端把“表名”当业务键而非安全边界。

**验收**：用篡改后的请求（`tableName=sys.objects`、`whereObjs=[["1=1) OR 1=1--"]]`）直调接口 → 被拒绝并记录日志。

---

### C2 `eval` 使用点

见 **A8**。`eval` 在动态拼串场景下等价于“任意代码执行”，即便当前是死代码也应删除，避免以后被数据驱动。

**验收**：`grep -n "eval(" Cmsdn_Sheet.js` 无结果。

---

### C3 错误信息泄露

见 **A12**。弹窗里出现 `message.responseText`（IIS 的 500 详情、堆栈、SQL 语句、甚至连接串）属于典型的敏感信息泄露。

**建议改法**：用户侧只给“操作失败 + 联系管理员 + 时间戳/日志号”；详情 `console.error` 或上报服务端日志。

---

### C4 `postMessage(..., "*")` 与已注释的监听

**根因**：父页（如 `GKL_CHK_MENU.js:94`、`RW_CHK_MENU.js:94`）用

```js
win.postMessage(..., "*");     // 任意源可接收
```

而子页 `SheetDemoForTable.js:74-75` 的 `window.addEventListener('message', ...)` 已被整块注释。结果是：**通信机制处于“半残”状态**——要么彻底删掉，要么正确实现。

**建议改法**：
- 若不需要：删掉父页的 `postMessage`；
- 若需要：父子页都把 `targetOrigin` / `event.origin` 收紧到本站具体 origin，并对 `event.data` 做结构校验。

**验收**：全工程不再出现 `postMessage(..., "*")`；若保留通信，跨源页面发送时子页不会处理。

---

### C5 【删除DB所有数据】的默认值与权限

**根因**：`SheetDemoForTable.js:7` 中 `G_DelAll_DB_Data_Btn` 缺省为 `true`（按钮默认可见）；点击后只有一次 `confirm`（`:271-308`），没有角色/口令校验，且该操作直接清表。

**建议改法**：
1. 默认改为 `false`，必须父页显式传 `true` 才显示；
2. 二次确认 + 输入表名确认（防误点）；
3. **服务端**校验调用者是否有该表删除权限，并写操作日志（谁、何时、删了多少行）。

**验收**：不传该参数时页面无此按钮；无权限账号调用接口被拒并留痕。

---

### C6 列样式字符串拼进 `<style>`

**根因**：`Cmsdn_Sheet.js:890-936` 把 `this.o_columns[columnName].style` / 列元数据里的样式串拼接成 `.c{idx} {key: value; ...}`，最后 `this.ColStyle.innerHTML = arrColStyle.join("\n")`（`#myStyles`）。若这些值来自服务端元数据表（可被业务人员编辑），则可能注入 `}` 做样式逃逸，或 `url(javascript:...)`、`expression(...)`。

**建议改法**：白名单化——只允许 `color/background/font-weight/font-size/text-align/width` 等属性，值用正则限制（`#[0-9a-f]{3,8}|rgb(...)|\d+(px|em|%)|bold|normal|left|center|right`），其余丢弃并 `console.warn`。

**验收**：把某列的样式改成 `red;} body{display:none`，页面不受影响且有告警。

---

## 5. D 类：可维护性 / 架构

### D1 30+ 个全局变量

**根因**：`SheetDemoForTable.js:1-24` 直接 `var` 出一堆全局（`G_*`、`DbKey`、`arrTableInfo`、`sheet`…），加上 `Cmsdn_Sheet.js` 里的 `arrTableInfo`/`isDebug`，构成隐式共享状态。任何 `<script>` 都能读到/改掉，且 `sheet` 这类变量名极易与别的页面撞车（本工程同目录还有 `SheetDemo.js` 等多个 Sheet 页面）。

**建议改法**：

```js
// 单文件内保持可读，对外只暴露一个命名空间
const SheetPage = (function () {
    const state = { guid: "", dbKey: "", tableName: "", pageSize: 30, fixWhere: [], showCols: [], sheet: null };
    // ...内部函数都读写 state...
    return { init: init, getState: () => state };
})();
```

**验收**：`window` 上不再出现 `G_pageSize`、`sheet` 等通用名；多页面共存不冲突。

---

### D2 页签状态重设与按钮显隐两套重复逻辑

**根因**：初始化时（`SheetDemoForTable.js:128-167`）逐项设置 `G_*`/按钮；页签点击时（`:842-894`）又写了一遍几乎相同的分支。两处一旦不同步，就出现“切了页签但按钮状态/页大小没变”的问题（`G_FixWhere` 就是这么漏掉的，见 A3）。

**建议改法**：抽出唯一入口 `applyTabState(param)`，初始化与切换都只调它。

```js
function applyTabState(param) {
    G_DB_TABLE_NAME        = param["表名"];
    G_pageSize             = normalizePageSize(param["G_pageSize"]);
    G_FixWhere             = normalizeFixWhere(param["G_FixWhere"]);
    G_SHOW_COLS            = param["G_SHOW_COLS"] || [];
    G_IsNoUpd              = param["G_IsNoUpd"] !== false;   // 默认只读
    $("#btnDelAllData").toggle(!!param["G_DelAll_DB_Data_Btn"]);
    $("#btnMakeKariPlan").toggle(!!param["G_KariPlan_Btn"]);
    // ...
    $("#selpageSize").val(String(G_pageSize));
    $("#tableName").text(G_DB_TABLE_NAME);
}
```

**验收**：删掉其中一处逻辑后功能仍完整（即只有一份真的在跑），A→B→A 切换后所有按钮/页大小/过滤条件都正确。

---

### D3 魔法字符串与数字

| 位置 | 值 | 建议 |
|---|---|---|
| `SheetDemoForTable.js:708` | `"WebService_MsSqlserver"` / `"GetTableInfoAndData"` | 常量 `API.MS = { svc: "...", getData: "..." }` |
| 多处 | `setTimeout(..., 500)` | `const FAKE_DELAY = 0`（或删除） |
| `Cmsdn_Sheet.js:698` | `let start_r = 100;` | 说明“空白行起始行号”语义，命名常量 |
| `SheetDemoForTable.js:1-24` | `30`（默认页大小） | 与 `<select>` 选项联动生成，避免两处不一致 |

**验收**：改动接口名/默认页大小时只需改一处。

---

### D4 死代码清理

| 对象 | 位置 | 情况 |
|---|---|---|
| `ChangePage(pageNumber)` | `SheetDemoForTable.js:478-495` | 定义后**无任何调用**（翻页走 `:499-560` 的按钮逻辑） |
| `G_DataSourceServ` | `:10`、`:156-157` | 读进来后**从未使用** |
| `#btnAddEmptyRow` | `html:111`、`js:570-579` | 内联 `display:none`，且没有任何代码让它显示 → 功能不可达（要么给开关，要么删） |
| `bodyScroll` / `bodyScrollIsRuning` | `Cmsdn_Sheet.js:486-519` | 绑定语句在 `:692` 已注释；且内部是“滚到底再 `renderMs(true)` 重渲染同一批数据”的旧方案，启用会与 B1/B4 叠加成灾难 |
| `renderMs(startFlg)` | `Cmsdn_Sheet.js:1061` | 形参 `startFlg` 从未使用 |
| `ArrowUp` 分支 | `Cmsdn_Sheet.js:648-650` | `else if (event.key == 'ArrowUp') { alert(); ... }` —— 裸 `alert()` 会弹出 `undefined` 并阻塞 |
| `containsThead` 变量 | `Cmsdn_Sheet.js` `renderHeader` 内 | 赋值后未使用 |

**验收**：删除后全流程回归通过；`grep` 上述符号无残留。

---

### D5 `TableInfo.js` 手写映射 + 重复键

**根因**：`TableInfo.js` 用两张巨大的字面量对象手工维护“表名→日文名”“列名→日文名”。其中存在**重复键**（如 `temp_id` 在 `:21` 与 `:27`、`xingfan` 在 `:20` 与 `:29`），后者静默覆盖前者，排序/维护都很痛苦，新增表必须改代码再发布。

**建议改法**：
1. 立刻去重（重复键用脚本扫一遍，或 `eslint no-dupe-keys` 自动发现）；
2. 中期改为**服务端返回 DisplayName**（`GetTableInfoAndData` 的 `Table0` 里加 `DisplayName`），前端只管兜底；
3. 若短期不能改后端，也可把映射挪到 JSON 文件，按需加载，避免首屏加载几十 KB 的死数据。

**验收**：`TableInfo.js` 内无重复键（lint 通过）；新增表无需改 JS。

---

### D6 `Sheet` 类过大

**根因**：`Cmsdn_Sheet.js` 1100+ 行，**constructor 里就写了近 700 行**（事件处理 + DOM 构造函数全塞在构造器内以 `this.xxx = function` 形式定义）。后果：每次 `new Sheet()` 都要重新创建这几十个闭包函数（2 万格场景下这些闭包还被逐格引用）、无法被单测、IDE 里跳转困难。

**建议改法**：拆成类方法 + 独立模块：

```js
class Sheet {
    constructor(rowCount, columnCount) { this.initState(rowCount, columnCount); this.bindEvents(); }
    // 事件
    tdClick(e, r, c) { ... }
    tdMouseDown(e, r, c) { ... }
    CellKeySousa(e) { ... }
    // 渲染
    render() { this.renderHeader(); this.renderBody(); }
    renderHeader() { ... }
    renderBody() { ... }
}
// 校验/导出/剪贴板各自独立文件：sheet.validator.js / sheet.exporter.js / sheet.clipboard.js
```

**验收**：constructor 长度 < 60 行；`Sheet` 的方法可被单测直接调用。

---

### D7 无自动化测试

**现状**：全工程未见测试工程/脚本，所有验证靠手工点。上面 A2（校验）、A3（where 组装）、A10（导出列）这些都是**纯逻辑**，最值得也最容易覆盖。

**建议**：引入 `Jest + jsdom`，先补 3 个用例组：

```js
// 1) validateValue：每种 SQL 类型各 2 条（合法 / 非法），要求“绝不抛异常”
// 2) buildWhereObjs(filterTxts, fixWhere)：断言输出是 [[name, value], ...]，且对象形态的 fixWhere 也生效
// 3) buildExportRows(tableInfo, rows, showCols)：断言列数与表头一致
```

E2E 用 Playwright 覆盖一条主流程：打开页面 → 切换页签 → 筛选 → 改一格 → 更新 → 刷新确认落库。

**验收**：`npm test` 可运行且覆盖上述 3 组；CI（若有）拉取时执行。

---

### D8 未见 lint / format 约束

**现状**：未见 `.eslintrc*` / `.prettierrc*` / `package.json` 配置；代码中混用 `var/let/const`、`==`/`===`、缩进不一致，`eval`、`async:false` 这类高危写法无人拦截。

**建议**：加 ESLint（`eslint:recommended` + 自定义规则禁用 `eval`、`no-sync`、`no-undef`——`textToCopy`、`a` 这类错误 `no-undef` 能直接抓到），配 Prettier 统一格式。

**验收**：`npx eslint .` 对新增代码 0 error；`textToCopy` 未定义这类问题在提交前就被拦下。

---

## 6. E 类：UI / UX / 无障碍

### E1 三层嵌套 table 布局 + `#tableName` 固定 1000px

**根因**：`SheetDemoForTable.html:40-130` 用 `<table class="page_header">` → `<table class="page_header2">` → `<table>` 三层嵌套搭“顶部操作面板 + 页数面板”；`SheetDemoForTable.css:57-63` 给 `#tableName` 写死 `min-width: 1000px; display: flex;`。后果：小窗口/低分辨率（本现场常见 1024×768 工控屏）必然出现横向滚动条，且页签会跑到屏幕外。

**建议改法**：整块换成 flex/grid 单层容器，`#tableName` 去掉 `min-width`，改用 `flex-wrap: wrap`；页签区允许横向滚动（`overflow-x:auto`）。

**验收**：1024×768 下所有按钮与页签可见可点，无横向滚动条。

---

### E2 登录者区域 `position:fixed` 压住页签

**根因**：`SheetDemoForTable.html:54`

```html
<div style="display:inline-block;padding-right:30px;float:right;position:fixed;">
```

`float:right` 与 `position:fixed` 同时用，`fixed` 会把它钉在视口坐标（未指定 top/right，实际固定在初始位置），窗口缩放或页签变多时**直接覆盖在页签上**，点不到后面的页签。

**建议改法**：放进顶部 flex 容器右侧，去掉 `position:fixed` 与 `float`；或显式 `top/right` + 给页签区留出右侧空间。

**验收**：页签数量从 3 个增加到 10 个，登录者信息都不遮挡任何页签。

---

### E3 `#loading` 一开始就是可见的，且靠 JS 才关

**根因**：`SheetDemoForTable.css:167-180`

```css
#loading {
    /*display: none;*/      /* ← 初始隐藏被注释掉了 */
    min-height: 1000px;
    position: absolute;
    z-index: 100;
    opacity: 0.5;
}
```

也就是说：**页面一打开，半透明遮罩就盖在上面**，只有当 JS 执行到 `HideLoading()` 才消失。一旦初始化抛异常（A1/A2 都会），用户看到的就是“整页灰掉、什么都点不了”，且没有任何错误提示 —— 这是现场报“画面卡住”的最常见形态。

同时 `#debugDiv` 的 `z-index:10000` 与遮罩 `z-index:100` 层级关系混乱（调试窗会盖在遮罩上）。

**建议改法**：
1. CSS 恢复 `display: none;`，`ShowLoading()` 里 `style.display = "block"`；
2. 加载遮罩换成 `position: fixed; inset: 0; width/height:100%`，不要用 `min-height:1000px` 撑；
3. 加兜底：`window.onerror` / `unhandledrejection` 时强制 `HideLoading()` 并提示。

**验收**：把 `BindData` 人为改成抛异常，页面仍能看到表头并有错误提示（而不是一片灰）。

---

### E4 交互全靠 `alert/confirm`

**现状**：`SheetDemoForTable.js` 里 6 处 `alert`（`:187/353/373/381/401/405`）、6 处 `confirm`（`:179/232/273/312/591/612`），`Cmsdn_Sheet.js` 里还有复制与 `ArrowUp` 的 `alert`。这些是**阻塞式**对话框：加载遮罩期间弹出会叠加，用户必须逐一点掉，批量操作体验极差，且部分内嵌浏览器（WebBrowser 控件）对 `confirm` 的表现不一致。

**建议改法**：抽一个 `notify(type, msg)`（toast）+ `confirmAsync(msg)`（Promise 化自定义对话框），全工程替换；关键操作（删全部数据）用“输入表名确认”的强确认组件。

**验收**：批量更新 20 行只弹 1 次汇总提示；无阻塞式 `alert`。

---

### E5 无障碍（键盘 / 读屏）

- 表头排序是 `<img class="sort_img1">`/`sort_img2`（`▲▼` 文本或图标），无 `aria-sort`、无可聚焦语义 → 键盘用户无法排序；
- 单元格 `tabindex="1"`（见 B2）导致焦点顺序混乱；
- `#page_number` 是 `<input type="number">` 但无 `<label>`，读屏只念“数字输入框”；
- 页签是 `<div class="menu_tab">` 而非 `role="tab"`。

**建议改法**：排序按钮改 `<button aria-sort>`；页签用 `role="tablist"/"tab"`；输入框补 `aria-label`；焦点移动用 roving tabindex。

**验收**：全程仅用键盘可完成“切页签→筛选→排序→改值→更新”；读屏可读出表头与页签含义。

---

### E6 `#debugDiv` 残留占位文本

**根因**：`SheetDemoForTable.html:139-141` 里的 `#debugDiv` 内含 `fffaaaaaaaaaaaaaaaaaaa` 之类占位文本，虽然初始化时 `isDebug=false` 会被 `hide()`，但：
- 首屏有短暂闪现；
- 生产环境没必要下发这个调试容器。

**建议改法**：默认 `display:none`，仅在 `?debug=1` 时插入该 DOM。

**验收**：正常进入页面不出现任何调试区域闪烁。

---

### E7 文案中/日混排且硬编码

**现状**：同一个页面里混着“行目”“修正”“一览中”（日）与“删除DB所有数据”“清空条件”（中），全部硬编码在 JS/HTML 中。

**建议改法**：抽 `messages.js`（键值对）或后端下发；统一一种表述风格。

**验收**：文案集中在一个文件，改文案不需要动逻辑代码。

---

### E8 文档基础信息缺失

**根因**：`SheetDemoForTable.html:2` 的 `<html>` 无 `lang`；`<head>` 无 `<meta name="viewport">`；关闭按钮用了内联事件 `<input type="button" value="关闭" onclick="window.close();">`（`:57`）。

**建议改法**：`<html lang="ja">`（按现场实际语言）、补 viewport、内联 `onclick` 改为 `addEventListener`。

**验收**：HTML 校验（如 `html-validate`）无该项告警。

---

## 7. F 类：后端 / 接口契约（需服务端配合）

> 后端 `WebService_MsSqlserver.asmx` 不在本仓库，以下按前端观察到的调用形态提出，落地前需与后端确认。

### F1 `Table0/Table1/Table2` 无名结构

**现状**：`GetTableInfoAndData` 用 `Table0` = 列信息、`Table1` = 数据行、`Table2` = 总数，前端全靠约定（`SheetDemoForTable.js:710-712`）。任何一方加字段/换顺序都会静默错乱，且 `pageSize=0` 时还要靠 `arrCount[0]["cnt"]` 这种 `DataSet` 风格取值。

**建议改法**：返回具名对象

```json
{ "columns": [...], "rows": [...], "total": 1234, "displayNames": {...} }
```

必要时提供新旧两版并存 + 前端灰度切换。

**验收**：前端不再出现 `Table0/Table1/Table2` 与 `arrCount[0]["cnt"]`。

---

### F2 无新增接口；更新结果无法定位失败行

**现状**：`UpdRows` 成功返回 `"OK"`、失败返回 `"NG"`（前端 `SheetDemoForTable.js:390-406` 只判断这个字符串），失败时用户只知道“失败了”，不知道哪一行哪一列；页面也没有 Insert 能力（见调用说明 10.14）。

**建议改法**：

```json
{ "result": "NG", "errors": [ { "pk": "...", "column": "xingfan", "message": "长度超限" } ], "updated": 12 }
```

前端据此高亮并定位到出错单元格。

**验收**：构造一条非法数据提交，界面能定位到具体单元格并提示原因。

---

### F3 无分页上限 / 超时 / 参数化说明

**现状**：接口接受任意 `pageSize`（含 `0`=全部），无超时与行数上限；`whereObjs` 的列名直接参与 SQL 组装。

**建议改法**：服务端强制 `pageSize <= 2000`（或按表配置），查询超时 30s，`whereObjs` 列名白名单 + 值参数化，并返回“是否被截断”标志。

**验收**：请求 `pageSize=1000000` 被服务端拒绝或截断并返回提示。

---

### F4 无并发控制

**现状**：更新时用主键 + `old_value` 定位行（前端 `Cmsdn_Sheet.js` 里 `_oldvalue`），但服务端并不校验“记录期间是否被别人改过”，两个人同时编辑同一行会互相覆盖（后写胜出）。

**建议改法**：用 `upd_date` 或版本号做**乐观锁**：`UPDATE ... WHERE pk=@pk AND upd_date=@old_upd_date`，`@@ROWCOUNT=0` 时返回“该行已被他人修改，请刷新”。

**验收**：两个标签页同时编辑同一行并分别保存，第二个人收到冲突提示而不是静默覆盖。

---

## 8. 本文引用的公共小工具（建议先补上）

上文多处用到 `isIntInRange` / `alert2` / `notify` / `normalizePageSize`，这些在当前代码里**并不存在**（`alert2` 只在 `JidouTemp.js` 里定义过，本页面未引用）。建议放到 `Common.js` 或独立的 `sheet-utils.js`：

```js
// 整数范围校验（空值放行）
function isIntInRange(value, min, max) {
    var s = String(value).trim();
    if (!/^-?\d+$/.test(s)) return false;
    var n = Number(s);
    return n >= min && n <= max;
}

// 页大小归一化：只接受下拉里存在的值，否则回落默认值
function normalizePageSize(v) {
    var allowed = [0, 30, 100, 200, 500, 1000, 2000];
    var n = parseInt(v, 10);
    return allowed.indexOf(n) >= 0 ? n : 30;
}

// 统一提示：第一版先用 alert，后续替换为 toast 时只改这里
function alert2(msg) {
    console.warn("[notice]", msg);
    window.alert(msg);
}

// 轻量 toast（无第三方依赖）
function toast(msg, ms) {
    var el = document.getElementById("__toast");
    if (!el) {
        el = document.createElement("div");
        el.id = "__toast";
        el.style.cssText = "position:fixed;left:50%;top:20px;transform:translateX(-50%);"
            + "background:#333;color:#fff;padding:8px 16px;border-radius:4px;z-index:100000;"
            + "font-size:14px;opacity:0;transition:opacity .2s;";
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(el.__t);
    el.__t = setTimeout(function () { el.style.opacity = "0"; }, ms || 2000);
}

// 全局兜底：任何未捕获异常都关掉 loading，避免“永久转圈”
window.addEventListener("error", function (e) {
    console.error("[global error]", e.message, e.filename, e.lineno);
    if (typeof HideLoading === "function") HideLoading();
});
window.addEventListener("unhandledrejection", function (e) {
    console.error("[unhandled rejection]", e.reason);
    if (typeof HideLoading === "function") HideLoading();
});
```

> 注意：`alert2` 与 `JidouTemp.js` 中的同名函数并存时，后加载者会覆盖前者。若两个页面可能共存，请改名为 `sheetAlert`。

---

## 9. 实施路线（建议三批）

| 批次 | 内容 | 目标 | 预估 |
|---|---|---|---|
| **第 1 批（止血）** | A1、A2、A3、A5、A11、E3 + §8 的 `alert2`/全局兜底 | 消灭“卡死无提示”“翻页后重复操作”“脏 sessionStorage” | 1~2 人日 |
| **第 2 批（性能/安全）** | B1、B2、B3、B4、B7、B10、A4、A6、A10、C1(前端部分)、C5、A12 | 1000 条/页可用、页面体积下降、危险操作收口 | 3~5 人日 |
| **第 3 批（重构）** | D1、D2、D6、D7、D8、A7/A8/A9/A13/A14、B5/B6/B8/B9、E1/E2/E4 | 可维护、可测试、可扩展 | 5~10 人日 |
| **需另立需求** | C1 服务端白名单、F1~F4、C5 服务端鉴权 | 安全与契约治理 | 与后端排期 |

**建议顺序说明**：先做 A5/E3（一次改动能立刻消除“翻页后行为异常/黑屏卡死”的现场抱怨），再做 B1+B4（性能收益最大），其余按批次推进。A4/A5/A6 体量极小的三条已按此顺序落地（A4→S16、A5→S10、A6→S17 三个闸门全绿）。

---

## 10. 改动影响面与回归清单

**`Cmsdn_Sheet.js` 是共用的**（本目录下 `SheetDemo.js`、`SheetDemoForTable.js` 等多个页面都引用它），改 A4/A5/A6/A8/A13/B1/B2/B4 这类核心代码时，**必须回归所有使用 Sheet 的页面**：

```powershell
# 找出所有引用 Cmsdn_Sheet.js 的页面
Select-String -Path *.html -Pattern "Cmsdn_Sheet\.js" | Select-Object Filename
```

回归清单（每个 Sheet 页面都过一遍）：

- [ ] 能正常打开、表头/数据列对齐、无控制台报错
- [ ] 翻页（前页/后页/直接输页码/改页大小）正常
- [ ] 筛选（表头 `.filter_txt`）与排序（▲▼）生效
- [ ] 单元格单击/拖选/`Ctrl+C` 复制/`Delete` 清空/直接粘贴录入
- [ ] 修改后【更新】成功，刷新后数据仍在
- [ ] 【删除选择行】【删除本页所有行】行为符合预期（含取消路径 loading 关闭）
- [ ] 【导出 Excel】列数/内容正确
- [ ] 连续翻页 30 次后：`document.querySelectorAll('#sheetTable colgroup').length === 1`、`document` 的 keydown 监听数不增长
- [ ] 1024×768 分辨率下布局可用

---

## 11. 附：静态自查命令

在 `CmsdnSheetWebS` 目录下执行，可作为提交前自检：

```powershell
# 1) 高危写法
Select-String -Path Cmsdn_Sheet.js,SheetDemoForTable.js -Pattern 'eval\(|async:\s*false|\$\.parseJSON\(param'

# 2) 未定义变量常见点（配合 ESLint no-undef 更准）
Select-String -Path Cmsdn_Sheet.js,SheetDemoForTable.js -Pattern 'textToCopy|alert\(\)'

# 3) 死代码符号
Select-String -Path *.js -Pattern 'ChangePage|G_DataSourceServ|bodyScroll\('

# 4) 无版本号的静态资源
Select-String -Path SheetDemoForTable.html -Pattern '\.(js|css)' | Where-Object { $_.Line -notmatch '\?v=' }

# 5) 不安全的 postMessage（第二个参数为 "*"）
Select-String -Path *.js -Pattern 'postMessage\(' | Where-Object { $_.Line -match ',\s*.?\*.?\s*\)' }
```

> 提示：PowerShell 单引号内不做转义，以上正则按“字面量”使用；若在 cmd 下执行请改用 `findstr`。

---

## 12. 一句话结论

这套页面**功能是完整的**，主要风险集中在三处：
1. **异常路径没有兜底**（A1/A2/E3）→ 现场表现为“卡死、无提示”，用户只能刷新；
2. **每次 `new Sheet()` 都在全局累积监听**（A5/A6/A4）→ 翻页越多越慢、越容易重复执行；
3. **每格 8 个事件监听 + 整表重建**（B1/B4）→ 大页数下不可用。

按第 9 节的三批推进，第 1 批 2 人日即可消除最常见的现场故障；性能与安全在第 2 批解决；接口契约（F 类）需与后端另行排期。
