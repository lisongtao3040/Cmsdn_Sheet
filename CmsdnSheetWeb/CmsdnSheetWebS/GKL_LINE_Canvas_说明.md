# 生产线主数据（Canvas 版）—— `GKL_LINE_Canvas.html`

`GKL_LINE.aspx` 的 **1:1 Canvas 复刻版**：同样的页头、录入行、4 张印章、13 列表格、
同样的【更新】/【登録】/【削除】，只把「GridView 的 DOM 表格」换成
「`Cmsdn_CanvasSheet.js` 画在 `<canvas>` 上」，把「`.aspx.cs` 里的 SQL」换成
「`WebService_MsSqlserver.asmx` 的通用方法」。

---

## 1. 文件清单

| 文件 | 作用 |
|---|---|
| `GKL_LINE_Canvas.html` | 页面骨架：banner / 工具条 / 录入行（含 4 个印章画布）/ 网格容器 / 4 个隐藏 file input / 图片预览层 |
| `GKL_LINE_Canvas.css` | 外观：`tmp.css` 里用到的那几条（`.ms_input`、`.jq_title_div`、`.jq_ms`、banner 橙金渐变）搬过来 + 本页补充样式 |
| `GKL_LINE_Canvas.js` | 全部逻辑：参数解析 → 取数 → 画网格 → 录入行回填 → 更新/登録/削除 |
| `Cmsdn_CanvasSheet.js` | Canvas 表格引擎（**本次新增 `type:'image'` 图片列支持**，见第 7 节） |
| `Cmsdn_CanvasSheet.css` | 引擎样式（容器定位 + 编辑浮层），本页直接用 |
| `GKL_LINE_Canvas_Menu.html` | **MENU ／ 测试启动台**：单文件、不依赖工程任何文件，用「场景 D（`window.open` + URL `?p=`）」启动子页，见第 3.1 节 |
| `GKL_LINE_Canvas_说明.md` | 本文档 |

> 本页**不引用** `jquery`、`Cmsdn_Sheet.js`、`tmp.css`、`RW_LINE.js`、`GKL_LINE.js`，
> 原生 `fetch` + `<canvas>`，可以单独拷走使用。

---

## 2. 与 `GKL_LINE.aspx` 的 1:1 对照

### 2.1 界面

| `GKL_LINE.aspx` | 本页 | 说明 |
|---|---|---|
| `.banner`「生产线 DWP2.0」+ `tbxUserId` + `tbxLineCd` | 同左 | 两个框都 `disabled`，值来自参数 |
| `btnUpdate` / `btnInsert` / `btnDelete` | `#btnUpdate` / `#btnInsert` / `#btnDelete` | 文字一致：更新 / 登録 / 削除 |
| 提示文字「*图片登录更新的时候，如果不选择图片，那么这个图片项目就不更新」 | 同左 | 一直显示在工具条右侧 |
| `#divGvwTitle` + `.ms_input` 第一行：`tbxline_cd` / `tbxline_name` / `tbxdepartment_cd` / `tbxcj_suu` / `tbxqianTxt` + 4 个 `asp:Image` | 同左，`asp:Image` 换成 `<canvas class="gkl_seal">` | 40×40，双击选图；每个 td 的 width 与 `COLUMNS` 逐一相等（`table-layout:fixed` + `box-sizing:border-box`） |
| **标题行**（`.ms_input` 第二行）「生产线CD / 生产线名 / 部门 / CJ_SUU / 起案汉字 / 起案 / 确认 / 审查 / 承认 / 更新者 / 更新日 / 登录者 / 登录日」 | **不用 HTML，改由 `CanvasSheet` 的表头（`_paintHeader`）绘制** | 样式照原页 inline：`#82a5ca` 底 / 居中 / `font-weight:bolder` / 16px，高 30px。引擎新增 `headerFontSize` 选项（默认 0 = 跟随 `fontSize`，老页面零影响） |
| `GridView gvMs` 13 列（`ShowHeader="False"`，标题由上一条那行 HTML 提供） | `CanvasSheet` 13 列，表头即标题 | 列宽以 `ItemStyle Width` 为基准；`部门 / CJ_SUU / 起案汉字` 三列必须放宽（30/50/50 在 canvas 里放不下 16px 加粗标题，HTML `<table>` 当年是靠浏览器自动撑宽的）。合计 1264px |
| 4 个 `asp:FileUpload`（`flqian` / `flchengren` / `flshencha` / `flqueren`） | 4 个 `<input type="file" class="gkl_file">`，id 同名 | 用 CSS 藏到屏幕外 |
| `RW_LINE.js`：`$("#tbxqian").dblclick → $("#flqian").click()` + `FileReader.readAsDataURL` | `dblclick → fl.click()` + `FileReader.readAsDataURL` | 逻辑一模一样 |

### 2.2 后端

| `GKL_LINE.aspx.cs`（= `RW_LINE.aspx.cs`） | 本页 |
|---|---|
| `BindMs()`：`SELECT * FROM m_line WHERE line_cd = '<URL 的 line_cd>'` | `GetTableInfoAndData({DbKey, tableName:'m_line', pageNumber:1, pageSize:200, whereObjs:[['line_cd', line_cd]], sortStr:''})`，取回后**再精确过滤一次** `line_cd === URL 值`（原页是 `=`，服务端的 `whereObjs` 可能是 `LIKE`） |
| 4 个图片列：`Convert.ToBase64String(bytes)` → `ImageUrl = "data:image/jpeg;base64," + ...` | `toImageSrc()` 把服务端值统一成 `data:` URL，交给引擎 `drawImage` |
| `btnUpdate_Click`：`UPDATE m_line SET cj_suu, qianTxt, [选了的图], upd_user, upd_date=getdate() WHERE line_cd = <录入框>` | `UpdRows({user_id, DbKey, tableName:'m_line', updData:[{key:{line_cd}, value: 整行}]})`；`upd_user` / `upd_date` 由服务端自动写 |
| `btnInsert_Click`：`INSERT INTO m_line (line_cd, line_name, department_cd, cj_suu, qianTxt, [图], upd_*, ins_*)` | `InsRows({user_id, DbKey, tableName:'m_line', insData:[{...}]})`；`upd_*` / `ins_*` 由服务端自动写 |
| `btnDelete_Click`：`DELETE FROM m_line WHERE line_cd AND line_name AND department_cd` | `DelRow({DbKey, tableName:'m_line', keyObj:{line_cd}})` —— 主键是 `line_cd`，按主键删语义等价、更安全（不会因为名字对不上而删错/删不掉） |

### 2.3 有意做的三处小改动

1. **打开时回填第一行到录入行**。原 aspx 的 `Page_Load` 只绑 GridView，录入框一直是空的，
   要改什么都得手打一遍 `line_cd`；这里回填后可读性更好，点【更新】的定位仍是 `line_cd`（不变）。
2. **录入行的印章顺序按标题语义排**：起案(`qian`) → 确认(`queren`) → 审查(`shencha`) → 承认(`chengren`)。
   原 aspx 录入行的 `asp:Image` 顺序是 `qian / chengren / shencha / queren`，
   与它自己的标题行（起案 / 确认 / 审查 / 承认）**错位**，是原页的排版笔误；
   GridView 那边的顺序本来就是对的（`qian → queren → shencha → chengren`），本页与 GridView 保持一致。
3. **标题行也交给 canvas 画**（不只明细）。原页的标题行是 `#divGvwTitle` 里 `.ms_input` 的第二行
   —— 一个 HTML `<tr class="ms_title">`，配 `GridView ShowHeader="False"`，两套列宽各写一遍。
   本页删掉那行 HTML，标题统一由 `CanvasSheet._paintHeader` 画：
   - 表头与数据行共用同一套 `_colOffsets` → **标题列宽 ≡ 数据列宽**，不可能错位；
   - 样式 1:1 照原页 inline style：`#82a5ca` 底色 / 居中 / `bolder` / 16px / 高 30px
     （`headerHeight: 30` + `headerFontSize: 16` + `theme.headerBg`）；
   - 代价：`部门 / CJ_SUU / 起案汉字` 三列要放宽。原页写 30/50/50px 也能"显示得下"，
     是因为 `<table>` 放不下时浏览器会把 td 撑宽（于是标题行和 GridView 其实对不齐）；
     canvas 不会自动撑宽，照抄就会画成「部…」。现按「16px 加粗标题 + 左右各 11px 留白」
     反推最小可行宽度，13 列合计 1264px。
   - 录入行每个 `td` 的 `width` 必须与 `COLUMNS` 的 `width` 逐一相等，
     并且靠 `.ms_input { table-layout: fixed }` + `.ms_input td { box-sizing: border-box }`
     保证 td 实际占位就等于声明宽度，否则 13 列累计会跑偏几十像素。

---

## 3. 怎么打开

### 3.1 用 MENU 启动台（场景 D）—— 测试首选

`GKL_LINE_Canvas_Menu.html`：**单文件**菜单 + 启动台，不引用工程里任何 js/css，
可以放到任意域名 / 端口、甚至 `file://` 双击打开（这正是「场景 D」要验证的跨域形态）。

```text
http://<你的站点>/CmsdnSheetWebS/GKL_LINE_Canvas_Menu.html
```

启动方式就是《CanvasSheet呼出例子.md》第 6 节的**场景 D**：

```js
var param = [{ DbKey: 'GKL_CHK_114', G_user_id: '999999', line_cd: 'M111' }];
window.open(base + '?p=' + encodeURIComponent(JSON.stringify(param)), '_blank');
```

| 区域 | 作用 |
|---|---|
| 左「菜单」 | 现在 1 项：**生产线主数据 / m_line**。点一项 = 用场景 D 直接打开子页（在用户点击手势里 `window.open`，不会被弹窗拦截） |
| ① 目标页面 | 子页地址；三个快捷：**本站点（同源）** / **10.160.200.39（跨域）** / **相对路径** |
| ② 画面参数 | `DbKey` / `line_cd` / `G_line_cd` / `G_user_id` / `asmx` —— 字段名与 `GKL_LINE_Canvas.js` 完全一致 |
| ③ 编码方式 | `?p=` + `encodeURIComponent(JSON)`（标准）/ `base64(JSON)`（中文多时更短）/ **JSON 原文**（故意不编码，用来看被 `&` 截断长什么样） |
| ④ 生成的 URL | 实时显示 + **字节数**（>2000 变红并提示改用场景 F）+ 复制 + 【▶ 新窗口打开】+ 同源 iframe 预览 |
| ⑤ 自检 | 用与子页**同款**的 `qsPick / b64ToUtf8 / tryParseParamJson` 把 URL 反解一遍，逐字段与表单比对，并算出「子页实际会拿去查询的 `line_cd`」 |

> 自检全绿 ⇒ **URL 这一段没问题**（子页一定拿得到参数）。
> 此时子页还空白，问题就在服务端（DbKey / 表名 / 接口路径），不在传参。

生成的地址形如（`_t` 是防缓存的时间戳，子页不认，无害）：

```text
GKL_LINE_Canvas.html?p=%5B%7B%22DbKey%22%3A%22GKL_CHK_114%22%2C%22G_user_id%22%3A%22999999%22%2C%22line_cd%22%3A%22M111%22%7D%5D&line_cd=M111&_t=1733...
```

要点：

- **必须** `encodeURIComponent`，JSON 里有 `{}[]",:` 不编码会被 `&` 截断；
- 子页只吃数组第 `0` 个对象（`arr[0]`），第 2 个起忽略；
- `?line_cd=` 是**额外**挂在 URL 上的（不在 JSON 里），它在子页里**优先级最高**（原页 `Request.QueryString`）；
- `?asmx=` 同理，用来指到别的服务地址；
- 参数很多时注意 URL 长度：各浏览器 ~2KB 起出问题，IIS 请求行上限更小 → 改用场景 F（`postMessage`）。

### 3.2 从 `GKL_CHK_MENU.js` 的 `#m_line`（老菜单，零改动）

菜单那边本来就是：

```js
OpenDataPage2('GKL_LINE.aspx', JSON.stringify([
    GetParam({ G_DB_TABLE_NAME: 'm_line',
               G_FixWhere: { name: "line_cd", value: 'M' + line_cd + '%' } })
]));
// → window.open('GKL_LINE.aspx?line_cd=' + G_line_cd + '&guid=' + guid)
// → childWindow.postMessage({ data: MainParam }, '*')
```

把 `'GKL_LINE.aspx'` 改成 `'GKL_LINE_Canvas.html'` 即可，**其它一行都不用动**：
本页既认 `?line_cd=` + `?guid=`，也认 `postMessage({ data: '<JSON字符串>' })` 这个老协议。

```js
OpenDataPage2('GKL_LINE_Canvas.html', JSON.stringify([
    GetParam({ G_DB_TABLE_NAME: 'm_line',
               G_FixWhere: { name: "line_cd", value: 'M' + line_cd + '%' } })
]));
```

### 3.3 直接敲 URL（调试最方便）

```text
GKL_LINE_Canvas.html?line_cd=M111
GKL_LINE_Canvas.html?DbKey=GKL_CHK_114&line_cd=M111&G_user_id=999999
GKL_LINE_Canvas.html?p=<encodeURIComponent(JSON.stringify([{...}]))>
GKL_LINE_Canvas.html?p=<b64(JSON)>          // 和 CanvasSheetForTable.html 同款
GKL_LINE_Canvas.html?asmx=../WebService_MsSqlserver.asmx   // 接口不在同目录时
```

参数优先级（与 `CanvasSheetForTable.js` 的 `resolveMainParam()` 完全一致）：

```text
① URL ?p= / ?param= / ?mainParam= / ?MainParam=   （原文 / %编码 / base64 都试）
② URL 逐字段  ?DbKey=..&line_cd=..&G_user_id=..
③ sessionStorage[?guid]
④ window.opener.ParentMenuMainParam                （跨域读会抛 SecurityError，已 try/catch）
⑤ postMessage：{ data: '<JSON字符串>' }  或  { type:'CanvasSheetMainParam', param:[...] }
⑥ 都没有 → 空画面，手工输入生产线CD 后点【登録】
```

> `line_cd` 的取值顺序：**URL 的 `?line_cd=` 优先**（原页 `Request.QueryString["line_cd"]`），
> URL 没有才用 `MainParam[0].G_line_cd`。

### 3.4 画面参数（字段名与 `GKL_LINE.js` 的 `MainParamInit()` 一致）

| 字段 | 默认 | 用途 |
|---|---|---|
| `DbKey` | 未传时为 `GKL_CHK_114` | 服务端连接键。**原页写死在 `.aspx.cs` 里**，本页改成参数，不传就用 GKL 那个 |
| `G_user_id` | `999999` | 登录者：显示在 banner、写库时作为 `user_id` |
| `G_line_cd` | — | 生产线（banner 上那个），没传 `line_cd` 时也拿它当查询条件 |
| `line_cd` | — | 查 `m_line` 的条件（原页 `WHERE line_cd = '...'`） |
| `G_DB_TABLE_NAME` | 忽略 | 固定 `m_line`（本页就是这张表的专用画面） |
| `G_IsNoUpd` / `G_SHOW_COLS` / `G_o_columns` / `G_DelAll_DB_Data_Btn` | 忽略 | 原页也只是接过来、没真正用 |

---

## 4. 后端契约（`WebService_MsSqlserver.asmx`）

| 方法 | 本页传的参数 | 用在哪 |
|---|---|---|
| `GetTableInfoAndData` | `{DbKey, tableName:'m_line', pageNumber:1, pageSize:200, whereObjs:[['line_cd', 值]], sortStr:''}` | 打开 / 更新后 / 登録后 / 削除后重新取数 |
| `UpdRows` | `{user_id, DbKey, tableName:'m_line', updData:[{key:{line_cd:原值}, value:{整行}}]}` | 【更新】 |
| `InsRows` | `{user_id, DbKey, tableName:'m_line', insData:[{line_cd, line_name, department_cd, cj_suu, qianTxt, [4 张图]}]}` | 【登録】 |
| `DelRow` | `{DbKey, tableName:'m_line', keyObj:{line_cd}}` | 【削除】 |

`value` 传的是**整行**（原值打底再覆盖录入行那几列），这是 `UpdRows` 的约定 ——
否则 `ins_user` / `ins_date` 这些画面上不显示的列会被写空。

调用方式与 `Cmsdn_Sheet.js` 的 `WebMethod()` 一致：
`POST <asmx>/<方法>`，`Content-Type: application/json; charset=utf-8`，返回 `{"d": ...}`；
`d` 是 JSON 字符串时自动再 `parse` 一次。失败（返回 `"NG..."`）会弹窗并把服务端原文显示出来。

---

## 5. 4 张印章图是怎么走的（varbinary ↔ base64）

`m_line` 的 `qian` / `queren` / `shencha` / `chengren` 是 `varbinary(max)`（或 `image`）。

**读**（服务端 → 画面）

```text
GetTableInfoAndData → Table1[i].qian = <base64 字符串>        （Newtonsoft 默认行为）
        ↓ toImageSrc()
'data:image/jpeg;base64,<base64>'  →  row.img.qian            （引擎画缩略图）
                                   →  row.data.qian = '[图]'  （只放短文本）
                                   →  ORIG_IMG[line_cd].qian = <纯 base64>（写回时用）
```

`toImageSrc()` 能吃四种形态，服务端返回哪种都不会白屏：

| 服务端返回 | 处理 |
|---|---|
| `'data:image/jpeg;base64,/9j/...'` | 原样用 |
| `'/9j/4AAQSkZJRg...'`（默认） | 前面补 `data:image/jpeg;base64,` |
| `'0x89504E47...'` | 十六进制 → base64 |
| `'[137,80,78,71,...]'` | 字节数组 → base64 |

**写**（画面 → 服务端）

```text
双击印章画布 → <input type=file> → FileReader.readAsDataURL → PENDING_IMG.qian = dataURL
点【更新】   → encodeImgValue(…, mode) → UpdRows / InsRows 的 value.qian
```

- 【更新】时**没选新图**的列，写回的是 `ORIG_IMG` 里的原值 —— 对应原页那句
  「不选择图片，那么这个图片项目就不更新」。
- 【登録】时只带选了的图（没选就不传这一列，交给 DB 的 NULL）。

### 5.1 写库形态 `IMG_WRITE_MODE`（新增）

服务端 `UpdRows` / `InsRows` 把 JSON 里的值**原样**做成 `SqlParameter`，字符串 →
`nvarchar(max)`；而 `qian` / `queren` / `shencha` / `chengren` 是 `varbinary(max)`。
SQL Server **不允许** `nvarchar` → `varbinary` 的隐式转换，于是整行写入失败：

```text
登録失败：服务端返回 NG: 第 1 行写入失败：不允许从数据类型 nvarchar(max)
到 varbinary(max) 的隐式转换。请使用 CONVERT 函数来运行此查询。
```

**注意：这跟前端传 base64 还是 `0x…` 无关** —— 服务端拿到的都是字符串，参数类型都是
`nvarchar(max)`。前端能做的只有「换个形态再试」和「干脆不写这 4 列」：

| `IMG_WRITE_MODE` | 提交的图片值 | 服务端要怎么才能吃下 |
|---|---|---|
| `base64` | 纯 base64 字符串 | 参数按 `SqlDbType.VarBinary` 传 `byte[]`（见 5.3） |
| `hex` | `0x89504E47…` | SQL 里 `CONVERT(varbinary(max), @p, 1)` |
| `none` | 4 个图片列完全不提交 | 什么服务端都能写（业务字段先落库） |
| `auto`（默认） | 依次 `base64` → `hex` →（confirm 后）`none` | —— |

- `auto` 下被服务端拒绝过的形态记在 `BAD_IMG_MODES`，同一次会话里不再重复踩；
- 降到 `none` 之前一定 `confirm`（明确写「这 4 张印章图不写库」），不会静默丢图；
- 降级成功时横幅用橙色（`.banner_msg.is_warn`）提示「图片列改用 X 提交」；
- 想强制指定：`GKL_LINE_Canvas.html?line_cd=xxx&imgMode=none`。

### 5.2 万一服务端暂时改不了

`?imgMode=none`（或者什么都不做，让 `auto` 自动降到 `none`）就能正常保存
`line_cd` / `line_name` / `department_cd` / `cj_suu` / `qianTxt`，只是 4 张印章图不写库。
原 `GKL_LINE.aspx` 页面不受影响，仍可以用它传图。

> ⚠ **更新时要小心**：服务端的 `UpdRows` 是「先 DELETE 再 INSERT」（见
> `CanvasSheetForTable.js` 里 `updData` 的注释），所以 `none` 模式下不提交那 4 列，
> 新 INSERT 出来的行印章图就是 `NULL` —— **库里原有的图会被清空**。
> 降级前的 confirm 里已经写明这一点，不确定就先点「取消」，改用原 `GKL_LINE.aspx` 传图。

### 5.3 根治：让服务端按 `byte[]` 传参

在 `WebService_MsSqlserver.asmx.cs`（站点 `App_Code/` 或代码后置文件）里给
`UpdRows` / `InsRows` 加一个 varbinary 分支。关键是**别用 `AddWithValue`**：

```csharp
/* 文件头：using System; using System.Linq; using System.Data; using System.Data.SqlClient; */

/// <summary>该列是不是二进制类型</summary>
private static bool IsBinaryType(string sqlType)
{
    var t = (sqlType ?? "").Trim().ToLowerInvariant();
    var i = t.IndexOf('(');
    if (i > 0) t = t.Substring(0, i);
    return t == "varbinary" || t == "binary" || t == "image"
           || t == "timestamp" || t == "rowversion";
}

/// <summary>JSON 里的图片值 → byte[]（兼容 纯base64 / 0x十六进制 / 空）</summary>
private static object BinaryFromText(string s)
{
    if (string.IsNullOrEmpty(s)) return DBNull.Value;
    s = s.Trim();
    if (s.Length == 0) return DBNull.Value;

    if (s.StartsWith("0x", StringComparison.OrdinalIgnoreCase))
    {
        var hex = s.Substring(2);
        if (hex.Length == 0) return DBNull.Value;
        if (hex.Length % 2 != 0) hex = "0" + hex;
        return Enumerable.Range(0, hex.Length / 2)
                         .Select(k => Convert.ToByte(hex.Substring(k * 2, 2), 16))
                         .ToArray();
    }
    return Convert.FromBase64String(s);      // 前端默认提交的就是纯 base64
}
```

在拼参数的地方（原代码多半是 `cmd.Parameters.AddWithValue("@" + col, val)`）改成：

```csharp
if (IsBinaryType(colType))
{
    var p = cmd.Parameters.Add("@p" + n, SqlDbType.VarBinary, -1);   // -1 = varbinary(max)
    p.Value = BinaryFromText(valStr);
}
else
{
    /* ……原来的 AddWithValue / 显式 SqlDbType 分支照旧 */
    cmd.Parameters.AddWithValue("@p" + n, valStr);
}
```

改完重新编译站点，**刷新页面**即可（`BAD_IMG_MODES` 是页面级变量，刷新就清空，自动回到 `base64`），
前端不用再改。

> 如果服务端是**拼 SQL**（不是参数化），注意 `CONVERT(varbinary(max), @qian)` 对 base64 文本
> 只会把「base64 那几个字符本身」转成字节，**不是图片**。那种情况必须走
> `Convert.FromBase64String` —— 也就是上面的参数化写法才是正解。

---

## 6. 已知风险（服务端不在本工程里，静态无法确认）

| # | 风险 | 表现 | 处置 |
|---|---|---|---|
| R1 | **已实际踩到**：`UpdRows` / `InsRows` 收到**字符串**写不进 `varbinary` 列 | 弹「登録失败：服务端返回 NG: 第 1 行写入失败：不允许从数据类型 nvarchar(max) 到 varbinary(max) 的隐式转换」 | 前端已做形态降级（第 5.1 节）：`auto` 依次试 base64 → hex →（confirm 后）none；根治要服务端按 `byte[]` 传参（第 5.3 节有补丁代码）。临时绕法：`?imgMode=none` |
| R2 | `GetTableInfoAndData` 把 varbinary 序列化成了别的形状 | 4 个印章格子空白（控制台无红色报错，只有 `[GKL_LINE] 印章图片无法解析` 的 warn） | 已在 `toImageSrc()` 里兼容 `0x` / 字节数组 / dataURL；仍不行就在控制台看 `Table1[0].qian` 到底是什么，加一个分支即可 |
| R3 | 服务端的 `whereObjs` 是 `LIKE '%值%'` 语义 | 会取回多行 | 本页取回后再按 `line_cd === URL 值` 精确过滤一次，显示与原页一致 |
| R4 | `UpdRows` 强制重写 `ins_user` / `ins_date` | 更新后「登录者 / 登录日」变成当前时间 | 原页的 `UPDATE` 特意**没有**改这两列。若确认服务端会重写，需要在 `App_Code/WebService_MsSqlserver.cs` 的 `UpdRows` 里跳过 `ins_` 开头的列 |
| R5 | `InsRows` 方法在服务端还不存在 | 【登録】返回 `NG`，提示里带「若服务端还没有 InsRows 方法，需要重新编译」 | 用新版 `App_Code/WebService_MsSqlserver.cs` 重新编译（`CanvasSheetForTable_说明.md` 第 6 节有说明） |

---

## 7. 对 `Cmsdn_CanvasSheet.js` 的改动（1.03）

新增**图片列**能力，只有显式声明 `type:'image'` 的列才生效，**对现有页面零影响**
（`CanvasSheetForTable.html` / `SheetDemoForTable.html` 都没有这种列）。

| 位置 | 改动 |
|---|---|
| 文件头注释 | 补 `图片列` 一节（列/行怎么写、`imageFit`、`onImageDblClick`） |
| `normalizeRow()` | 透传 `src.img`（否则 `setRows` 会把图片地址丢掉） |
| `constructor` | `imageCache` / `imageCacheMax` / `imageFit` / `onImageDblClick` |
| `_drawCellImage()`（新增） | 按 url 缓存 `Image`，加载完 `_invalidate()` 重画；`contain` 不放大、`cover` 裁切填满 |
| `_paintBody()` ⑤-2 段（新增） | 网格线之后、文字之前画缩略图（值取 `row.img[列key]`） |
| `_beginEdit()` | `col.type === 'image'` 直接 `return false`（F2 / 直接打字都进不了编辑区） |
| `_onDblClick()` | 图片列改调 `onImageDblClick(row, col, colDef)`，不进编辑 |

用法（本页就是这么写的）：

```js
// 列
{ key: 'qian', title: '起案', width: 56, type: 'image', readonly: true, sortable: false, fixedWidth: true }

// 行
{ data: { qian: '[图]' },        // 短文本：换行计算 / 复制 / 导出都不会碰 base64
  old:  { qian: '[图]' },
  img:  { qian: 'data:image/jpeg;base64,...' } }

// 实例
new CanvasSheet({ imageFit: 'contain', onImageDblClick: function (row, col, colDef) { ... } })
```

---

## 8. 排查顺序

| 现象 | 先看什么 |
|---|---|
| 一片白，Console 有红色 | 一般是 `Cmsdn_CanvasSheet.js` / `GKL_LINE_Canvas.js` 没找到（路径/`?ver=` 不对），或接口 404 |
| 页头写「读取失败：服务端返回的不是 JSON」 | `asmx` 路径不对（用 `?asmx=...` 指定），或返回了 IIS 的错误页 |
| 页头写「读取失败：返回里没有 Table1」 | `DbKey` 没登记 / 连不上库 / 表名不是 `m_line` |
| 表格空白但没报错 | URL 的 `line_cd` 不对（贴一个库里真实存在的），或 `whereObjs` 被服务端当成了别的语义 |
| 4 个印章格子都空 | 见 R2；F12 里 `console.log` 看 `Table1[0].qian` |
| 【更新】/【登録】弹 NG | 见 R1 / R5，弹窗里有服务端原文 |
| 双击印章画布没反应 | 浏览器拦了 `input.click()`？换成点击画布后按提示再点一次；或确认 `#flqian` 等 id 还在 |


