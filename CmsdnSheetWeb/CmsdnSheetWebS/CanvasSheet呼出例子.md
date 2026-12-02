# CanvasSheetForTable 呼出（调用）例子

> 被呼出的页面：`CanvasSheetForTable.html`（Canvas 版通用表格页，数据层 `CanvasSheetForTable.js`）。
> 本文只讲**怎么把它叫出来**：传什么参数、从哪儿传、跨域怎么传、各类场景的可复制代码、以及出错怎么查。
> 页面内部实现见 `CanvasSheetForTable_说明.md`；引擎 `Cmsdn_CanvasSheet.js` 不在这里讨论。

## 目录

- [0. 一分钟上手](#0-一分钟上手)
- [1. 参数总表](#1-参数总表)
- [2. 参数从哪儿来（解析优先级）](#2-参数从哪儿来解析优先级)
- [3. 场景 A：直接访问（演示模式）](#3-场景-a直接访问演示模式)
- [4. 场景 B：同站点 `window.open`](#4-场景-b同站点-windowopen)
- [5. 场景 C：同站点 `iframe` 预览](#5-场景-c同站点-iframe-预览)
- [6. 场景 D：跨域 `window.open`（URL `?p=`）](#6-场景-d跨域-windowopenurl-p)
- [7. 场景 E：跨域 URL 逐字段](#7-场景-e跨域-url-逐字段)
- [8. 场景 F：跨域 `iframe` + `postMessage`](#8-场景-f跨域-iframe--postmessage)
- [9. 场景 G：C# 后台拼 URL（ASP.NET）](#9-场景-gc-后台拼-urlaspnet)
- [10. 场景 H：多页签（一个窗口多张表）](#10-场景-h多页签一个窗口多张表)
- [11. 常用参数组合（可直接抄）](#11-常用参数组合可直接抄)
- [12. 父页能拿到什么](#12-父页能拿到什么)
- [13. 排错对照表](#13-排错对照表)
- [14. 自测清单](#14-自测清单)
- [附录 A：取数接口契约](#附录-a取数接口契约)

---

## 0. 一分钟上手

先确定**父页（调用方）和子页（本表格页）是不是同一个 origin**（协议 + 域名 + 端口全同才算同源）。

| 你的情况 | 用哪种传参 | 一行写法 |
| --- | --- | --- |
| 同站点、要 `window.open` | 同站：`sessionStorage[guid]` / `opener.ParentMenuMainParam` | `window.open('CanvasSheetForTable.html?guid=' + guid)` |
| 同站点、要 `iframe` 内嵌 | 同上（`iframe` 与父页同源同 tab，共享 `sessionStorage`） | `<iframe src="CanvasSheetForTable.html?guid=xxx">` |
| **跨域**（不同域名/端口）、`window.open` 或重定向 | 跨域：URL 直传完整参数 | `...CanvasSheetForTable.html?p=` + `encodeURIComponent(JSON.stringify(param))` |
| **跨域**、参数少 | 跨域：URL 逐字段 | `...CanvasSheetForTable.html?DbKey=ZX_CHK_2SY&tableName=m_templete&editable=1` |
| **跨域** `iframe`、参数长/不想进地址栏 | 跨域：`postMessage`（子页加 `?wait=1`） | `frame.contentWindow.postMessage({type:'CanvasSheetMainParam', param:[...]}, '*')` |
| 只想看看长什么样 | 不带任何参数 | 直接访问 `CanvasSheetForTable.html`（1200 行演示数据） |

> 已经封装好的“调用页”：`CanvasSheetForTable_Menu.html`（默认 `ZX_CHK_2SY` / `m_templete`；**DbKey 与表名都是下拉列表**，常用连接 / 常用表直接挑，要别的值选【其它（自定义）】手输；改完参数点【重新加载】或【新窗口打开】）。
> **换 DbKey 时表名下拉会自动换成那个库的表**（服务端 `WebService_MsSqlserver.asmx/GetTableList` 现查 `INFORMATION_SCHEMA.TABLES`；同一 DbKey 只查一次，点【清理参数缓存】可强制重查；查询不可用就保留写死的几项）。
> 只是自己看效果，先用它，别手写 URL。

**最小可用（跨域）**

```js
var url = 'http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?p=' +
          encodeURIComponent(JSON.stringify([{
              DbKey: 'ZX_CHK_2SY',
              G_DB_TABLE_NAME: 'm_templete'
          }]));
window.open(url, '_blank');
```

---

## 1. 参数总表

子页要的是**对象数组** `MainParam = [ {...}, {...} ]`，**一个对象 = 一个页签**。
`MainParam[0]` 是打开后默认选中的页签，其余页签点顶部标签切换。

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `DbKey` | string | ✅ | — | 服务端连接键（`App_Code/WebService_MsSqlserver.cs` 的 `GetConn` 解析成连接串，前端拿不到密码）。例：`ZX_CHK_2SY` / `ZX_CHK_2SYS_39` / `ZX_CHK_39` / `ACHKDB_39` / `ZX_CHK_114` |
| `G_DB_TABLE_NAME` | string | ✅ | — | 表名（可带 schema：`dbo.m_templete`） |
| `G_user_id` | string | 建议 | `test` | 登录者：页头显示、`*_user` 列的取值。**逐字段 URL 模式**不传时默认 `999999` |
| `G_IsNoUpd` | bool | 否 | `true` | `true` = 只读（隐藏【保存修改】/【删除选中行】/【删除条件数据】）<br>`false` = 可编辑。**注意：格子永远能输入，只读只控制“能不能落库”** |
| `G_pageSize` | number | 否 | `30` | 每批行数（首批条数 = 滚动追加每批条数）。`0` = 一次取全表（大表慎用）。常用 `30/100/200/500/1000/2000`。**逐字段 URL 模式**不传则 `100` |
| `G_scrollLoad` | bool | 否 | `true` | `true` = 滚到底自动接下一批；`false` = 只显示第一批（想看更多就加大 `G_pageSize` 或设 `0`） |
| `G_KeysetCol` | string | 否 | `""` | 游标分页用的**唯一列**。不传 = 自动用单列主键；**无主键的大表**传一个唯一列（如自增 `id`）也能每批恒定快。传了非唯一列会漏行，别乱填 |
| `G_SHOW_COLS` | string[] | 否 | `[]` | 只显示这些列，`[]` = 全部列。**隐藏列的原始值仍会参与 `UpdRows`，不会被写空** |
| `G_o_columns` | object | 否 | `{}` | 列定制，见下方“`G_o_columns` 支持的键” |
| `G_FixWhere` | array \| object | 否 | `[]` | 固定条件（永远生效，和页面上手填的筛选叠加）。写法见下方 |
| `G_DelAll_DB_Data_Btn` | bool | 否 | `false` | `true` 才显示【删除全表数据】（很危险，默认不给） |
| `G_wrapText` | bool | 否 | `true` | 内容超列宽自动换行并把行撑高；`false` = 一行显示，超出用 `…` 截断，行高恒 28px |
| `G_autoFitCols` | bool | 否 | `true` | 每张表**第一次装载数据后**按内容算一次列宽（`G_o_columns` 指定宽度、用户拖过的列不动）；算出的宽度会记住，排序 / 筛选 / 重新加载后不变 |
| `btnMakeKariPlan` | bool | 否 | `false` | `true` 显示【制作假计划】（`GetPlanHan`） |
| `btnKariPlanToRealPlan` | bool | 否 | `false` | `true` 显示【假计划导入到真计划】（`SetKariToRealPlan`） |
| `G_Ikkatu_All` | bool | 否 | `false` | `true` 显示【一括➡假计划➡真计划】（先保存修改，再 `GetPlanHan` + `SetKariToRealPlan`） |
| `G_DataSourceServ` | string | 否 | `""` | 与老页面同名，只保存不使用（预留） |

### `G_o_columns` 支持的键

canvas 没有 DOM 可挂样式，所以只映射视觉/交互上真正有意义的 4 项，其余忽略（背景色、字体等不生效）：

```js
G_o_columns: {
    temp_id:   { style: { width: '80px', textAlign: 'right' }, attr: { readonly: true } },
    hinmei:    { attr:  { width: '220' } },          // attr.width 也当列宽
    upd_date:  { style: { 'text-align': 'center' } } // text-align 与 textAlign 等价
}
```

| 键 | 作用 |
| --- | --- |
| `style.width` / `attr.width` | 列宽（`'220px'`、`220` 都认）。指定过的列【列宽自适应】不动它 |
| `style.textAlign` / `style['text-align']` | 对齐：`left` / `center` / `right`，**优先于按类型自动判断** |
| `attr.readonly` | `true`/`1` = 该列只读（真正不让编辑，比老页面写 `<td readonly>` 实在） |
| 其它 | 忽略 |

> 不写 `textAlign` 时的默认对齐（按**数据库列类型**，不看单元格内容）：
> `int/smallint/tinyint/bigint/decimal/numeric/float/real/money/smallmoney` → **右**；
> `date/datetime/datetime2/smalldatetime/time/datetimeoffset` → **居中**；
> `bit` → 居中；其余（`char/varchar/nchar/nvarchar/text/uniqueidentifier…`）→ 左。
> 所以 `varchar` 里存的 `"123"` 仍然左对齐 —— 想右对齐就显式写 `style.textAlign`。

### `G_FixWhere` 的三种写法（都认）

```js
// ① 数组（老页面最常用）
G_FixWhere: [{ name: 'line_cd', value: '01' }, { name: 'del_flg', value: '0' }]

// ② 对象
G_FixWhere: { line_cd: '01', del_flg: '0' }

// ③ 字符串（只用于 URL 逐字段写法）
//    "line_cd=01;del_flg=0"   或   "line_cd:01;del_flg:0"
```

条件会和页面筛选行里手填的条件**同时生效**（AND）。

---

## 2. 参数从哪儿来（解析优先级）

`CanvasSheetForTable.js` 的 `resolveMainParam()` 在 `$(document).ready` 里按下面的顺序找参数，**命中即停**：

```text
① URL  ?p= / ?param= / ?mainParam=      ← 完整 JSON（跨域首选），同步
② URL  逐字段 ?DbKey=..&tableName=..    ← 跨域、URL 好拼，同步
③ sessionStorage[?guid]                 ← 同站点“预写缓存”，同步
④ window.opener.ParentMenuMainParam     ← 同源弹窗，同步（跨域读会被浏览器拒绝，已 try/catch）
⑤ window.message                        ← { type:'CanvasSheetMainParam', param:[...] }，异步
   └─ 都不命中 → 演示模式（1200 行假数据，不连后端）
```

几个直接结论：

1. **跨域只有 ①②⑤ 能走通**。`sessionStorage` 按 origin 隔离，`opener.ParentMenuMainParam` 跨域读会抛 `SecurityError`（页面已包住，不会白屏，但也取不到值）。
2. 同时给多种来源时，**URL 优先**（方便你在地址栏临时改参数覆盖菜单页传的值）。
3. `?guid=` 与 `?p=` 可以同时出现，互不冲突：`?guid=abc&p=...` 会先用 `p`，再把参数顺手写进 `sessionStorage[abc]`。
4. `postMessage` 是异步的，只有在 `?wait=1`（或 `?from=postMessage`）时才会**等**它；否则页面先按演示模式初始化，后到的消息只会提示“已初始化”，不会重新取数。

---

## 3. 场景 A：直接访问（演示模式）

```text
http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html
```

- 取不到任何参数 → 自动生成 **1200 行演示数据**，每批 30 行，页头提示“当前是演示数据，不对后端取数”。
- 用来验证画布交互（滚动加载、编辑、列宽、导出、撤销）最方便，**不需要后端、不需要 asmx**。
- 演示模式下写库按钮会提示“演示数据模式：不连后端，保存已跳过”。

> 必须走 `http://`（IIS / VS 调试），不要直接双击 HTML（`file://` 下 ajax 会被拦）。

---

## 4. 场景 B：同站点 `window.open`

同源时最省事：父页先把“对象数组”放到两个地方，子页自己会取。

```html
<!-- 父页（与子页同站点） -->
<script>
    // ① 保存参数的全局变量（也可以在页面里引入 Js/ParentMenuCom.js，它只声明了这一句）
    var ParentMenuMainParam;

    /* ② guid 生成（本工程各菜单页各有一份，形状一致即可） */
    function generateGUID() {
        if (window.crypto && window.crypto.getRandomValues) {
            var a = new Uint32Array(4);
            window.crypto.getRandomValues(a);
            return Date.now().toString(16) + '-' + a[0].toString(16);
        }
        return Date.now().toString(16) + '-' + Math.floor(Math.random() * 0xffffffff).toString(16);
    }

    /* ③ 呼出 */
    function openCanvasSheet() {
        var paramsArray = [{
            DbKey: 'ZX_CHK_2SY',
            G_user_id: '999999',
            G_DB_TABLE_NAME: 'm_templete',
            G_IsNoUpd: true,
            G_pageSize: 100,
            G_SHOW_COLS: [],
            G_o_columns: {},
            G_FixWhere: [],
            G_DelAll_DB_Data_Btn: false,
            G_scrollLoad: true
        }];

        var guid = generateGUID();

        // ④ 预写 sessionStorage[guid]（推荐：同 tab 刷新、Ctrl+F5 都还能用）
        try { sessionStorage.setItem(guid, JSON.stringify(paramsArray)); } catch (e) { }

        // ⑤ 兜底：子页也会读 opener 上的这个全局（必须是“对象数组”，不能是 JSON 字符串）
        window.ParentMenuMainParam = paramsArray;

        // ⑥ 打开（guid 让子页知道去 sessionStorage 里读哪一条）
        var win = window.open('CanvasSheetForTable.html?guid=' + encodeURIComponent(guid), '_blank');
        if (!win) alert('浏览器拦截了新窗口，请允许本站弹出窗口');
    }
</script>

<button onclick="openCanvasSheet()">打开表格</button>
```

要点：

- `ParentMenuMainParam` 必须是**对象数组**。传 `JSON.stringify(...)` 字符串进去，子页 `MainParam[0]` 会是字符，取不到 `DbKey`，直接进演示模式。
- 一定要带 `?guid=`，否则子页不会去 `sessionStorage` 找参数（只能退回 `opener` 那条路）。
- 连续打开两个子窗口时，`opener.ParentMenuMainParam` 是**同一个变量**，可能互相覆盖 → 用 `sessionStorage[guid]` 这条主路更安全。

### 4.1 手里只有 URL，没有父页（比如从别的系统跳过来）

同站点也可以用 URL 直传（见场景 D/E），效果一样，只是参数在地址栏可见。

---

## 5. 场景 C：同站点 `iframe` 预览

```html
<iframe id="cvFrame"
        style="width:100%;height:640px;border:1px solid #d0d0d0"></iframe>
<script>
    var paramsArray = [{ DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_templete',
                         G_IsNoUpd: true, G_pageSize: 100 }];

    // iframe 与父页同源、同 tab → 共享 sessionStorage。
    // 顺序很重要：先写 sessionStorage，最后再设 src（写在 HTML 的 src 里会提前开始加载，
    // 万一子页先初始化就可能进了演示模式）。
    sessionStorage.setItem('abc123', JSON.stringify(paramsArray));
    document.getElementById('cvFrame').src = 'CanvasSheetForTable.html?guid=abc123';
</script>
```

- `iframe` 里的 `window.opener` **不是**父页，所以只能走 `sessionStorage`（或 URL 直传）。
- 每次换参数建议换一个新 `guid`（或加 `&_t=` + 时间戳），否则浏览器可能用缓存。
- 父页想知道子页画没画出来：同源可直接读 `frame.contentWindow.canvasSheet`，见第 12 节。

---

## 6. 场景 D：跨域 `window.open`（URL `?p=`）

跨域时 `sessionStorage` / `opener` 都用不了，**把整个参数数组塞进 URL** 最稳。

```html
<!-- 放在任意域名 / 端口的页面里 -->
<button onclick="openSheet()">打开表格</button>
<script>
function openSheet() {
    var base  = 'http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html';
    var param = [{
        DbKey: 'ZX_CHK_2SY',            // 服务端 GetConn 的连接键
        G_user_id: '999999',            // 登录者
        G_DB_TABLE_NAME: 'm_templete',  // 表名
        G_IsNoUpd: true,                // true = 只读；false = 可编辑
        G_pageSize: 100,                // 每批行数
        G_SHOW_COLS: [],                // [] = 全部列
        G_o_columns: {},                // 列宽/对齐/只读，可省
        G_FixWhere: [],                 // 固定条件，可省
        G_DelAll_DB_Data_Btn: false,    // 是否显示【删除全表数据】
        G_scrollLoad: true              // 滚动加载
    }];

    var url = base + '?p=' + encodeURIComponent(JSON.stringify(param));
    var win = window.open(url, '_blank');
    if (!win) alert('浏览器拦截了新窗口，请允许弹出窗口');
}
</script>
```

生成的地址形如：

```text
http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?p=%5B%7B%22DbKey%22%3A%22ZX_CHK_2SY%22%2C%22G_user_id%22%3A%22999999%22%2C...%7D%5D
```

- **必须** `encodeURIComponent`（JSON 里有 `{}[]",:` 等字符，不编码会被截断）。
- 用 `?param=` / `?mainParam=` 也行，三个键都认。
- 也可以先把 JSON 做 **base64** 再放 `?p=`（含中文也能正确解出来），页面两种都试。
- 参数很多（`G_o_columns` 大、多页签）时注意 **URL 长度**：各浏览器约 2KB 起就会出问题，IIS 默认请求行上限更小 → 改用场景 F（`postMessage`）。

### 6.1 带完整定制的跨域例子

```js
var param = [{
    DbKey: 'ZX_CHK_2SY',
    G_user_id: '999999',
    G_DB_TABLE_NAME: 'm_templete',
    G_IsNoUpd: false,                       // 可编辑（出现 保存修改 / 删除 按钮）
    G_pageSize: 200,
    G_scrollLoad: true,
    G_DelAll_DB_Data_Btn: false,
    G_SHOW_COLS: ['temp_id', 'kbn', 'hinmei', 'suisuu', 'kakaku', 'upd_date'],
    G_FixWhere: [{ name: 'del_flg', value: '0' }],
    G_o_columns: {
        temp_id:  { style: { width: '90px',  textAlign: 'right' }, attr: { readonly: true } },
        hinmei:   { style: { width: '260px' } },
        suisuu:   { style: { width: '100px', textAlign: 'right' } },
        upd_date: { style: { width: '150px', textAlign: 'center' } }
    }
}];
window.open(base + '?p=' + encodeURIComponent(JSON.stringify(param)), '_blank');
```

### 6.2 配套测试页：`CanvasSheetForTable_CrossDomainTest.html`

本工程根目录下有一个**单文件、不引用任何 js/css** 的测试页，专门验证本节：

```
http://<你的站点>/CmsdnSheetWebS/CanvasSheetForTable_CrossDomainTest.html
```

（把它拷到别的域名 / 端口 / 甚至 `file://` 双击打开都能用 —— 它不需要 jQuery，也不访问后端。）

| 区域 | 作用 |
| --- | --- |
| 顶部「目标页面」 | 三个预设：**用本站点**（同源，先排除跨域因素）、**10.160.200.39**（真跨域）、**相对路径**；也可以手工填任意地址 |
| ① 参数 | DbKey、表名、`G_user_id`、只读/可编辑、`G_pageSize`、`G_scrollLoad`、`G_SHOW_COLS`、`G_FixWhere`、`G_o_columns`、`G_KeysetCol`…；勾「第 2 个页签」可验证数组里多个对象 |
| ② 编码方式 | `?p=` + `encodeURIComponent(JSON)`（标准）/ `?p=` + base64 / `?p=` + **原文**（故意让它被 `&` 截断，用来看“没编码”长什么样） |
| ④ 生成的 URL | 实时显示**字节数**（>2000 变红并提示改用场景 F）、复制、【▶ 新窗口打开】（`window.open`）、同源 iframe 预览 |
| ⑤ 自检 | 用与子页**同款**的 `qsPick / qsBool / b64ToUtf8 / tryParseParamJson` 把 URL 反解一遍，再与表单逐字段比对（含页签数） |

自检全绿 ⇒ URL 这一段没问题（子页一定能拿到参数）；此时子页还空白，就说明问题在
网络 / `DbKey` / 表名 / 服务端，与传参无关 —— 这把「URL 拼错」和「服务端取不到数」两类问题彻底分开了。

> 测试页里那 4 个解析函数是**照抄** `CanvasSheetForTable.js` 的（同名同逻辑）。
> 以后子页改了解析规则，记得同步改测试页，否则自检会骗人。

---

## 7. 场景 E：跨域 URL 逐字段

参数少、想让 URL 一眼能读时用这种。**不用包 JSON**，页面自己拼。

```text
http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?DbKey=ZX_CHK_2SY&tableName=m_templete&G_user_id=999999&editable=1&G_pageSize=100&G_SHOW_COLS=temp_id,kbn,hinmei&G_FixWhere=line_cd=01;del_flg=0&G_scrollLoad=false
```

（实际调用写一行；上面为便于阅读才折行。`;` 在 URL 里可以原样写，也可以写成 `%3B`。）

### 7.1 字段与别名

| 页面字段 | 逐字段写法（任选其一） | 值的形式 |
| --- | --- | --- |
| `DbKey` | `DbKey` / `dbKey` | 纯文本 |
| `G_DB_TABLE_NAME` | `tableName` / `table` / `G_DB_TABLE_NAME` | 纯文本（`dbo.表名` 也可以） |
| `G_user_id` | `G_user_id` / `userId` | 纯文本；不传默认 `999999` |
| `G_IsNoUpd` | `G_IsNoUpd` / `readOnly` / `readonly` | `true/false/1/0/yes/no`；**也可以反过来用 `editable=1` 或 `canEdit=1` 表示可编辑** |
| `G_pageSize` | `G_pageSize` / `pageSize` | 整数，`0` = 全表 |
| `G_scrollLoad` | `G_scrollLoad` / `scrollLoad` | 布尔 |
| `G_SHOW_COLS` | `G_SHOW_COLS` / `showCols` | 逗号/分号/空格分隔：`a,b,c` |
| `G_FixWhere` | `G_FixWhere` / `fixWhere` | `列=值;列2=值2`、`列:值`、JSON 对象、JSON 数组，四种都认 |
| `G_o_columns` | `G_o_columns` / `oColumns` | JSON 对象（要 `encodeURIComponent`） |
| `G_DelAll_DB_Data_Btn` | `G_DelAll_DB_Data_Btn` / `delAllBtn` | 布尔 |
| `btnMakeKariPlan` / `btnKariPlanToRealPlan` / `G_Ikkatu_All` | 同名 | 布尔 |
| `G_wrapText` / `G_autoFitCols` | 同名 | 布尔，默认 `true` |

> 布尔值认：`1/true/y/yes/on` = 真，`0/false/n/no/off` = 假。

### 7.2 只给两个必填字段的最小 URL

```text
http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?DbKey=ZX_CHK_2SY&tableName=m_templete
```

其余全走默认：只读、每批 100（逐字段模式的默认值）、滚动加载、全部列。

### 7.3 带 `G_o_columns` 的逐字段写法

```js
var base = 'http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html';
var oCols = { suisuu: { style: { textAlign: 'right' } }, upd_date: { style: { textAlign: 'center' } } };

var url = base
    + '?DbKey=' + encodeURIComponent('ZX_CHK_2SY')
    + '&tableName=' + encodeURIComponent('m_templete')
    + '&G_user_id=' + encodeURIComponent('999999')
    + '&G_pageSize=100'
    + '&G_o_columns=' + encodeURIComponent(JSON.stringify(oCols));
window.open(url, '_blank');
```

---

## 8. 场景 F：跨域 `iframe` + `postMessage`

参数不想出现在地址栏、或 URL 太长时用这种。子页 URL 上加 `?wait=1` 表示“先别急着进演示模式，等我父页的消息”。

```html
<iframe id="cvFrame"
        src="http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html?wait=1"
        style="width:100%;height:640px;border:0"></iframe>
<script>
document.getElementById('cvFrame').onload = function () {
    this.contentWindow.postMessage({
        type: 'CanvasSheetMainParam',          // 固定 type，页面只认这个
        param: [{                              // 数组：一个对象一个页签
            DbKey: 'ZX_CHK_2SY',
            G_user_id: '999999',
            G_DB_TABLE_NAME: 'm_templete',
            G_IsNoUpd: true,
            G_pageSize: 100,
            G_SHOW_COLS: [],
            G_FixWhere: []
        }]
    }, '*');                                   // 想收紧就把 '*' 换成子页的 origin
};
</script>
```

规则：

| 项 | 说明 |
| --- | --- |
| 消息结构 | `{ type:'CanvasSheetMainParam', param:[...] }`；`param` 也可以写成 `MainParam` |
| `?wait=1` | 先等消息，**默认 10 秒**超时；超时才进演示模式（页头会提示） |
| `?waitms=5000` | 自定义等待毫秒数 |
| 没有 `?wait=1` | 页面立刻按演示模式初始化；后到的消息只提示“已初始化”，**不会重新取数**（要换表就刷新，或改 src 重新加载） |
| targetOrigin | 用 `'*'` 最简单；生产可写死子页 origin，例如 `'http://10.160.200.39'` |
| `window.open` + `postMessage` | 同样可行：`var w = window.open(url + '?wait=1'); w.onload = function(){ w.postMessage({...}, '*'); }`（跨域读 `w.onload` 会被拒，建议改成轮询 `w.postMessage` 或让子页自己等） |

> 最省心的组合：**跨域一次性传完 → 用场景 D（URL `?p=`）**；**参数超过 ~1.5KB 或不想暴露 → 用场景 F**。

---

## 9. 场景 G：C# 后台拼 URL（ASP.NET）

后台生成 URL 的好处：`DbKey` / 表名 / 条件可以按登录者、画面参数动态算，前端不用拼字符串。

```csharp
using System;
using System.Text;
using System.Collections.Generic;
using System.Web;
using System.Web.Script.Serialization;

public static class CanvasSheetUrl
{
    // 站点内相对路径也行（同站 window.open）；跨域调用必须是完整 http:// 地址
    public const string PageUrl = "http://10.160.200.39/CmsdnSheetWebS/CanvasSheetForTable.html";

    /// <summary>整包参数走 ?p=（跨域 / 同站都能用，参数最全）</summary>
    public static string BuildByJson(string dbKey, string tableName, string userId,
                                     bool readOnly = true, int pageSize = 100)
    {
        var param = new List<Dictionary<string, object>>
        {
            new Dictionary<string, object>
            {
                { "DbKey",            dbKey },
                { "G_user_id",        userId },
                { "G_DB_TABLE_NAME",  tableName },
                { "G_IsNoUpd",        readOnly },
                { "G_pageSize",       pageSize },
                { "G_SHOW_COLS",      new string[0] },
                { "G_o_columns",      new Dictionary<string, object>() },
                { "G_FixWhere",       new Dictionary<string, object>() },
                { "G_scrollLoad",     true },
                { "G_DelAll_DB_Data_Btn", false }
            }
        };

        string json = new JavaScriptSerializer().Serialize(param);
        return PageUrl + "?p=" + Uri.EscapeDataString(json);
    }

    /// <summary>逐字段（URL 短、好读；复杂定制请用 BuildByJson）</summary>
    public static string BuildByFields(string dbKey, string tableName, string userId,
                                       bool editable, int pageSize, string fixWhere)
    {
        var sb = new StringBuilder(PageUrl);
        sb.Append("?DbKey=").Append(HttpUtility.UrlEncode(dbKey));
        sb.Append("&tableName=").Append(HttpUtility.UrlEncode(tableName));
        sb.Append("&G_user_id=").Append(HttpUtility.UrlEncode(userId));
        sb.Append("&G_pageSize=").Append(pageSize);
        if (editable) sb.Append("&editable=1");
        if (!string.IsNullOrEmpty(fixWhere))
        {
            sb.Append("&G_FixWhere=").Append(Uri.EscapeDataString(fixWhere));   // 例 "line_cd=01;del_flg=0"
        }
        return sb.ToString();
    }
}
```

页面里用（WebForms）：

```aspx
<input type="button" value="打开表格" onclick="openSheet()" />
<asp:HiddenField ID="hidSheetUrl" runat="server" ClientIDMode="Static" />

<script>
    function openSheet() {
        var url = document.getElementById('hidSheetUrl').value;   // 后台赋值，避免 & 被 HTML 转义
        window.open(url, '_blank');
    }
</script>
```

```csharp
// Page_Load
hidSheetUrl.Value = CanvasSheetUrl.BuildByJson("ZX_CHK_2SY", "m_templete", "999999", false, 200);
```

> ⚠ 不要把 URL 直接写进 `<%= ... %>` 的 JS 字符串里：`&` 会被 HTML 编成 `&amp;`，`"` 会截断字符串。
> 放 hidden / `data-` 属性，或统一 `Server.HtmlEncode` 后再 `decodeURIComponent`。

MVC / 非 WebForms：`JavaScriptSerializer` 换成 `Newtonsoft.Json` 也一样，其余不变。

---

## 10. 场景 H：多页签（一个窗口多张表）

`MainParam` 是**数组**，一个对象 = 一个页签；`[0]` 是默认选中的那个，其余点顶部标签切换。

```js
var param = [
    {   // 页签 1
        DbKey: 'ZX_CHK_2SY', G_user_id: '999999',
        G_DB_TABLE_NAME: 'm_templete',
        G_IsNoUpd: true, G_pageSize: 100
    },
    {   // 页签 2（可以换库、换表、各带自己的条件与列定制）
        DbKey: 'ZX_CHK_2SYS_39', G_user_id: '999999',
        G_DB_TABLE_NAME: 'm_line',
        G_IsNoUpd: false, G_pageSize: 200,
        G_FixWhere: { line_cd: '01' },
        G_SHOW_COLS: ['line_cd', 'line_name', 'upd_date']
    },
    {   // 页签 3
        DbKey: 'ZX_CHK_2SY', G_user_id: '999999',
        G_DB_TABLE_NAME: 'm_templete2',
        G_IsNoUpd: true, G_pageSize: 100
    }
];
window.open(base + '?p=' + encodeURIComponent(JSON.stringify(param)), '_blank');
```

页签行为：

- 页签名 = 表名（英文加汉字名，取不到汉字名时直接用英文名）。
- 切页签会**重设**该页签的 `G_IsNoUpd` / `G_pageSize` / `G_scrollLoad` / `G_FixWhere` / `G_SHOW_COLS` / `G_o_columns` / 计划三按钮；
  并清空上一张表的排序、列宽、筛选（不会串表）。
- 多页签时 `postMessage` 同样传数组，一次给全。

---

## 11. 常用参数组合（可直接抄）

### 11.1 只读总览（默认形态）

```js
{ DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_templete',
  G_IsNoUpd: true, G_pageSize: 100, G_scrollLoad: true }
```
效果：只有【重新加载】【列宽自适应】【行高自适应】【导出 Excel】【导出 CSV】【表信息】等按钮，没有保存/删除。

### 11.2 可编辑维护（含删除）

```js
{ DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_templete',
  G_IsNoUpd: false, G_pageSize: 100,
  G_DelAll_DB_Data_Btn: false }
```
效果：多出【保存修改】【删除选中行】【删除条件数据】。
【删除条件数据】是“按当前筛选 + 固定条件整批删”，**没有任何条件时会拒绝执行**（防止清表）；
真想清表才把 `G_DelAll_DB_Data_Btn` 设 `true`，会多一个需要二次确认的【删除全表数据】。

### 11.3 只看几列 + 固定条件 + 列宽/对齐

```js
{
  DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_templete',
  G_IsNoUpd: true, G_pageSize: 100,
  G_SHOW_COLS: ['temp_id', 'kbn', 'hinmei', 'suisuu', 'upd_date'],
  G_FixWhere: [{ name: 'del_flg', value: '0' }],
  G_o_columns: {
      temp_id:  { style: { width: 90, textAlign: 'right' }, attr: { readonly: true } },
      hinmei:   { style: { width: 260 } },
      upd_date: { style: { width: 150, textAlign: 'center' } }
  }
}
```

### 11.4 大表：每批 500 + 滚动加载

```js
{ DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_templete_big',
  G_IsNoUpd: true, G_pageSize: 500, G_scrollLoad: true }
```

### 11.5 一次取全表（小心）

```js
{ DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_small_master',
  G_IsNoUpd: true, G_pageSize: 0, G_scrollLoad: false }
```
`G_pageSize: 0` = 服务端一次返回全部行；几十万行的表不要这么用（浏览器会卡）。

### 11.6 计划三按钮

```js
{ DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_templete',
  G_IsNoUpd: false, G_pageSize: 100,
  btnMakeKariPlan: true, btnKariPlanToRealPlan: true, G_Ikkatu_All: true }
```
三个按钮会调 `GetPlanHan` / `SetKariToRealPlan`；成功后弹确认框问“是否跳到对应页签”（`MainParam` 里没有那张表就只提示，不会卡 loading）。

### 11.7 不换行 / 固定行高（列多、行多时更紧凑）

```js
{ DbKey: 'ZX_CHK_2SY', G_user_id: '999999', G_DB_TABLE_NAME: 'm_templete',
  G_IsNoUpd: true, G_pageSize: 200, G_wrapText: false, G_autoFitCols: false }
```

---

## 12. 父页能拿到什么

### 12.1 同源：可以直接读子页状态

```js
var win = window.open('CanvasSheetForTable.html?guid=' + guid, '_blank');

// 3 秒后看看画出来没有（子页是异步取数 + 画 canvas）
setTimeout(function () {
    try {
        if (!win || !win.document || !win.document.getElementById('canvasSheetHost')) {
            console.log('子页还没画出画布');
            return;
        }
        var sheet = win.canvasSheet;                       // 引擎实例
        if (!sheet) { console.log('子页取数未完成/失败'); return; }
        console.log('已渲染行数 =', sheet.getRowCount(),
                    '　本段总行数 =', sheet.getTotalRows(),
                    '　当前筛选 =', sheet.getFilters());
    } catch (e) {
        console.log('读取被拒绝（跨域或被禁用）：', e);
    }
}, 3000);
```

- 判据：`#canvasSheetHost` 存在 + `win.canvasSheet` 存在。
- 常用方法：`getRowCount()`（当前已渲染行）、`getTotalRows()`（本段总行）、`getFilters()`（页面上手填的筛选）。
  其它方法以 `Cmsdn_CanvasSheet.js` 为准。
- `iframe` 同理：`document.getElementById('cvFrame').contentWindow.canvasSheet`（必须同源）。

### 12.2 跨域：读不到，也拿不到回调

- 跨域时读 `win.document` / `win.canvasSheet` 一律被浏览器拒绝（`SecurityError`）。
- **当前页面没有向父页回传结果的实现**（没有 `postMessage` 回父窗口的逻辑）。
  需要“子页告诉父页选了哪行 / 保存成功”时，得在 `CanvasSheetForTable.js` 里加：
  `window.parent.postMessage({ type:'CanvasSheetEvent', name:'saved', rows:n }, '*')`，
  父页 `window.addEventListener('message', ...)` 接收。**这是要自行扩展的点，别指望现成的。**
- 想确认“参数到底送到了没有”最直接的办法：看子页页头那行提示文字（表名 + 只读/可编辑 + 每批行数 + guid），
  送达了才会显示真实表名，否则是“未取到页面参数……演示数据”。

---

## 13. 排错对照表

| 症状 | 最可能的原因 | 处理 |
| --- | --- | --- |
| 打开后**一片白**，什么都没有 | ① JS 语法/加载错误（改过代码没 `Ctrl+F5`）<br>② `$(document).ready` 里抛异常（老版本跨域读 `opener` 抛 `SecurityError`，已修） | F12 → Console 看第一条红色错误；`Ctrl+F5` 强刷；确认 `?ver=` 已更新 |
| 页头写“**未取到页面参数……演示数据**”，但地址栏明明有参数 | ① JSON 没 `encodeURIComponent`，被 `&` 截断<br>② 字段名拼错（大小写敏感：`DbKey`、`G_DB_TABLE_NAME`）<br>③ 传的是 JSON 字符串而不是数组/对象 | Console 执行 `new URL(location.href).searchParams.get('p')` 看值；用本文场景 D 的写法 |
| 页签出来了，但**没有数据**、也没有报错 | 表本身为空 / `G_FixWhere` 把数据全过滤掉了 / `G_SHOW_COLS` 名字写错（列被隐藏光了） | 先把 `G_FixWhere`、`G_SHOW_COLS` 都去掉试一次 |
| 页签有，但提示“**取数失败**：…GetTableInfoAndData” | ① `DbKey` 在 `GetConn` 里没有对应连接<br>② 表名不存在 / 没权限<br>③ `App_Code` 改过但**站点没重新编译** | 浏览器 Network 看 `.asmx` 的响应文本；IIS 里重启站点 / VS 重新生成 |
| 数据一多，**滚动越往下越慢**（头几屏很快，后面每批要等好几秒） | ① 表没有**单列主键**（`m_templete` 这类）→ 用不了游标分页，退回 `ROW_NUMBER()+BETWEEN` 深分页<br>② 站点没重新生成 → 还在跑旧的 `GetTableInfoAndData`（每批 4 次 sys 查询 + 全表 `count(*)`）<br>③ 每批 30 行太少：100 万行要滚 3 万多次 | ① 给表建主键；不能建就用 `G_KeysetCol` 指定唯一列（如自增 id）<br>② 重新生成 / 重启 IIS 站点<br>③ `G_pageSize` 调到 200~500，并确认表在排序列上有索引 |
| 点【保存修改】没反应 / 提示主键 | 表**没有主键** → 页面拒绝更新删除 | 给表建主键；只读看数据不受影响 |
| 数字列**没有靠右** | 该列数据库类型是 `varchar`/`nvarchar`（存的是数字文本） | 在 `G_o_columns` 里写 `style.textAlign:'right'` |
| 日期显示成 `2026-01-01T00:00:00` | 列类型是 `date` / `smalldatetime` / `datetimeoffset`，后端只对 `datetime`/`datetime2` 做了格式化 | 见 `CanvasSheetForTable_说明.md` 的“已知限制”，或让后端扩展 `IsColType_Datetime` |
| 跨域 `iframe` 里**空白/被拒绝** | 子站设置了 `X-Frame-Options: SAMEORIGIN` 或 CSP `frame-ancestors` | 改 IIS 响应头，或改用 `window.open`（场景 D） |
| `window.open` 返回 `null` | 浏览器拦截弹窗（不是用户点击触发 / 站点评级） | 在真实点击事件里调用；或改用 `iframe`；或提示用户允许弹窗 |
| 中文表名/条件**乱码** | 编码不一致（页面不是 UTF-8 / 用了 `escape()`） | 统一 UTF-8，用 `encodeURIComponent`（C# 用 `Uri.EscapeDataString`） |
| 报 `HTTP 404.15` / `414 Request-URI Too Long` | URL 太长（`G_o_columns` 大、多页签） | 改用 `postMessage`（场景 F），或减少参数 |
| 改了地址栏参数**没生效** | 浏览器用了缓存 / `sessionStorage[guid]` 里的旧参数 | 换新 `guid` 或加 `&_t=` + 时间戳；`Ctrl+F5` |

### 关于 `DbKey` 与数据库名

- 服务端 `App_Code/WebService_MsSqlserver.cs` 的 `GetConn` 里，`ZX_CHK_2SY` 与原有的 `ZX_CHK_2SYS` / `ZX_CHK_2SYS_39` 已经做了**别名映射**（都连 `10.160.200.39 / ZX_CHK_2SYS`）。
- 别名改的是 `App_Code`（编译型），**必须在 IIS 里重新编译/重启站点才生效**，否则仍按旧逻辑报“没有匹配的连接”。
- 传之前先确认这台 Web 服务器能连通那个 IP（数据库在本机/内网另说）。

---

## 14. 自测清单

上线/交付前逐条打勾：

- [ ] 不带参数打开 → 演示模式有 1200 行，能滚动、能编辑、能导出（证明引擎与静态资源没问题）
- [ ] `?DbKey=..&tableName=..` 最小 URL → 页签出现、表头正确、数据有行
- [ ] `?p=` 完整 JSON → 同上（参数与逐字段等价）
- [ ] 可编辑（`G_IsNoUpd:false`）→ 【保存修改】改一行能落库，刷新后数据变了
- [ ] 只读（`G_IsNoUpd:true`）→ 没有保存/删除按钮，格子能输入但按保存会提示只读
- [ ] `G_FixWhere` → 页头筛选行能看见固定条件生效；【删除条件数据】只删条件下那批
- [ ] `G_SHOW_COLS` → 只显示指定列；编辑保存后**隐藏列的旧值没被写空**
- [ ] `G_o_columns` → 指定宽度生效、`textAlign` 生效、`attr.readonly` 那列点不进编辑
- [ ] `G_pageSize:0` → 一次全部行；`G_scrollLoad:false` → 只有第一批
- [ ] 多页签 → 切页签排序/筛选/列宽不串表
- [ ] 跨域三条路各试一次：`?p=`、逐字段、`?wait=1`+`postMessage`
- [ ] 跨域 iframe → 没有被 `X-Frame-Options` 拦
- [ ] 无主键表（如 `m_templete`）→ 能看能导出、不报 `ORDER BY )` 语法错
- [ ] 页头提示文字与实际传参一致（表名、只读/可编辑、每批行数）

---

## 附录 A：取数接口契约

页面每次取数只调一个 WebMethod（`CanvasSheetForTable.js` 的 `fetchPage()`）：

```text
POST  WebService_MsSqlserver.asmx/GetTableInfoAndData        （相对路径 → 与页面同源）

入参（JSON）:
{
  "DbKey":      "ZX_CHK_2SY",          // 服务端映射连接串
  "tableName":  "m_templete",
  "pageNumber": 1,                     // 从 1 开始
  "pageSize":   100,                   // 0 = 全表
  "whereObjs":  [ ["line_cd","01"], ["del_flg","0"] ],   // 页面筛选 + G_FixWhere
  "sortStr":    "upd_date DESC"        // 可为空
}

返回（JSON）:
{
  "Table0": [ { "ColumnName":"temp_id", "DataType":"int", "DataLength":4,
                "IsPrimaryKey":true, "IsNullable":false }, ... ],   // 列信息 → 决定表头/对齐
  "Table1": [ { "temp_id":1, "kbn":"01", ... }, ... ],              // 本批行
  "Table2": [ { "cnt": 12345 } ]                                    // 总行数
}
```

> **滚动加载从第 2 批起**改调 `GetTableInfoAndDataEx`（多三个参数），每批代价恒定，与滚到第几行无关：
>
> ```text
> POST  WebService_MsSqlserver.asmx/GetTableInfoAndDataEx
> {
>   ...同上 6 个字段...,
>   "noCount":    "1",             // "1" = 不算总件数（Table2 不返回）
>   "keyCol":     "temp_id",       // 游标列：单列主键 / G_KeysetCol / 排序键
>   "lastKeyObj": "[\"12345\"]"    // 上一批最后一行的该列值（JSON 数组，服务端只取第一个）
> }
>
> // 服务端 SQL 大致是：
> //   SELECT TOP (100) ... FROM 表 WHERE [temp_id] > 12345 AND (原条件) ORDER BY [temp_id]
> ```
>
> `keyCol` 为空（无主键 / 复合主键 / 按非主键列排序）时这一层自动不生效，
> 退回 `pageNumber` 页码分页 —— 结果一样，只是越滚越慢。
> 服务端没重建、方法不存在时，页面第一次调用失败就会退回老的 `GetTableInfoAndData`，不会白屏。

写库相关（可编辑模式下才用）：

| WebMethod | 用途 |
| --- | --- |
| `UpdRows` | 保存修改（已有行，按主键定位） |
| `InsRows` | 新增行（【追加100空白行】/ 粘贴补出来的行，纯 INSERT） |
| `DelRow` | 删除选中行（逐行，按主键） |
| `DelRowsByWhere` | 【删除条件数据】（一条 `DELETE … WHERE`，按筛选 + 固定条件） |
| `DelAllData` | 【删除全表数据】（整表，`G_DelAll_DB_Data_Btn` 才显示） |
| `GetPlanHan` / `SetKariToRealPlan` | 制作假计划 / 假计划导入真计划 |

> 这些方法都由页面自己调，**调用方不需要感知**；只要 `DbKey` / 表名 / 主键对，按钮就都能用。
> 完整字段契约与“已知限制”见 `CanvasSheetForTable_说明.md`。


