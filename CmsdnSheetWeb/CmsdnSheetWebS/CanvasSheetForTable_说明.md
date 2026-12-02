# CanvasSheetForTable 说明（Canvas 版表格）

> 目标：像 Google 表格那样**彻底不碰 DOM 表格**，表头 / 行号 / 单元格 / 网格线 / 选区 / 滚动条全部用
> HTML5 Canvas 逐像素绘制。原 `SheetDemoForTable.*` 与 `Cmsdn_Sheet.js` **一行都没改**，两套可以并存。

## 1. 文件清单

| 文件 | 作用 |
| --- | --- |
| `CanvasSheetForTable.html` | 页面外壳：页头、页签、工具条、`#canvasSheetHost`（表格容器）、`#debugDiv` |
| `CanvasSheetForTable.css` | 外壳样式（整页 flex 铺满，表格区不滚动） |
| `CanvasSheetForTable.js` | 数据层：参数解析、取数、拼列、写库（UpdRows / InsRows / Del*）、导出 Excel / CSV、计划三按钮、滚动加载 |
| `CanvasSheetForTable_Menu.html` | **调用页（父页 / 菜单页）**：填参数 → `iframe` 预览 / 新窗口打开 / 演示模式（见第 2 节） |
| `CanvasSheetForTable_Menu.js` | 调用页脚本：组装 `MainParam`、预写 `sessionStorage[guid]`、回读预览结果；**换 DbKey 会自动重拉该库的表名列表**（`GetTableList`） |
| `Cmsdn_CanvasSheet.js` | **Canvas 表格引擎**：`class CanvasSheet`，负责 geometry / 绘制 / 命中 / 编辑 / 选区 / 滚动 |
| `Cmsdn_CanvasSheet.css` | 引擎样式：容器定位 + 编辑浮层 textarea |

依赖（都已在工程里，未新增第三方库）：

- `jquery-ui-1.13.2/external/jquery/jquery.js`（jQuery，与老页面同一份）
- `TableInfo.js`（`GetColKanjiNameByEn` / `GetTableKanjiNameByEn`）
- `Common.js`（`ShowLoading` / `HideLoading` / `logToScreen` / `debounce` / `isDebug`）
- `Js/jquery.table2excel.js`（只在【导出 Excel】时用到；没加载会自动退回 CSV）
- 后端：`WebService_MsSqlserver.asmx`（契约与老页面完全一致，见第 6 节）

## 2. 五种打开方式

1. **调用页（菜单页，推荐）**：直接访问 `CanvasSheetForTable_Menu.html`（必须 `http://`，不能 `file://`）。
   默认是 `ZX_CHK_2SY` / `m_templete`（`ZX_CHK_2SY` = `10.160.200.39` 上的 `ZX_CHK_2SYS` 库，别名见 `App_Code/WebService_MsSqlserver.cs` 的 `GetConn`），
   DbKey 与表名都是**下拉列表**（常用连接 / 常用表直接挑，要别的值就选【其它（自定义）】再手输）；
   **表名下拉是活的**：一换 DbKey 就调 `WebService_MsSqlserver.asmx/GetTableList` 重新拉那个库里的表 / 视图
   （同一个 DbKey 只拉一次，点【清理参数缓存】可强制重拉），新库里没有同名表就自动改选 `m_templete` 或第一张表；
   服务端还没重新生成（没有 `GetTableList`）/ 连不上时**保留 HTML 里写死的那几项**，提示里挂一句 ⚠，不影响取数；
   还可改每批行数 / 只读或可编辑 / 滚动加载 / 计划按钮 / 显示列 / 固定条件；
   点【重新加载】在本页 `iframe` 预览，点【新窗口打开】正式打开，
   点【演示模式】不连后端直接看 1200 行演示数据。
2. **老菜单页**：把 `SheetDemoForTable_Menu.js` 的
   `var CHILD_PAGE = 'SheetDemoForTable.html';` 改成 `'CanvasSheetForTable.html';`
   （这是唯一需要改的地方，参数契约完全一样）。
3. **父页 `window.open`**：`window.open('CanvasSheetForTable.html?guid=' + guid)`，
   父页要先设置 `ParentMenuMainParam`（对象数组）或预写 `sessionStorage[guid]`。
4. **演示模式（不连后端）**：直接双击 / 直接访问 `CanvasSheetForTable.html`。
   取不到 `guid` / `ParentMenuMainParam` 时自动生成 **1200 行演示数据**，每批 30 行，
   可以完整体验滚动加载、编辑、选列宽、导出 CSV/Excel 等（写库按钮会提示“演示模式不连后端”）。
5. **跨域调用（父页与本站不同 origin）**：用 **URL 直传**，不要依赖 `sessionStorage` / `window.opener`
   （跨域下这两条都过不去，读 `opener` 还会被浏览器拒绝）。写法：
   `CanvasSheetForTable.html?p=<encodeURIComponent(JSON.stringify([{...}]))>`，
   或逐字段 `?DbKey=..&tableName=..&editable=1`；也可以用 `postMessage`（子页加 `?wait=1`）。示例见 **3.1**。

## 3. 参数契约（`MainParam[i]`）

与 `SheetDemoForTable` 完全兼容，父页不用改：

| 字段 | 说明 |
| --- | --- |
| `DbKey` / `G_user_id` / `G_DB_TABLE_NAME` | 同老页面 |
| `G_IsNoUpd` | `true` = 只读：隐藏【保存修改】/【删除选中行】/【删除条件数据】（格子仍可本地编辑，只是不落库） |
| `G_DelAll_DB_Data_Btn` | `true` 才显示【删除全表数据】 |
| `G_SHOW_COLS` | 只显示这些列（数组）；隐藏列的**原值**仍会参与 `UpdRows` 的 `value`，不会被写空 |
| `G_FixWhere` | 固定条件：`[{name,value}]` 或 `{列:值}` 两种写法都认 |
| `G_scrollLoad` | 默认 `true`；`false` = 关掉自动追加，只显示第一批（想多看点就把【每批】调大或设 `0` 取全表） |
| `G_pageSize` | 每批行数（第一批的条数，也是滚动追加时每次的条数）；`0` = 一次取全表 |
| `G_o_columns` | 列定制：映射 `style.width` / `attr.width`（列宽）、`style.textAlign`（对齐）、`attr.readonly`（只读），其余样式不映射 |
| `G_wrapText` | 默认 `true`：内容比列宽长时自动换行并把行撑高；`false` = 一行显示，超出用 `…` 截断、行高恒为 28px |
| `G_autoFitCols` | 默认 `true`：每张表**第一次装载数据后**按内容算一次列宽（`G_o_columns` 指定宽度的列不动）。算出来的宽度会**记住**（`G_autoColWidths`）：排序 / 筛选 / 【重新加载】都会重建列定义，但列宽保持不变 |
| `btnMakeKariPlan` | `true` 显示【制作假计划】（`GetPlanHan`），默认 `false` |
| `btnKariPlanToRealPlan` | `true` 显示【假计划导入到真计划】（`SetKariToRealPlan`），默认 `false` |
| `G_Ikkatu_All` | `true` 显示【一括➡假计划➡真计划】（先保存修改，再 `GetPlanHan` + `SetKariToRealPlan`），默认 `false` |
| `G_DataSourceServ` | 与老页面一样只读取、不使用（预留） |

### 3.1 跨域调用示例（父页与本站不同 origin）

页面取参数的顺序是：**URL（`?p=` 或逐字段） → `sessionStorage[guid]` → `window.opener.ParentMenuMainParam` → `postMessage`**，
都没有才进演示模式。跨域时只有 **URL** 和 **postMessage** 能走通。

**方式 A：URL 传完整参数（推荐；参数多 / 多页签时用这个）**

```html
<!-- 放在任意域名的页面里 -->
<button onclick="openSheet()">打开表格</button>
<script>
function openSheet() {
    var base  = 'http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html';
    var param = [{
        DbKey: 'ZX_CHK_2SY',            // 服务端 GetConn 的连接键
        G_user_id: '999999',            // 登录者（页头显示 / 写库用）
        G_DB_TABLE_NAME: 'm_templete',  // 表名；多页签就往数组里多放几个对象
        G_IsNoUpd: true,                // true = 只读；false = 可编辑
        G_pageSize: 100,                // 每批行数（0/30/100/200/500/1000/2000）
        G_SHOW_COLS: [],                // [] = 全部列
        G_o_columns: {},                // 列宽/对齐/只读，可省
        G_FixWhere: [],                 // 固定条件，可省
        G_DelAll_DB_Data_Btn: false,    // 是否显示【删除全表数据】
        G_scrollLoad: true              // 滚动加载
    }];
    window.open(base + '?p=' + encodeURIComponent(JSON.stringify(param)), '_blank');
}
</script>
```

实际生成的地址形如：

```text
http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?p=%5B%7B%22DbKey%22%3A%22ZX_CHK_2SY%22%2C...%7D%5D
```

JSON 也可以先 base64 再放 `?p=`，页面两种都认（含中文也能解）。

**方式 B：URL 逐字段（参数少时最好拼、最好读）**

```text
http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?DbKey=ZX_CHK_2SY&tableName=m_templete&G_user_id=999999&editable=1&G_pageSize=100&G_SHOW_COLS=temp_id,kbn,hinmei&G_FixWhere=line_cd=01;hinmei=xx&G_scrollLoad=false
```

（真实调用要写在一行里，上面的换行只是为了看清。）
字段别名：`tableName` = `G_DB_TABLE_NAME`、`pageSize` = `G_pageSize`、`showCols` = `G_SHOW_COLS`、
`fixWhere` = `G_FixWhere`、`readOnly` = `G_IsNoUpd`；`editable=1` / `canEdit=1` 表示**可编辑**（等价 `G_IsNoUpd=false`）。
`G_FixWhere` 三种写法都认：`line_cd=01;hinmei=xx`、`{"line_cd":"01"}`、`[{"name":"line_cd","value":"01"}]`。

**方式 C：`postMessage`（参数不想出现在地址栏 / iframe 内嵌）**

```html
<iframe id="cvFrame"
        src="http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?wait=1"
        style="width:100%;height:600px;border:0"></iframe>
<script>
document.getElementById('cvFrame').onload = function () {
    this.contentWindow.postMessage({
        type: 'CanvasSheetMainParam',          // 固定写法，页面只认这个 type
        param: [{
            DbKey: 'ZX_CHK_2SY',
            G_user_id: '999999',
            G_DB_TABLE_NAME: 'm_templete',
            G_IsNoUpd: true,
            G_pageSize: 100
        }]
    }, '*');                                   // 想收紧就把 '*' 换成子页的 origin
};
</script>
```

- `?wait=1`：先等父页消息，默认等 10 秒（`?waitms=5000` 可调），超时才进演示模式。
- 不带 `?wait=1` 时页面会立刻进演示模式，后到的消息只提示“已初始化”，**不会重新取数**（要换表请刷新）。
- 消息结构只认 `{ type:'CanvasSheetMainParam', param:[ ... ] }`（`param` 也可以写成 `MainParam`）。

**跨域要注意的 4 点**

1. `sessionStorage` 按 origin 隔离，`window.opener.ParentMenuMainParam` 跨域读会被浏览器拒绝
   （页面已 `try/catch` 包住，不会再白屏）—— 所以跨域必须用 URL 或 `postMessage`。
2. 页面自己的取数是相对路径 `WebService_MsSqlserver.asmx`（同源），所以只要页面部署在
   `10.160.200.39` 站点下，跨域打开不影响取数；跨域只影响“父页怎么把参数交给子页”。
3. URL 有长度上限（各浏览器约 2KB 起，超了会被截断或报 414），`G_o_columns` / 多页签很大时用方式 A 或 C。
4. 若站点配了 `X-Frame-Options: DENY/SAMEORIGIN`，iframe 会拒绝显示 —— 这种情况改用【新窗口打开】。

> 更多可直接复制的调用例子（同站点 `window.open` / iframe、跨域三路、C# 后台拼 URL、多页签、参数组合、排错对照、自测清单）
> 见 **`CanvasSheet呼出例子.md`**。

## 4. 页面上的操作

| 操作 | 结果 |
| --- | --- |
| 单击单元格 / 拖拽 | 选中一个 / 一片；`Shift+单击` 从活动单元格扩选 |
| 点行号 | 整行选中（拖行号可多选） |
| 点左上角 | 全选已加载的行 |
| 方向键 / `PageUp`·`PageDown` / `Home`·`End` / `Ctrl+Home`·`Ctrl+End` | 移动活动单元格（`Shift` 扩选） |
| 直接敲字 / 双击 / `F2` / `Enter` | 进入编辑（浮层 textarea，支持中文输入法） |
| 编辑中 `Enter` / `Tab` / `Esc` | 提交并下移 / 提交并右移 / 取消 |
| `Delete`·`Backspace` | 清空选中格子（只清已加载的行） |
| `Ctrl+Z` / `Ctrl+Y`（或 `Ctrl+Shift+Z`） | 撤销 / 重做。**一步 = 一次动作**：改一个格子是一步，粘 1000 行也是一步（连那次自动补出来的空白行一起退），`Delete` 清一大片也是一步。【追加100空白行】同样能撤（把那批空行收回去）。只改画面上的值，脏标记跟着重算；`setColumns` / `setRows`（换列、重新加载）之后历史作废，撤不回去的步骤会给出提示 |
| `Ctrl+C` / `Ctrl+V` | 复制选区（TSV，可直接粘进 Excel）/ 从剪贴板粘贴（从活动单元格开始铺开）；**行不够会自动补够**：先从服务端取真实数据，DB 行数也不够时才追加空白行（大段粘贴建议先把【每批】调大，补行是按批顺序取数的） |
| 筛选行（表头下面那行） | 单击进入输入：`%` 是通配符（`ABC%` 前缀 / `%ABC%` 包含 / `%ABC` 后缀）、`''`（两个单引号）表示**空值**；`Enter` 提交后自动从第一行重查。空格子里的灰色提示本身就写着 `%` 是通配，列窄时自动缩短：`筛选：% 通配，'' 为空` → `筛选：% 通配` → `% 为通配符` → `% 通配` → `%`（放不下就干脆不画，不会溢到隔壁列） |
| 表头单击 | 排序：升序 ▲ → 降序 ▼ → 不排序 |
| 表头右边界拖拽 / 双击边界 | 改列宽 / 按内容自适应列宽（拖过的宽度会记住，筛选 / 重新加载后仍生效） |
| 行分隔线拖拽（数据区或行号列里都行） | 改**这一行**的行高（上下拖，22～200px，拖过的行不会被自动换行覆盖） |
| 双击行分隔线 | 这一行按内容自适应行高（清掉手动拖过的值） |
| 【列宽自适应】 | 按表头 + 已加载数据的实际内容重算所有列宽（用户拖过的列跳过） |
| 【行高自适应】 | 清掉手动行高，全部按内容重算一遍 |
| 【自动换行】复选框 | 勾选 = 超宽内容换行并撑高行；取消 = 一行显示、超出用 `…` 截断、行高回到 28px |
| 滚轮 / `Shift+滚轮` / 拖自绘滚动条 | 上下 / 左右滚动；滚到接近底部自动接下一批 |
| 【重新加载】 | 按当前的筛选 / 排序从第一行重新取数（网格回到顶部，只留第一批） |
| 【跳到最底】 | 滚动条直接拉到最后一行；没加载的行由滚动加载自动补（滚动加载关闭时只到最后一条已加载行并提示） |
| 【表信息】 | 弹出只读面板：连接（`DbKey` / `asmx`）、表名与汉字名、登录者、只读或可编辑、是否有主键、全表行数 / 已加载行数、每批条数、滚动加载、排序、筛选条件、父页固定条件、`G_SHOW_COLS` 限制、列数、换行与自适应状态、按钮显示情况；下面是**逐列定义**（列名 / 汉字名 / 类型 / 长度 / 主键 / NULL / 只读原因 / 是否显示 / 当前像素宽度）。面板内可【刷新】重新读状态、【复制为文本】（TSV，可粘进 Excel）、`Esc` 或点遮罩关闭 |
| 【清空条件】 | 清所有筛选项 + 取消排序，从第一行重查 |
| 【保存修改】 | 把改过的格子按行汇总，**分两种提交**：① 以前就有的行 → `UpdRows`（`key` 用主键原值定位）；② 追加出来的行（`isNew`，含【追加100空白行】和粘贴补出来的行）→ `InsRows`（纯 INSERT）。成功后回读一次。整行一个值都没填的空白行静默跳过，不中断保存；复合主键只填了一半的已有行会拦下提示 |
| 【删除选中行】/【删除条件数据】/【删除全表数据】 | `DelRow`（逐行，按主键）/ `DelRowsByWhere`（**一条 `DELETE ... WHERE 条件`**：把当前筛选 + 父页固定条件拼成条件，删掉**符合条件的所有行**，不受每批条数 / 滚动加载限制；一个条件都没有时拒绝执行）/ `DelAllData`（整表） |
| 【导出 Excel】 | 与老页面同款：临时隐藏中转表 + `jquery.table2excel` → `.xls`（导出后中转表立刻删除） |
| 【导出 CSV】 | 直接拼 CSV（UTF-8 BOM），导出**当前已加载的全部行** |
| 【制作假计划】/【假计划导入到真计划】/【一括➡假计划➡真计划】 | `GetPlanHan` / `SetKariToRealPlan`；成功后确认是否跳到对应页签（页签不存在会提示，不会卡 loading） |
| 【追加100空白行】 | 在画面末尾加 100 空行（浅黄底）；填好内容后【保存修改】会作为新增行 `InsRows` 插进表里 |
| 【复位列宽】 | 回到按类型估算的默认列宽 |

## 5. Canvas 引擎做了什么

- **虚拟化**：只画视口内的行 / 列（上下各多 2 行过扫）。1000 行 × 20 列滚动不掉帧；
  画 60 行和画 6 万行的耗时一样。
- **行高可变但不失虚拟化**：默认 28px；内容超宽且开启自动换行时按换行行数撑高该行
  （上限 `maxRowHeight`，默认 200px），用户拖动过的行单独记高度。
  实现上是「稀疏行高表 + 惰性前缀和」：没有任何行被撑高/拖动时走 `行号 × 28` 的快路径，
  一旦有自定义行高就建一次 `Float64Array` 前缀和，行定位用二分 —— 顶部/底部/换行都靠它。
- **明细对齐按列类型走**：数字（`int` / `decimal` / `money` / `float` …）**靠右**，
  日期时间（`date` / `datetime` / `datetime2` / `smalldatetime` / `time` / `datetimeoffset`）**居中**，
  `bit` 居中，字符串（`char` / `varchar` / `nchar` / `nvarchar` / `text` …）及其它类型**靠左**。
  只看**列类型**（`GetTableInfoAndData` 回来的 `DataType`），不看单元格内容 ——
  `varchar` 里存的“123”仍按字符串靠左；要改某列对齐用 `G_o_columns[列名].style.textAlign`
  （`'left'` / `'center'` / `'right'`），它对默认值优先。表头固定居中，不跟随列对齐。
- **列宽 / 行高双自适应**：`autoFitColumns()` 按表头 + 已加载数据测宽（跳过 `fixedWidth` 列），
  `autoFitAllRows()` / `autoFitRowHeight(r)` 按各列折行结果算行高；
  双击列边界 / 行边界也能单独自适应，拖动则是手动指定（自动值不再覆盖）。
- **列宽的持久化分两档**：`G_colWidths` = 用户拖过 / `G_o_columns` 指定的宽度（优先级最高，会标
  `fixedWidth`，自适应跳过）；`G_autoColWidths` = 按内容自适应算出来的那份。两档都会在
  `setColumns()` 重建列时恢复 —— 所以**点表头排序 / 加筛选 / 【重新加载】之后列宽不会变**。
  点【复位列宽】会同时清掉这两份，回到 `guessColWidth()` 的默认宽度。
- **自绘滚动条**：不靠 DOM 撑高度（浏览器元素高度上限约 3300 万 px）。
  滑块长度 = `视口高度 / 总行数`，所以“全表共 N 行、已加载 M 行”一眼就能看出来，
  也**不再需要占位 `<tr>` 去凑高度**（老页面 A15 的 `SetBottomSpacer` 在这里天然不存在）。
- **冻结区**：表头（排序箭头 / 筛选圆点）、筛选行、行号列都不随滚动移动。
- **编辑器是浮层**：`<textarea class="cs-editor">` 绝对定位盖在被编辑的格子上，
  只用来拿光标和输入法；它**不参与表格渲染**，滚动时按单元格位置重新贴合（滚出视口就自动隐藏）。
- **变更追踪**：`rows[r].old` 保存服务端原值，`getChanges()` 只返回“和原值不同”的格子；
  改过的格子右下角画一个橙色小三角，`clearChanges()` 之后消失。
- **撤销 / 重做**：`_undoStack` 记的是「改格子」（`{r,c,from,to}`）和「追加空白行」（尾部 `{from,count}`）两类记录，
  `beginUndoGroup(label)` / `endUndoGroup()` 把一串改动压成一步（粘贴、Delete 清一片内部都用它）。
  撤销只把画面上的值写回去并重算脏标记，不碰服务端；行对应关系变了（`setColumns` / `setRows`）就整栈作废。
  最多 200 步、单步最多 20 万格（超了这一步就不记，只保证改动本身生效）。
- **DPR 适配**：`canvas.width = 逻辑宽 × devicePixelRatio`，高分屏文字不糊。
- **大表（几十万 ~ 上百万行）分页是“游标（keyset）”而不是页码 + OFFSET**：
  每批只问「键值比上一批最后一行大的前 N 行」（`WHERE 键 > 上一批最后值 ORDER BY 键` + `TOP(pageSize)`），
  所以滚到第 100 万行和滚到第 1 行一样快。游标的前提是**单列主键**（有大索引、值唯一）；
  无主键 / 复合主键 / 按非主键列排序时自动退回页码分页（`ROW_NUMBER() + BETWEEN`：
  结果正确，但越往下越慢，因为要先排前面的行再丢掉）。没建主键的大表可以用 `G_KeysetCol` 指定一个唯一列。
  配套的三项优化：**列信息每批只查 1 次**（以前 4 次）、**总件数只在第 1 批算**
  （`GetTableInfoAndDataEx` 的 `noCount=1`，否则百万行每批一次全表 `count(*)`）、
  **前端行坐标前缀和只算已加载行**（以前按全表行数建 `Float64Array`，100 万行 = 8MB/次）。
  > 服务端为 `App_Code`（编译型）：改完要**重新生成 / 重启站点**才生效。
  > 没重建也不会坏：页面探测不到 `GetTableInfoAndDataEx` 会用老的 `GetTableInfoAndData`（结果一样，只是慢）。

## 6. 后端契约（`DelRow` / `DelAllData` 等与老页面一致；`InsRows` / `DelRowsByWhere` 为本 Canvas 版新增）

| 方法 | 参数 | 用途 |
| --- | --- | --- |
| `GetTableInfoAndData` | `{DbKey, tableName, pageNumber, pageSize, whereObjs, sortStr}` | 列信息（`Table0`）+ 一批数据（`Table1`）+ 总件数（`Table2[0].cnt`）。老页面仍在用，行为未变 |
| `GetTableInfoAndDataEx` | 同上 + `{noCount, keyCol, lastKeyObj}` | 本 Canvas 版用的增强版：<br>`noCount="1"` → **不算**总件数（滚动加载第 2 批起，`Table2` 缺席）<br>`keyCol` + `lastKeyObj=["值"]` → **游标分页**：`WHERE 键 > 值 ORDER BY 键 TOP(pageSize)`，每批恒定快<br>没传 `keyCol` 或表没有可用锚点 → 自动按 `pageNumber` 页码分页 |
| `GetTableList` | `{DbKey}` | 调用页「表名」下拉的数据源：按 `DbKey` 查出该库的表 / 视图（`INFORMATION_SCHEMA.TABLES`），返回 `[{TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE}]`；失败返回字符串 `"NG: 原因"`。**换 DbKey 时前端自动调用**，子页取数不依赖它 |
| `UpdRows` | `{user_id, DbKey, tableName, updData:[{key:{列:原值}, value:{列:新值}}]}` | 【保存修改】里**已有行**的更新；返回 `"NG"` 视为失败 |
| `InsRows` | `{user_id, DbKey, tableName, insData:[{列:值}, ...]}` | 【保存修改】里**新增行**的插入（本 Canvas 版新增的方法，见下方说明）；返回 `"OK"` 或 `"NG: 原因"` |
| `DelRow` | `{DbKey, tableName, keyObj}` | 【删除选中行】 |
| `DelRowsByWhere` | `{DbKey, tableName, whereObjs:[...]}` | 【删除条件数据】：一条 `DELETE ... WHERE 条件` 删掉**符合当前条件的全部行**（不只是已加载的行）；返回实际删除行数（字符串），条件为空返回 `"NG: 没有条件"` |
| `DelRowsThisPage` | `{DbKey, tableName, keyObjs:[...]}` | 老页面【删除本页所有对应DB的数据】仍在用（按主键逐条删）；Canvas 版已不调用 |
| `DelAllData` | `{DbKey, tableName}` | 【删除全表数据】 |

与老页面一样：`key` 用**主键原值**，`value` 用**整行当前值**（含被 `G_SHOW_COLS` 隐藏的列），
这样“只显示 3 列但更新整行”不会把没显示的值写空。

**`InsRows`（新增行）的写入规则**（`App_Code/WebService_MsSqlserver.cs`）：

- **显式列名 + 参数化**：不像 `UpdRows` 那样按列顺序拼 `INSERT ... SELECT`，列顺序变了也不受影响，
  单引号 / 注入内容都安全。
- **空值写 `NULL`**：最怕的“往 `int` / `datetime` 列塞 `''` 报转换错误”不会发生；
  只有“字符串列 + NOT NULL”才写 `''`（免得只因为一个空串被约束拦下）。
- **自动列与 `UpdRows` 一致**：`ins_user` / `upd_user` 写登录者，`ins_date` / `upd_date` 取 `getdate()`。
- **跳过 identity / 计算列 / `timestamp`**：值由 DB 生成，前端传什么都不写（自增主键的表也能插入）。
- **整批一个事务**：有一行失败就整批回滚，不会写进半截数据；失败原因原样返回页面弹窗。
- 前端**每 500 行调一次**（避免单次请求体过大），所以超大批量时前面成功的批次已经提交，
  失败提示里会写明“已经写进去多少行”。

## 7. 与老页面（DOM 版）的差异 / 取舍

| 项目 | 老页面（`Cmsdn_Sheet.js`） | Canvas 版 |
| --- | --- | --- |
| 渲染 | 每格一个 `<td>`（+ 表头 `<th>` / 筛选 `<textarea>`） | 1 个 `<canvas>`，纯像素绘制 |
| 大表 | 行数受 DOM 节点数与元素高度上限限制 | 虚拟化 + 自绘滚动条，行数不受限 |
| 滚动加载 | 末尾占位行撑高度，滚到占位区取下一批 | 滚动条比例 + `needsMoreRows()`，滚到接近底部取下一批 |
| 翻页 | 【前页】/【后页】/ 页码 / 总页数 | **没有翻页**：下一批由滚动自动接，另给一个【重新加载】（`#btnReload`）从第一行重取 |
| 行号列 | 无（靠 `<tr>` 顺序） | 有（冻结的左列，点它可整行选） |
| 筛选 | 表头里的 `<textarea class="filter_txt">` | 筛选行（canvas 绘制 + 浮层输入） |
| 排序 | 表头 ▲ / ▼ 两个 `<img>` | 点表头循环切换（▲ → ▼ → 无） |
| 导出 | `jquery.table2excel` → `.xls` | 两种：`.xls`（同款插件）/ CSV（UTF-8 BOM） |
| 编辑器 | `contenteditable` / `<input>` | 浮层 `<textarea>`（只负责输入，不参与渲染） |
| 列宽 | CSS（`G_Column` 生成 `.c{列号}` 类） | 引擎内存中的 `columns[i].width`：可拖拽、可双击自适应、可【列宽自适应】/【复位列宽】 |
| 行高 | CSS 固定 | 每行可单独拖拽 / 双击自适应；内容超宽时自动换行撑高（可整体关闭） |

## 8. 已知限制（明确说明，避免误解）

1. **新增行能保存了（`InsRows`），但有几条前提**：
   - “追加行”= `isNew` 行（【追加100空白行】加的、粘贴超出表内行数自动补的）。保存时**整行一个值都没填的会被跳过**（不插空记录），其余按 `InsRows` 插入；
   - **主键可以留空**（`identity` / 默认值交给 DB）；非 identity 的**数值主键且 NOT NULL** 留空会被服务端拒绝，那就得把主键值一起粘进来；
   - **NOT NULL 且没有默认值的列**必须填、**超过列长度**的值也会被拒绝，两者都整批回滚（弹窗写明“第几行、什么原因”）；
   - 新行按主键排序，插入后可能**不在第一批里**（往下滚或【清空条件】后重查就能看到）；
   - 需要服务端是**新版** `App_Code/WebService_MsSqlserver.cs`（含 `InsRows`）并已重新编译，否则会返回 `NG`。

   **已有行（非 `isNew`）**仍靠主键定位：主键列**全部**为空的行（DB 里的空行 / 脏数据）只计入 `skippedBlank`，
   不弹窗也不提交，不会让整次保存失败；只有复合主键**部分为空**才拦下并提示（那种 key 会更新到别的行上）。
   全部改动都在空白行、且这些行一个值都没填时会提示「没有可保存的行」。
   **粘贴超出表内行数**多出来的行也算追加行：填好内容后同样会 INSERT。
2. **单元格内不保留换行符**：数据里的 `\r\n` / `\t` 仍会被替换成空格（一行文本），但**显示时**会按列宽自动折行；
   编辑框里是原文。要关掉折行（一行 + `…` 截断）取消【自动换行】复选框，或传 `G_wrapText:false`。
3. **行高上限 200px、下限 22px**：内容再多也只撑到上限，超出部分用 `…` 收尾；
   自动行高只覆盖**已加载的前 5000 行**（`autoRowHeightMaxRows`），再多的行按基础行高 28px 画（滚动加载的表够用）。
   不支持单元格合并 / 冻结多列。
4. **没有公式**；撤销栈有但只覆盖“改格子 + 追加空白行”（`Ctrl+Z` / `Ctrl+Y`），
   筛选 / 排序 / 列宽 / 行高不在撤销范围内；换列或重新加载后历史作废。
5. **`G_o_columns` 只映射一部分**：列宽 / 对齐 / 只读生效；背景色、字体、边框等样式不映射到 canvas 主题
   （要整体换主题请改 `Cmsdn_CanvasSheet.js` 的 `DEFAULT_THEME`，或在 `new CanvasSheet({theme:{...}})` 里传）。
6. **远距离拖动滚动条**会连续补多批（每次最多 20 批），补齐前该区域是淡色“未加载”底；
   期间请勿反复拖动，`G_loadMoreFail` 连续 3 次失败会自动停止，避免刷屏。
7. **没有翻页**【前页 / 后页 / 页码 / 总页数已去掉】：网格永远从结果集第一行开始，往下滚自动接下一批。
   工具条的 `共 z 行` 是全表条数，`已加载 x / 共 y 行` 是当前加载进度；
   想从头再看一遍按【重新加载】（改筛选 / 排序 / 每批条数也会自动做同样的重查）。
8. **【删除条件数据】删的是“符合当前条件的全部行”**：后端 `DelRowsByWhere` 把「筛选行 + 父页固定条件」拼成
   一条 `DELETE ... WHERE ...`，没加载到的行、滚过页的行同样会被删掉（不再限于 `G_pageSize` 那一批）。
   一个条件都没有时不执行（那等于清空全表，请用【删除全表数据】）。

## 9. 自测清单

- [ ] 双击 `CanvasSheetForTable.html`（`file://`）能进**演示模式**，1200 行、每批 30 行
- [ ] 滚轮往下：行数 30 → 60 → 90…，滚动条滑块长度按 `视口/全表总行数` 变化，进度文字同步
- [ ] 直接把滚动条拖到中间：淡色区被逐批补齐（网络面板能看到连续 `GetTableInfoAndData`）
- [ ] 点表头排序：▲ → ▼ → 无，每次都从第一行重查（不会再出现【前页】/【后页】/页码）
- [ ] 筛选行输入 `%` 通配符后从第一行重查；【清空条件】后恢复
- [ ] 筛选行空格子里看得出 `%` 是通配符：提示随列宽自动变短（`筛选：% 通配，'' 为空` → `筛选：% 通配` → `% 为通配符` → `% 通配` → `%`），拖窄一列立刻变短、拖宽又变长；输入筛选值后提示消失、改显示筛选值
- [ ] 双击单元格改值 → 右下角橙色小三角 → 【保存修改】后三角消失、刷新数据后仍在
- [ ] 【追加100空白行】→ 往追加行里填值 → 【保存修改】：弹窗写「新增 N 行」，回读后新行确实在表里（按主键排序，可能要往下滚）
- [ ] 追加行整行一个值都没填就点保存：不会插入空记录（只提示跳过），不弹错
- [ ] 粘贴行数超过表内行数 → 自动补出来的行填好后【保存修改】同样能插入（弹窗写「新增 N 行」）
- [ ] 往 NOT NULL 且无默认值的列留空保存：整批回滚并弹窗写出「第几行、什么原因」
- [ ] 拖列宽 / 双击列边界自适应；筛选或【重新加载】后列宽还在；【复位列宽】恢复
- [ ] 【列宽自适应】：长文本列被放宽（最大 720px），标题短的列收窄；`G_o_columns` 指定过宽度的列不动
- [ ] 拖行分隔线：只变这一行的高度，松手后滚动位置 / 行号不对错位；双击行分隔线回到按内容自适应
- [ ] 取消【自动换行】：所有行回到 28px、长文本显示为 `…`；重新勾选后长文本行再次撑高
- [ ] 【行高自适应】把拖过的行高也清掉并重算；拖动列宽后行高会跟着折行结果自动重算（松手约 60ms 后生效）
- [ ] 选区 `Ctrl+C` 粘到 Excel；从 Excel 复制一片 `Ctrl+V` 能铺开；`Delete` 清空
- [ ] 改一个格子后 `Ctrl+Z` 回到原值（橙色小三角一起消失）、`Ctrl+Y` 又能改回来；连续 `Ctrl+Z` 逐步往回退
- [ ] 粘一大片后 `Ctrl+Z`：**一次**退掉整块（包括那次自动补出来的空白行，行数回到粘贴前）；再 `Ctrl+Y` 能整块重做
- [ ] 【追加100空白行】后 `Ctrl+Z`：那 100 行被收回、进度文字回到原来行数；`Ctrl+Y` 再放回来
- [ ] 【重新加载】/ 改显示列之后按 `Ctrl+Z` 不会把值写到别的行上（历史已作废，最多提示一句）
- [ ] 【重新加载】从第一行重取并回到顶部；【每批】改成 100 点它 → 第一批就是 100 行
- [ ] 【跳到最底】滚动条到最底；网络面板能看到连续 `GetTableInfoAndData` 一直到 `已加载 x / 共 x 行`，最后一行有数据（不是淡色未加载区）
- [ ] 滚动加载关闭时点【跳到最底】只到最后一条已加载行，并提示还有多少行未加载
- [ ] 【表信息】面板：表名 / `DbKey` / 行数 / 每批 / 主键与实际一致；列定义行数 = 表的列数，`G_SHOW_COLS` 过滤掉的列是灰字「显示=否」
- [ ] 【表信息】里改一个格子后【刷新】→「未保存的修改」变成 1 个格子；拖一下列宽再【刷新】→「当前宽度」跟着变
- [ ] 【表信息】→【复制为文本】：`http` 下按钮变「已复制 ✓」并能粘进 Excel；`file://`/演示模式下也不报错（走 textarea 兜底）
- [ ] 【表信息】面板 `Esc` / 点遮罩空白处 / 【关闭】都能关；点面板内部不会误关；关闭后画布键盘操作正常
- [ ] 首屏取数失败时打开【表信息】：显示「还没有列信息」而不是 `undefined`；面板不弹任何 JS 错误
- [ ] `G_scrollLoad:false` 时只显示第一批（内容不满一屏也会留白，不再有【前页】/【后页】）；`G_pageSize:0` 时一次取全表
- [ ] 页签切换：列宽重置、排序清空、`G_FixWhere` 按新页签重新生效
- [ ] 点表头排序 / 加筛选 / 点【重新加载】后：列宽与操作前完全一致（自适应宽度不会被打回默认值）
- [ ] 窗口缩放 / F11：canvas 跟着变尺寸（`ResizeObserver`），不出现模糊或错位
- [ ] 打开 `CanvasSheetForTable_Menu.html`：默认 `ZX_CHK_2SY` / `m_templete` 能预览；改每批行数 / 只读·可编辑 / 滚动加载 / 显示列 / 固定条件后点【重新加载】都生效；【演示模式】能开 1200 行
- [ ] 在调用页换 DbKey（如 `ZX_CHK_2SY` → `ACHKDB_39`）：**表名下拉自动变成那个库的表 / 视图**（项数 = 该库对象数），
      新库里没有 `m_templete` 就自动改选第一张表并正常预览；换回原 DbKey 时同名表能被重新选中（命中缓存，不发第二次请求）；
      服务端没重新生成（没有 `GetTableList`）时下拉保持原样、提示里出现 ⚠，但预览照常
- [ ] 只读模式下【保存修改】/【删除选中行】/【删除条件数据】隐藏；切到可编辑后三个按钮出现
- [ ] 【导出 Excel】得到 `.xls`（Excel 能打开、列与画面一致）；【导出 CSV】同样能导出；导出后页面底部没有残留表格
- [ ] 父页传 `btnMakeKariPlan` / `btnKariPlanToRealPlan` / `G_Ikkatu_All` 后三个计划按钮出现；页签不存在时点它只提示、不卡 loading
