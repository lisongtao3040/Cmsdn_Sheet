# SheetDemoForTable 调用说明（通用表数据维护画面）

> 适用代码：`SheetDemoForTable.html` / `SheetDemoForTable.js`（?ver=1.005） / `Cmsdn_Sheet.js`（?ver=1.005） / `TableInfo.js` / `Common.js`
> 本文依据当前工作区源码静态整理，所有路径均指本目录下的同名文件。
> 文中提到的行号仅供定位参考（源码改动后会漂移），优先按**函数名 / 按钮 id** 搜索。

---

## 1. 概述

`SheetDemoForTable` 是这套 Cmsdn Sheet 前端的**通用表维护画面**：由调用方（菜单页/父页面）传入“哪台 DB、哪张表、哪些列、什么权限”，页面自动完成

- 取表结构 + 分页数据 → 渲染成类 Excel 网格（`Sheet` 类）
- 每列筛选（支持 `%` 通配）、点表头排序、分页
- 单元格编辑、Excel 批量粘贴、Ctrl+C 复制、Delete 清空、整行选择、行删除
- 增量更新回 DB（只提交改动行）、导出 `.xls`
- 可选的“假计划 / 真计划”业务按钮

一个画面可同时挂多张表 → 顶部生成多个页签（Tab）。

**不能当独立页面使用**：它依赖 `window.opener` 传参。A1 已修后直接双击 HTML 打开不会再白屏崩脚本，
而是在页头 `#msg` 提示“没有取到页面参数…”（见 10.1）。

想单独打开一张表看图：用本工程自带的调用页 `SheetDemoForTable_Menu.html`（它负责传参，见 5.4；默认库/表就是 `10.160.200.39 / sapfront_if_cooperation.m_temp`）。

---

## 2. 组成文件

| 文件 | 必需 | 作用 |
|---|---|---|
| `SheetDemoForTable.html` | ✔ | 页面骨架：工具条、`#sheetTable` 网格容器、`#tblExcel` 导出临时表、`#paste` 粘贴缓冲、`#myStyles` 动态样式 |
| `SheetDemoForTable.js` | ✔ | 参数接收（`resolveMainParam()`，A1）、Tab、绑定、增删改、导出（`OutputExcel()`）、计划按钮（`jumpToTab()`，约 1150 行） |
| `SheetDemoForTable.css` | ✔ | 页头 / Tab / 分页 / loading 遮罩样式 |
| `Cmsdn_Sheet.js` | ✔ | `Sheet` / `Cell` 类（渲染、编辑、选区）+ `WebMethod()` 同步 AJAX |
| `TableInfo.js` | ✔ | 表名/列名 → 日文汉字名（`G_Tables_Kanji_Name`、`G_Column_Kanji_Name`）、列样式 `G_Column` |
| `Common.js` | ✔ | `ShowLoading/HideLoading`、`isDebug`、`logToScreen`、`debounce` |
| `Cmsdn_Sheet.css`、`Button.css` | ✔ | 网格 / 按钮样式 |
| `Js/jquery.table2excel.js` | ✔（导出用） | 生成 `.xls` |
| `jquery-ui-1.13.2/*` | ✔ | 页面引入的 jQuery + jQuery UI（jQuery 由 `external/jquery/jquery.js` 提供） |
| `WebService_MsSqlserver.asmx` | ✔ | 后端数据服务（不在本工程内，需与页面同目录可访问） |
| `SheetDemoForTable_Menu.html` / `.js` | —（自测/调试用） | **现成的调用页（父页）**：填 DbKey/表名 → 预写 `sessionStorage[guid]` + `ParentMenuMainParam` → `iframe` 预览或新窗口打开；默认即打开 `10.160.200.39 / sapfront_if_cooperation` 的 `m_temp`（见 5.4） |

HTML 里这些 **id / class 不可删改**（JS 直接按 id 取）：`#tableName`、`#loading`、`#loadingSign`、`#page_number`、`#selpageSize`、`#allPages`、`#lblCount`、`#btnPrePage`、`#btnNextPage`、`#btnClearJouken`、`#btnAddEmptyRow`、`#btnDelRow`、`#btnDelAllRowsThisPage`、`#btnDelAllData`、`#btnUpd`、`#btnExcel`、`#btnMakeKariPlan`、`#btnKariPlanToRealPlan`、`#btnIkkatuToRealPlan`、`#hidSort`、`#aUser`、`#paste`、`#sheetTable`、`#debugDiv`、`#tblExcel`、`<style id="myStyles">`。

---

## 3. 调用前提（5 条，缺一不可）

1. **必须用 `window.open` 打开，且与父页同源**：子页从 `window.opener.ParentMenuMainParam` 取参数。
2. **URL 必须带 `guid`**（任意唯一字符串）：子页用它做 `sessionStorage` 的键，刷新/重开时复用参数。
3. **父页必须在 `window.open` 之前，把“对象数组”赋给 `ParentMenuMainParam`**（或预先把 JSON 写进父页 `sessionStorage[guid]`）。
   ⚠ 传 `JSON.stringify(...)` 字符串是不行的，必须是**对象数组**（`MainParam[0].DbKey` 这样访问）。
4. **后端 `WebService_MsSqlserver.asmx` 可用**，且页面与 `.asmx` 相对路径能对上（`WebMethod` 用相对 URL 调用）。
5. **目标表要有主键**：删除 / 更新是以主键列（`IsPrimaryKey`）为条件定位记录的。

---

## 4. 参数说明（MainParam 的每个元素）

`MainParam` 是**数组**：数组长度 = 生成的页签数，一个元素配一张表。第 0 个元素用于首次加载，点击其他页签时按该元素重设全局状态并加载第 1 页。

| 参数 | 必需 | 类型 | 代码内默认值 | 说明 |
|---|---|---|---|---|
| `DbKey` | ✔ | string | `""` | DB 连接标识（服务端 Web.config 的键名），例：`GKL_CHK_114`、`RW_CHK_114` |
| `G_user_id` | ✔ | string | `"test"` | 登录者。显示在右上“登录者”，更新时作为 `user_id` 传给后端 |
| `G_DB_TABLE_NAME` | ✔ | string | `"t_check"` | 物理表名 |
| `G_IsNoUpd` | — | bool | `true` | `true`=只读（隐藏 选择行删除 / 删除本页 / 更新）；`false`=可编辑。**想改数据必须显式传 false** |
| `G_pageSize` | 建议传 | number | 取 `#selpageSize` 当前值（HTML 初始为 `0`） | 每页条数。**只能是 `0`/`30`/`100`/`200`/`500`/`1000`/`2000`**（`0`=一页显示全部）。注意 `var G_pageSize = 30` 的声明值会被 `#selpageSize` 覆盖，实际以 select 为准；传其它值会因 select 无对应 option 导致 `NaN`（见 10.3）。A15 之后这一页只是**首批加载量**，往下滚会自动接着加载 |
| `G_scrollLoad` | — | bool | `true` | **滚动加载开关**（A15）：`true`=滚到占位区自动追加下一批，表头与已加载行不重建、改过的格子保留；`false`=回到"点【后页】才换页"。`G_pageSize: 0`（一次取全部）时本开关自动不生效 |
| `G_SHOW_COLS` | — | string[] | `[]` | 只显示这些列；`[]`=全部列 |
| `G_o_columns` | — | object | `{}` | 画面级列定制：`{ 列名: { attr:{...}, style:{...} } }`，attr 直接写到 `<td>`，style 生成 `.c{列号}` 样式。传数组/`null`/`undefined` 会退化成 `{}`（A1） |
| `G_FixWhere` | — | `[{name, value}]` 或 `{name: value}` | `[]` | 固定筛选条件（每次查询都带上）。**数组和对象两种写法都行**（子页用 `normalizeFixWhere()` 归一化成数组，A3 已修）；页签切换时会按当前页签重设 |
| `G_DelAll_DB_Data_Btn` | — | bool | `true` | 是否显示【删除DB所有数据】。默认就是 `true`，正式画面建议显式传 `false` |
| `btnMakeKariPlan` | — | bool | `false` | 显示【制作假计划】（调 `GetPlanHan`） |
| `btnKariPlanToRealPlan` | — | bool | `false` | 显示【假计划导入到真计划】（调 `SetKariToRealPlan`） |
| `G_Ikkatu_All` | — | bool | `false` | 显示【一括➡假计划➡真计划】 |
| `G_line_cd` | — | string | — | 父页会传，但子页 `SheetDemoForTable.js` **未使用**（仅 URL 保留） |
| `G_DataSourceServ` | — | string | `""` | 子页会读取，但**没有任何地方使用**（预留） |

> `G_SHOW_COLS`、`G_o_columns`、`G_pageSize`、`G_scrollLoad`、三个按钮开关、`G_FixWhere` 都在**切换页签时**按当前元素重新生效（A3 已修；早期版本 `G_FixWhere` 只在初始化时取第 0 个元素）。

---

## 5. 怎么调用（推荐写法）

### 5.1 调用流程图

```
菜单页(父)                                   SheetDemoForTable.html(子)
──────────                                   ─────────────────────────
GetParam() 组装参数对象 ──┐
ParentMenuMainParam = [参数,...]            $(ready) 里（不再在 script 加载时跑）：
window.open('...?guid=xxx')  ── guid ──▶    ① document.getElementById("sheetTable") 不存在 → 直接 return
                                            ② guid = ?guid
                                               sessionStorage[guid] 有（非空数组）→ MainParam = 它
                                               否则 → MainParam = opener.ParentMenuMainParam
                                                      并"只写非空数组"到 sessionStorage[guid]
                                               都取不到 → 写 #msg 提示 + return（不白屏）
                                            MainParamInit() 读取 [0] 的全局参数
                                            SheetInit()
                                              生成页签 → 100ms 后点击第 1 个页签
                                              BindData(1, G_pageSize) → GetTableInfoAndData
                                              Sheet.render() 画表头 + 数据
```

### 5.2 父页（菜单页）需要的最小代码

参照 `GKL_CHK_MENU.js` / `GN_CHK_MENU.js` 的写法：

```javascript
// ① 保存参数的全局变量（也可以在页面里引入 Js/ParentMenuCom.js，它只声明了这一句）
var ParentMenuMainParam;

// ② guid 生成（本工程各菜单页各自实现了一份，取一个即可）
function generateGUID() {
    var array = new Uint32Array(4);
    window.crypto.getRandomValues(array);
    return Date.now().toString(16) + '-' + array[0].toString(16);
}

// ③ 参数默认值 + 覆盖
function GetParam(source) {
    var target = {
        DbKey: 'GKL_CHK_114',   // 换成你的 DB 键
        G_user_id: '999999',    // 换成实际登录者
        G_IsNoUpd: false,       // false = 可编辑
        G_pageSize: 100,        // 必须是 0/30/100/200/500/1000/2000
        G_SHOW_COLS: [],
        G_o_columns: {},
        G_FixWhere: []
    };
    for (var key in source) {
        if (source.hasOwnProperty(key)) target[key] = source[key];
    }
    return target;
}

// ④ 打开画面（关键：先赋值 ParentMenuMainParam，再 window.open）
function OpenDataPage(paramsArray) {
    ParentMenuMainParam = paramsArray;                 // ← 必须是“对象数组”，不要 JSON 字符串
    var guid = generateGUID();
    window.open('SheetDemoForTable.html?guid=' + guid, '_blank');
}

// ⑤ 使用：按钮点击
$('#btnCheckList').click(function () {
    OpenDataPage([
        GetParam({ G_DB_TABLE_NAME: 't_check', G_IsNoUpd: true })
    ]);
});
```

**更稳的传参方式（推荐）**：把参数预先写进父页 `sessionStorage[guid]`，子窗口被 `window.open` 创建时会继承该 sessionStorage 副本，因此即使同一父页连续打开多个子窗口也不会“抢参数”：

```javascript
function OpenDataPage(paramsArray) {
    var guid = generateGUID();
    sessionStorage.setItem(guid, JSON.stringify(paramsArray)); // 子页优先读这里
    window.open('SheetDemoForTable.html?guid=' + guid, '_blank');
}
```

> 子页的读取顺序是：`sessionStorage[guid]` → 否则 `opener.ParentMenuMainParam`（并回写 sessionStorage）。两种方式都支持 Ctrl+F5 刷新后继续用（同一 tab、同一 guid）。

### 5.3 子页侧

**不需要改动**。`SheetDemoForTable.js` 第 42–65 行已经完成 guid/ sessionStorage / opener 的读取、`MainParamInit()` 和 `$(document).ready(SheetInit)`，第 896–898 行会在 100ms 后自动点击第 1 个页签开始加载。

### 5.4 现成的调用页：`SheetDemoForTable_Menu.html`

不想自己写父页时，直接用本工程自带的调用页（子页零改动）：

1. 通过 IIS / Visual Studio 访问（**不要双击 file://**）：
   `http://<站点>/CmsdnSheetWebS/SheetDemoForTable_Menu.html`
2. 页面默认参数已经指向目标库和表：

   | 项 | 值 |
   |---|---|
   | DbKey | `sapfront_if_cooperation_39`（服务端据此解析连接串 `Data Source=10.160.200.39; Initial Catalog=sapfront_if_cooperation; Persist Security Info=True; User ID=sa; Password=***;`） |
   | 表名 | `m_temp` |
   | 页大小 | 100 |
   | 模式 | 只读（`G_IsNoUpd: true`）；改成「可编辑」才出现 删除/更新 按钮 |
   | 登录者 | `999999` |

3. 打开即自动在下方 `iframe` 里加载 `SheetDemoForTable.html?guid=xxx`；
   顶部按钮：**【重新加载】**（改完参数按它或直接回车）、**【新窗口打开】**（等价于正式菜单页的 `window.open`）、**【清理参数缓存】**（删掉本 tab 里 `guid` 形状的 `sessionStorage`，避免脏参数累积）。
4. 传参实现与 5.2 一致：先 `sessionStorage.setItem(guid, JSON)`，再 `window.ParentMenuMainParam = 参数数组`，最后 `window.open/iframe`；
   `iframe` 与父页同源同 tab，所以走的是 `sessionStorage` 这条路（`iframe` 里的 `window.opener` 不是父页）。
5. 载入 3 秒后父页会数一遍子页 `#sheetTable tbody` 里的数据行：0 行则标红提示检查 `asmx / DbKey / 表名`。

---

## 6. 典型场景示例

### 6.1 单表只读查看（检查一览）

```javascript
OpenDataPage([
    GetParam({
        G_DB_TABLE_NAME: 't_check',
        G_IsNoUpd: true,                       // 只读
        G_SHOW_COLS: ['chk_id', 'temp_id', 'shengchan_pj', 'xingfan',
                      'syouhin_cd', 'make_no', 'chk_date', 'suu',
                      'chk_sya_cd', 'chk_sya_name', 'status', 'result', 'chk_kaisuu'],
        G_pageSize: 100
    })
]);
```

### 6.2 可编辑 + 固定条件 + 列样式

```javascript
OpenDataPage([
    GetParam({
        G_DB_TABLE_NAME: 'm_line',
        G_IsNoUpd: false,                     // 可编辑（出现 删除/更新 按钮）
        G_DelAll_DB_Data_Btn: false,          // 关掉【删除DB所有数据】
        G_pageSize: 200,
        G_FixWhere: [                         // 必须是数组！
            { name: 'line_cd', value: 'M' + line_cd + '%' }
        ],
        G_o_columns: {                        // 画面侧列定制
            kbn: {
                attr: { readonly: true },     // 直接写到 <td readonly=...>
                style: {                       // 生成 .c{列号}{...}
                    color: 'brown',
                    'font-weight': 'bold'
                }
            }
        }
    })
]);
```

> `G_FixWhere` 的 `value` 与列筛选框语义一致，支持 `%` 通配；最终 SQL 由服务端 `GetTableInfoAndData` 拼接，需与服务端确认细节。
>
> `G_o_columns.*.attr` 只是把属性**原样写到 `<td>` 上**（如 `readonly="true"`），`<td>` 本身没有 readonly 语义，所以**不会**真正限制编辑；要限制编辑请用第 9 章第 3 条的 `READONLY_COLUMNS_NAME` 或主键列。

### 6.3 多表页签（含计划按钮）

`MainParam` 有几个元素，顶部就有几个页签（页签文字取 `TableInfo.js` 的 `G_Tables_Kanji_Name`，未登记则显示英文表名）：

```javascript
OpenDataPage([
    GetParam({ G_DB_TABLE_NAME: 'm_data_cn_jp',  G_IsNoUpd: false, G_pageSize: 30,
               G_DelAll_DB_Data_Btn: true }),
    GetParam({ G_DB_TABLE_NAME: 'm_plan_sap',    G_IsNoUpd: false, G_pageSize: 30,
               G_DelAll_DB_Data_Btn: true, G_Ikkatu_All: false, btnMakeKariPlan: true }),
    GetParam({ G_DB_TABLE_NAME: 'm_chk_plan_gnfm_new_kari', G_IsNoUpd: false,
               G_pageSize: 0, btnKariPlanToRealPlan: true }),
    GetParam({ G_DB_TABLE_NAME: 'm_chk_plan_gnfm_new',       G_IsNoUpd: false,
               G_pageSize: 1000, G_DelAll_DB_Data_Btn: false })
]);
```

> 每个页签 `div` 的 `id` 就是表名（`SheetInit()` 里的 `div.setAttribute('id', G_DB_TABLE_NAME)`）。【制作假计划】/【假计划导入到真计划】按钮的“跳转”就是点这两个 id 对应的页签（`jumpToTab('m_chk_plan_gnfm_new_kari')` / `jumpToTab('m_chk_plan_gnfm_new')`），所以**这两张表还是要出现在上面的数组里**；万一没配到，A11 修复后会先 `HideLoading()` 再提示“跳转失败：本页面没有【…】页签”，不会再卡在 loading（见 10.8）。

---

## 7. 后端接口约定（WebService_MsSqlserver.asmx）

### 7.1 调用方式

`Cmsdn_Sheet.js` 的 `WebMethod(asmxName, functionName, param)` 固定这样调：

```
POST  <asmxName>.asmx/<functionName>
Content-Type: application/json;charset=utf-8
async: false            // ★ 同步请求，会阻塞 UI
body: JSON 字符串
返回: { "d": ... }      // 若 d 是 JSON 字符串会自动 parse
```

### 7.2 用到的服务方法

| 方法 | 请求参数（JSON） | 用途 / 触发 |
|---|---|---|
| `GetTableInfoAndData` | `{ DbKey, tableName, pageNumber, pageSize, whereObjs, sortStr }` | 取列信息 + 当前页数据 + 总件数（首次加载、翻页、筛选、排序、清条件、更新后重载） |
| `UpdRows` | `{ user_id, DbKey, tableName, updData: [{ key:{列:旧值}, value:{列:新值} }] }` | 【更新一览中的修正】；返回 `"NG"` 视为失败 |
| `DelRow` | `{ DbKey, tableName, keyObj: {主键列:值} }` | 【选择行删除】 |
| `DelRowsThisPage` | `{ DbKey, tableName, keyObjs: [{...}, ...] }` | 【删除本页所有对应DB的数据】 |
| `DelAllData` | `{ DbKey, tableName }` | 【删除DB所有数据】 |
| `GetPlanHan` | `{ DbKey }` | 【制作假计划】 |
| `SetKariToRealPlan` | `{ DbKey, user_id }` | 【假计划导入到真计划】 |

`whereObjs` 是二维数组：`[[列名, 筛选值], ...]`，来源是各列筛选框的值 + `G_FixWhere`；`sortStr` 形如 `"列名 ASC"` / `"列名 DESC"`（空串表示不排序）。

### 7.3 返回结构（`GetTableInfoAndData`）

| 键 | 内容 | 前端用法 |
|---|---|---|
| `Table0` | 列信息数组，每项至少含 `ColumnName`、`IsPrimaryKey`、`DataType`、`DataLength` | 生成表头、判断主键/只读、长度与类型校验 |
| `Table1` | 行数据数组，元素是 `{ 列名: 值, ... }` 对象 | 逐格绑定到 `Sheet.cells` |
| `Table2` | 计数数组，形如 `[{ cnt: 1234 }]` | 算总页数 / 总件数 |

前端用到的列字段（服务端务必提供）：`ColumnName`、`IsPrimaryKey`（bool）、`DataType`（如 `nvarchar`/`int`/`datetime`）、`DataLength`（number，0 或 null 表示不限）。

### 7.4 值约定

- 行对象按**列名原样**取值（`arrTableData[r-1][ColumnName]`），列名大小写要与返回的 `Table0` 一致；
- `null` 在更新时会被当成空串 `""` 提交；
- 主键列在更新时用“修改前的值”（`old_value`，渲染时记录）做定位条件。

---

## 8. 画面操作说明（使用方视角）

| 操作 | 说明 |
|---|---|
| 页签 | 顶部绿色页签 = 每张表；点击切换（`G_IsNoUpd`/显示列/页大小/列样式/按钮都随页签切换，`G_FixWhere` 除外） |
| 前页/后页/页码/页大小 | 页码输入框回车或 `change` 立即重查；页大小改动后重查当前页 |
| 列筛选 | 表头第 2 行的输入框，`%` 为通配符，输入 `''`（两个单引号）表示空值；改动后自动重查当前页 |
| 排序 | 点表头的 ▲ / ▼，写入 `#hidSort = "列 ASC/DESC"` 后重查 |
| 清空条件 | 清掉所有筛选与排序，回到第 1 页 |
| 编辑单元格 | 点击单元格进入编辑（`contenteditable`）；改动单元格变黄，行记入 `changedRows` |
| 只读列 | 固定只读：`ins_user`、`ins_date`、`upd_user`、`upd_date`、`chk_date`；以及所有主键列（红色/蓝色 + 灰底）。空白行不受此限制 |
| 粘贴 | 从 Excel 复制后点目标单元格 Ctrl+V：按 `\t`（表格）或 `,`（CSV）拆分，超出范围会自动新增行 |
| 复制 | 拖选多个单元格后 Ctrl+C，按 `\t` / `\r\n` 输出 |
| Delete | 清空选中区域（只读列跳过） |
| 行选择 | 在最左侧行号列（`th1`）按住向下/向上拖动，可整行选中（多行可连选），配合【选择行删除】 |
| 选择行删除 | 删除当前页中选中的行（按主键），带 confirm |
| 删除本页所有对应DB的数据 | 删除当前页所有记录（按主键），带 confirm |
| 删除DB所有数据 | 删除该表全部数据（`DelAllData`），默认可见，**危险** |
| 更新一览中的修正 | 只提交有改动的行；提交成功后重载当前页并提示“更新完了” |
| 导出 | 生成 `表汉字名_<时间戳>.xls`（时间戳为 ISO 字符串去掉 `-`/`:`/`.`，例如 `20261130123045T123Z`），内容是**当前页**数据 |
| 计划三按钮 | 【制作假计划】/【假计划导入到真计划】/【一括➡假计划➡真计划】，由参数控制显隐；“跳转”= 点击同名页签，见 10.8 |
| 关闭 | 右上角【关闭】= `window.close()` |
| loading | 每次查询/更新都有遮罩 + 转圈（`#loading`），且内部有固定 500ms 延时 |

> `追加100空白行` 按钮在 HTML 里是 `display:none`，代码中也没有显示它的地方，属于未启用的开发用功能。

---

## 9. 定制点（不改核心也能改外观/权限）

1. **表名、列名的显示文字**：`TableInfo.js`
   - `G_Tables_Kanji_Name[表名] = '页签文字'`（未登记时页签显示英文表名）
   - `G_Column_Kanji_Name[列名] = '列标题'`（未登记时显示英文列名）
2. **列的通用样式**：`TableInfo.js` 的 `G_Column[列名] = { type: ..., style: { ... } }`，会生成 `.c{列号}{...}`。
3. **只读列**：`SheetDemoForTable.js` 顶部的 `READONLY_COLUMNS_NAME`（全局生效）。
4. **画面级列定制**：传参 `G_o_columns`（`attr` 写 `<td>` 属性，`style` 写 CSS），优先于 `G_Column`。
5. **样式/主题**：`SheetDemoForTable.css`（页头、页签、分页、loading）、`Cmsdn_Sheet.css`（网格、行号列）、`Button.css`。
6. **新增业务按钮的标准做法**（照 `btnMakeKariPlan` 抄）：
   - `SheetDemoForTable.html` 加 `<input type="button" id="btnXxx" style="display:none;" />`
   - 新增参数 `G_btnXxx`（默认 `false`），并在页签切换处（`SheetInit()` 内的 `$(div).click(...)`）赋值
   - `SheetInit()` 里绑 `click`（参考 `$("#btnMakeKariPlan").click`）
   - `MsPageload()` 里按标志显隐
7. **新增一张表**：理论上零改动——只要服务端的 `DbKey` 能访问该表、`GetTableInfoAndData` 能返回列信息；想让页签/列头显示汉字名，再改 `TableInfo.js`。
8. **首屏默认页大小**：不传 `G_pageSize` 时会取 `#selpageSize` 的初始值（HTML 里第一个 option 是 `0`，即“全部”）。想固定默认值，改 HTML 的 `<option selected>` 或始终显式传参。

---

## 10. 常见问题 / 已知坑（FAQ）

### 10.1 直接双击打开 HTML：白屏 / 表头空白
（A1 已修）历史原因：旧版在脚本顶层就执行 `MainParamInit()`，而 `MainParam` 来自 `sessionStorage[guid]` 或
`opener.ParentMenuMainParam`，直接打开两者都没有 → 顶层 `TypeError`，整页脚本停摆。
现在：初始化被下沉到 `$(document).ready` 并有 `#sheetTable` / `guid` / "非空数组" 三重守卫，
取不到参数**不再白屏崩脚本**，而是在页头 `#msg` 显示
"没有取到页面参数：请从菜单页用 window.open('...?guid=xxx') 打开…" 并安静退出。
解决：还是从父页 `window.open('...?guid=xxx')` 打开（见第 5 章）；只是想单独看表结构可以先用
`_test/TestCaseRunner.html`。

### 10.2 从某个菜单页打开也失败
检查该菜单页是否在 `window.open` **之前**执行了 `ParentMenuMainParam = [ {…}, … ]`。
现状：`GKL_CHK_MENU.js`、`GKL2_CHK_MENU.js`、`GN_CHK_MENU.js`、`PZ_CHK_MENU.js`、`RW_CHK_MENU.js` 有设置（第 142 / 84 行附近）；**`ZX_MS_MENU.js`（第 55–77 行）和 `AutoMakeJavaCodeMenu.js`（第 60–90 行）没有设置**，从这两个页面打开会拿不到参数。

### 10.3 传了 `G_pageSize` 结果表格空/异常
`G_pageSize` 最终会写进 `<select id="selpageSize">`，只认 `0/30/100/200/500/1000/2000`。传 `50` 之类的值时 `select` 无对应 option，`val()` 取不到 → `parseInt(null)` = `NaN` → 分页/行数计算出错。
解决：只用上述 7 个值；要改默认值就同时改 HTML 的 option。

### 10.4 固定条件不生效 / 切页签条件串台
- `G_FixWhere` **数组、对象两种写法都行**（A3 已修）：`[{ name:"status", value:"1" }]` 或 `{ status: "1" }`，
  子页由 `normalizeFixWhere()` 统一归一化成数组，非法项（没有 `name`）直接丢弃。
- 页签切换时会按**当前页签**的元素重新赋值 `G_FixWhere`（A3 已修），不会再出现"切到页签 B 还在用页签 A 的条件"。
- 仍是老现象时自查两点：① 传进来的 `value` 是否为空串/`undefined`（空值也会作为条件发出）；
  ② `name` 是否写成了显示名而不是物理列名。

### 10.5 点【更新】后一直转圈 / 没有提示
（A2 已修，下面是历史现象，留作排查线索）
旧版 `validateValue()`（`:654-690`）对未列举的 SQL 类型会 **直接 `throw`**，异常发生在 `setTimeout` 里 →
`HideLoading()` 不执行、也无弹窗；`char/nchar` 还被要求长度必须为 1（与 SQL 语义不符）。
现在：
- `validateValue()` 覆盖字符串 / 数值 / `bit` / 日期时间 / `time` / `uniqueidentifier` /二进制等类型，
  类型名先 `split("(")[0]` 再小写（`varchar(50)` 也认），**未知类型一律放行**（由数据库给出真正的错）；
- 长度校验由 `charLimitOf()` 按"字符数"判断，只对字符串列生效；
- `#btnUpd` 的处理里 `UpdateData()` 在 `try` 中、`HideLoading()` 在 `finally` 中，异常会写 `#msg` + 控制台。

排查"还是转圈"：看控制台 `[Sheet]` 前缀的日志；若 `#loading` 元素被别的样式隐藏/删除，`HideLoading()` 也会抛。

### 10.6 页签/列头显示英文
`TableInfo.js` 没登记：页签看 `G_Tables_Kanji_Name`，列头看 `G_Column_Kanji_Name`（见第 9 章第 1 条）。

### 10.7 导出的内容不对
- 只导出**当前页**（`arrTableData`），不是筛选后的全量——要全量就把每页条数切到 `0`（全部）再导；
- 传了 `G_SHOW_COLS` 时的**列错位已在 A10 修掉**：`OutputExcel()` 现在先算一份 `colIdx`（可见列下标），
  表头与数据行都用它取值；导出后 `#tblExcel` 会在 `finally` 里被清空并 `hide()`（CSS 里也默认 `display:none`）。
  如果又出现错位，先确认 `OutputExcel()` 里"表头循环"和"数据行循环"是不是还在共用同一个 `colIdx`（静态用例 S25 会守这条）。

### 10.8 计划按钮点“确定”后画面卡住 / 没有跳页
所谓“跳转”其实是**点击同名页签**：`SheetInit` 给每个页签 `div` 设了 `id = 表名`，
所以 `m_chk_plan_gnfm_new_kari`（假计划）/ `m_chk_plan_gnfm_new`（计划）只有在 `MainParam` 里**确实包含**这两张表时才有效。
**A11 已修**：三个计划按钮统一走 `jumpToTab(页签名)` —— 目标页签不存在时先 `HideLoading()` 再弹出
"跳转失败：本页面没有【…】页签…"，不会再出现"点了确认，画面一直转圈只能刷新"；
`一括➡假计划➡真计划` 里 `UpdateData()` 返回 `false` 时也会关遮罩。
仍建议：要么保证页签数组里带上这两张表（`ZX_MS_MENU.js` 就是这么用的）；要么再把跳转改成
`window.open('计划画面.aspx')` 或回调父页。

### 10.9 其它页面打开时报 `SheetDemoForTable.js` 的错误
`AutoMackJavaTestFacade.html`、`AutoMackJavaDomainCodeXML.html`、`AutoMackJavaTestFacadeXML.html`、`AutoMackJavabatchfacadePDPFacade.html`、`AutoMakeJavaCodeMenu.html` 里 `<script src="SheetDemoForTable.js">` 是**原样引入**的（`AutoMakeJavaServiceFacade.html` 里已注释），这些页面没有 `guid`/`opener` 参数 → 加载即报错（不影响其它脚本执行，但控制台报错）。
解决：把这些页面里的引用删掉/注释掉，或在 JS 顶层加保护（见第 11 章第 1 条）。

### 10.10 大表打开很慢 / 卡死
- 不传 `G_pageSize`（=0）会把全表一次性取回并渲染（`rowCount = 总数 + 1`）；
- 每次查询/翻页都固定 `setTimeout(…, 500)` + `WebMethod` 的 `async:false`（同步 AJAX），UI 会明显停顿。
建议：始终显式传 `G_pageSize`，并对大表限制每页条数。
> A15 之后：只有**首批**会卡一下，往下滚是按批追加的（30 条/页时每批的渲染量很小）；
> 想彻底不卡，把 `G_pageSize` 调小（如 `30`），并考虑后续把 `WebMethod` 换成异步（第 11 章第 6 条）。

### 10.11 同一个父页连续打开两个子窗口，参数可能串
因为子页读的是 `opener` 上的**同一个**全局 `ParentMenuMainParam`，若第一个子页还没加载完父页又打开了第二个，两者可能拿到同一份（后者）参数。
建议：改用 5.2 的 `sessionStorage[guid]` 预写方式。

### 10.12 子页刷新后参数还在吗
在。同一标签页刷新会保留 `sessionStorage[guid]`；但**手工关闭后再从别处新开**时，需要重新由父页设置参数（guid 不同或 opener 不同）。
⚠ 这个坑在 **A1 修复**后已经不存在：`resolveMainParam()` 只在取到"非空数组"时才 `writeMainParamToSession()`，`JSON.parse` 也包了 `try`（脏键顺手清掉）。如果现场还留着旧版本写进去的脏数据，换一个新的 `guid` 重新打开，或在该标签页控制台执行 `sessionStorage.clear()` 即可。

### 10.13 `line_cd`、`G_DataSourceServ` 没用
`SheetDemoForTable.js` 不读取 `line_cd`（只认 `guid`）；`G_DataSourceServ` 读取后没有任何使用点。都不必传。

### 10.14 没有“新增记录”的能力
前端只调用 `UpdRows` / `Del*`，**这个老页面没有 Insert 能力**；`追加100空白行` 产生的行值是占位符 `"行|列"`，保存时 `old_value` 为空，是否落库取决于服务端对空主键的处理。

> 注：Canvas 版（`CanvasSheetForTable.*`）已经补上了新增能力 —— 服务端 `WebService_MsSqlserver.InsRows`
> 显式列名 + 参数化插入（identity / 计算列跳过、整批一个事务），画面上追加出来的行保存时会 INSERT。
> 老页面若要新增，可以按同样的参数调用 `InsRows`。

### 10.15 滚动加载（A15）的常见疑问
**① 滚到底了还在转圈 / 一直加载？** `loadMoreRows()` 有 `G_loadMoreRunning` 防重入，
连续 **3 次**请求失败会计满 `G_loadMoreFail` 并自动停手（同时提示"滚动加载已停止：连续 3 次取数失败"），
点【后页】或刷新页面即可复位重试；`checkScrollLoad()` 的"一批没填满屏幕就继续取"还有 `G_fillLoop <= 20` 的上限，
不会在服务端一直返回空时死循环。

**② 为什么滚动条一开始就有"全表那么长"？** 这是**底部占位行**（`tr.sheet_spacer`）：
高度 = 剩余行数 × 实测行高（上限 `Sheet.MAX_SPACER_HEIGHT` = 1000 万 px，防浏览器滚动上限），
剩余行数由 `Sheet.RemainRows()` 算：`全表行数 − 网格起点之前的行数 − 已加载行数`，
让滚动条长度接近真实数据量；滚到最后一批时占位行高度收到 0，滚动条缩回真实长度。

**③ 下拉列表里选 `0`（全部）时没有滚动加载？** 对，`G_pageSize === 0` 会一次取全表，
`G_scrollLoad` 直接跳过（没有"下一页"可加载）。

**④ 往下滚出来的行和第 1 页条件不一致？** 追加用的是 `BindData()` 时快照的
`G_lastWhereObjs` + `#hidSort`，所以中途改了筛选框但**没点【查询】**不会影响后续追加；
想要新条件就点【查询】（会重建整张表并回到第 1 批）。

**⑤ 我改过的格子会被追加覆盖吗？** 不会：`Sheet.AppendRows()` 只往 `data_source` 末尾追新行，
`renderMs()` 重画时也会跳过 `isChanged` 的单元格。

**⑥ 导出的是全部行还是已加载行？** `OutputExcel()` 导出 `sheet.data_source`，即**已加载出来的全部行**；
想全量就先滚到底（或 `G_pageSize: 0`）。

**⑦ 【前页】/【后页】还能用吗？** 能，但它们是"整页切换"（会重画表格、只显示那一页并回到顶部），
和滚动加载是两套动作：滚动是往末尾**追加**，翻页是**换一个起点**重画。
`#page_number` 表示"当前网格的起始页"，滚动追加**不会**改它（否则【更新】/筛选之后重载就只剩最后一批），
真正的加载进度看 `#loadProgress`（"已加载 x / 共 y 行"）。

**⑧ 用【后页】跳到第 N 页再往下滚，会不会多出一截空白？** 不会：`BindData()` 会给
`sheet.firstRowNumber` 记下"网格第一行在整个结果集里的行号"，`Sheet.RemainRows()` 按
`全表行数 − (firstRowNumber − 1) − 已加载行数` 算剩余量，占位高度和 `#loadProgress` 都用这一份口径。

---

## 11. 建议的最小加固（如需长期使用）

1. **顶层保护（A1 · 已修）**：`SheetDemoForTable.js` 顶部现在只有声明与 `$(document).ready(…)` 注册；
   回调里先判 `#sheetTable`、再取 `guid`，`JSON.parse` 包 `try` 并清脏键，取不到参数时写 `#msg` 后 `return`。
2. **校验修复（A2 · 已修）**：`validateValue` 覆盖 `date/datetime2/smallint/bigint/money/time/bit/guid…`，
   未知类型 `return true`；长度由 `charLimitOf()` 按字符数判断；`#btnUpd` 用 `try/finally` 确保 `HideLoading()`。
3. **`G_FixWhere` 规范化（A3 · 已修）**：`normalizeFixWhere()` 接受对象或数组统一转数组，
   初始化与页签切换各赋值一次，`BindData()` 拼条件前再挡一次空项。
4. **导出修正（A10 · 已修）**：表头与数据行共用同一份 `colIdx`（按 `G_SHOW_COLS` 过滤），
   导出后 `#tblExcel` 在 `finally` 里清空并 `hide()`（CSS 里也默认 `display:none`）；
   内容仍是"当前页"，全量导出需把每页条数切到 `0`。
5. **计划按钮跳转收口（A11 · 已修）**：统一走 `jumpToTab(页签名)`，目标页签不存在时先 `HideLoading()` 再提示；
   想进一步改成"传目标 URL / 回调函数名"仍属待办（目前仍按表名当页签 id）。
6. **去掉固定的 `setTimeout(500)` 假 loading**，`WebMethod` 增加异步版本，减少阻塞。
7. **全局变量收敛**：把 `DbKey / G_DB_TABLE_NAME / …` 收进一个 `config` 对象，便于复用与测试。
8. **单元格绑定 / 样式 / 复制 / 拖选（A7~A9、A13~A14 · 已修）**：`BindMsData()` 只读 `this.title_source`；
   样式回填去掉 `eval`（白名单 `applySheetStyles()`）；Ctrl+C 的成功提示不再引用未定义变量；
   `tdMouseUp` 写 `endC`；`Sheet.SetAttr() / SetStyle()` 写 `Cell` 的真实字段（`attrs` / `styles`）并判空。
9. **`WebMethod()` 错误处理（A12 · 已修）**：不再每次调用 `$.ajaxSetup`；失败只弹
   `通信失败(状态码)：asmx.方法名`，完整响应（可能含堆栈/SQL）只进 `console.error`。
10. **滚动加载（A15 · 已修）**：`Sheet.renderMs()` 只画"已加载行 + 1 行空白行"，其余长度由
    `Sheet.SetBottomSpacer()` 的占位行撑；`SheetDemoForTable.js` 的 `loadMoreRows()` 按同一套参数
    （`G_lastWhereObjs` + `#hidSort`）取下一批并 `Sheet.AppendRows()`。想要回原来的翻页行为，
    父页传 `G_scrollLoad: false` 即可。剩下的可优化点：`AppendRows()` 仍是"变长"而不是虚拟滚动，
    加载到几万行后 DOM 会很大（见 B 类），必要时改成窗口化渲染。

---

## 12. 附录：关键代码位置索引

> 行号会随改动漂移，这里改用**函数名 / 按钮 id**定位（Ctrl+F 直接搜即可）。
> 需要精确行号时用 `_test/test-cases.js` 里同款正则自查。

| 功能 | 位置 |
|---|---|
| 参数获取（guid / sessionStorage / opener） | `getQueryGuid()`、`readMainParamFromSession()`、`writeMainParamToSession()`、`resolveMainParam()`（文件顶部）+ `$(document).ready(...)` 里的三重守卫 |
| `MainParamInit()` 全局参数初始化 | `function MainParamInit()`（类型兜底：`G_SHOW_COLS` / `G_o_columns` / `G_FixWhere`） |
| `SheetInit()` 总入口 | `function SheetInit()` |
| 页签生成与切换 | `SheetInit()` 内的 `$(div).click(...)`（`G_FixWhere` / `G_SHOW_COLS` / `G_o_columns` 在这里按当前页签重设） |
| 选择行删除 / 删除本页 | `$("#btnDelRow").click` / `$("#btnDelAllRowsThisPage").click` |
| 删除DB所有数据 | `$("#btnDelAllData").click` |
| 更新（`UpdateData`） | `$("#btnUpd").click`（`try/catch/finally`）→ `function UpdateData(NoAlert)` |
| 导出 Excel | `$("#btnExcel").click` → `function OutputExcel()` |
| `ChangePage()`（未被调用） | `function ChangePage(pageNumber)` |
| 前页 / 后页 / 页码 / 页大小 | `$("#btnPrePage")` / `$("#btnNextPage")` / `$("#page_number").change` / `$("#selpageSize").change` |
| 清空条件 / 追加空白行 | `$("#btnClearJouken")` / `$("#btnAddEmptyRow")` |
| 计划三按钮 | `$("#btnMakeKariPlan")` / `$("#btnKariPlanToRealPlan")` / `$("#btnIkkatuToRealPlan")` |
| 值校验 `validateValue` | `function validateValue(dataType, value)` + `function charLimitOf(dataType, dataLength)`（都是自包含的，测试台会整段抽出执行） |
| 固定条件归一化 | `function normalizeFixWhere(src)`；`function BindData(pageNumber, pageSize, onlyMs)` 取数+渲染 |
| 按钮显隐 | `MsPageload()` |
| 滚动加载（A15） | `function loadMoreRows()`（取下一批 → `sheet.AppendRows()`）、`function checkScrollLoad()`（判断占位区进视野）、`function bindScrollLoad()`（`scroll.sheetLoad` / `resize.sheetLoad` 防抖）、`function updateLoadProgress()`（写 `#loadProgress`）、`function sheetRemainRows()`（转调 `sheet.RemainRows()`） |
| `Sheet` 类构造 / 渲染 / 单元格事件 | `Cmsdn_Sheet.js`（`CreateTdEle()`、`AddBlankRow()`、`BindMsData()`、`render()`、`renderHeader()`、`renderMs()`、`RenderRow()`、`AppendRows()`、`GetRowHeight()`、`RemainRows()`、`SetBottomSpacer()`、`CellKeySousa()`、`SetAttr()` / `SetStyle()`） |
| `WebMethod()` 同步 AJAX | `Cmsdn_Sheet.js` 的 `function WebMethod(asmxName, functionName, param)` |
| 表名/列名映射、列样式 | `TableInfo.js`（`GetColKanjiNameByEn()` / `GetTableKanjiNameByEn()` + 列字典） |

### 上线前自检清单

- [ ] 父页在 `window.open` 前设置了 `ParentMenuMainParam = [对象数组]`（或预写 `sessionStorage[guid]`）
- [ ] URL 带 `guid`
- [ ] `DbKey` / `G_DB_TABLE_NAME` 正确，服务端 `GetTableInfoAndData` 能返回 `Table0/Table1/Table2`
- [ ] `G_pageSize` 是 `0/30/100/200/500/1000/2000` 之一
- [ ] 只读画面传 `G_IsNoUpd: true`；可编辑画面显式传 `false` 并评估是否需要 `G_DelAll_DB_Data_Btn: false`
- [ ] 确认滚动加载是否符合预期：默认开启（父页不传 `G_scrollLoad`），要回翻页行为传 `G_scrollLoad: false`；
      `G_pageSize: 0`（一次取全表）时本来就不需要滚动加载
- [ ] `G_FixWhere` 是数组
- [ ] 涉及 `date/bigint/…` 等类型时，先修 `validateValue` 或确认不会触发更新
- [ ] 表名/列名已在 `TableInfo.js` 登记（否则显示英文）
- [ ] 只在需要的页面引入 `SheetDemoForTable.js`，`AutoMackJava*` 等页面已移除该引用

---

## 附：相关文档

- **`SheetDemoForTable_优化点.md`** —— 本页面的缺陷/性能/安全/可维护性优化清单（50 条，按 P0/P1/P2 分级，含改法示例、验收标准、三批实施路线、共用 `Cmsdn_Sheet.js` 的回归清单）。
  建议在正式投用前先按该文档的「第 1 批（止血）」处理 A1/A2/A3/A5/A11/E3，可消除“卡死无提示”“翻页后重复执行”“脏 sessionStorage”等现场高频问题。




