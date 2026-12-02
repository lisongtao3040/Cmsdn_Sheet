/* =========================================================================
 * CanvasSheetForTable_Menu.js —— 调用页（父页 / 菜单页）脚本
 *
 * 作用：按 CanvasSheetForTable.html 的调用契约组装 MainParam，然后
 *   ① 在本页 <iframe> 里预览   ② 或新窗口打开   ③ 或不带参数直接开演示模式
 *
 * 子页取参顺序（CanvasSheetForTable.js 的 resolveMainParam()，在 $(document).ready 里执行）：
 *     sessionStorage[?guid] 有 → 用它
 *     否则 → opener.ParentMenuMainParam（并回写 sessionStorage[guid]）
 * 所以这里两种都准备：预写 sessionStorage[guid] + 设置 ParentMenuMainParam。
 *
 * 参数与 SheetDemoForTable_Menu.js 完全一致（DbKey / G_user_id / G_DB_TABLE_NAME /
 * G_IsNoUpd / G_pageSize / G_SHOW_COLS / G_FixWhere / G_DelAll_DB_Data_Btn /
 * G_scrollLoad / btnMakeKariPlan / btnKariPlanToRealPlan / G_Ikkatu_All），
 * 所以同一份父页参数可以在两套页面之间直接切换。
 *
 * 表名下拉不是写死的：换 DbKey 会调 WebService_MsSqlserver.asmx/GetTableList
 * 重新拉那个库的表 / 视图（同一个 DbKey 只拉一次，点【清理参数缓存】可强制重拉）；
 * 拉不到（服务端没重建 / 连不上）就沿用 HTML 里写死的那几项，不影响取数。
 *
 * 连接串不在前端：服务端 WebService_MsSqlserver.asmx 按 DbKey 解析
 *     测试用 DbKey = "ZX_CHK_2SY"
 *       → Data Source=10.160.200.39; Initial Catalog=ZX_CHK_2SYS;
 *         Persist Security Info=True; User ID=sa; Password=***;
 * ========================================================================= */

var CHILD_PAGE = 'CanvasSheetForTable.html';

/* 服务端连接键的默认值（换库/换机时改这里，或在页面 DbKey 下拉里临时挑别的连接）
 * ZX_CHK_2SY = 10.160.200.39 / ZX_CHK_2SYS（别名，与 ZX_CHK_2SYS_39 同一个库，
 * 见 App_Code/WebService_MsSqlserver.cs 的 GetConn）；测试表用 m_templete。 */
var DEFAULT_DB_KEY = 'ZX_CHK_2SY';
var DEFAULT_TABLE = 'm_templete';
var DEFAULT_USER = '999999';
var DEFAULT_PAGE_SIZE = 500;

/* generateGUID() 生成的键形状：时间戳(16 进制)-随机数(16 进制)。
 * 只删这种键，避免“清理缓存”误删同 tab 里别的页面写的东西。 */
var PARAM_KEY_PATTERN = /^\d{10,}-[0-9a-f]+$/i;

var previewGuid = '';

function byId(id) {
    return document.getElementById(id);
}

/* 获得 GUID（与 GN_CHK_MENU.js / PZ_CHK_MENU.js 同一实现） */
function generateGUID() {
    if (window.crypto && window.crypto.getRandomValues) {
        var array = new Uint32Array(4);
        window.crypto.getRandomValues(array);
        return Date.now().toString(16) + '-' + array[0].toString(16);
    }
    // 老浏览器兜底（形状保持一致：时间戳-16 进制）
    return Date.now().toString(16) + '-' + Math.floor(Math.random() * 0xffffffff).toString(16);
}

/* 参数默认值 + 覆盖（与 ZX_MS_MENU.js 的 GetParam 同构） */
function GetParam(source) {
    var target = {
        DbKey: DEFAULT_DB_KEY,
        G_user_id: DEFAULT_USER,
        G_DB_TABLE_NAME: DEFAULT_TABLE,
        G_IsNoUpd: true,                 // true = 只读；false = 可编辑（出现 更新 / 删除 按钮）
        G_pageSize: DEFAULT_PAGE_SIZE,   // 必须是 0/30/100/200/500/1000/2000
        G_SHOW_COLS: [],                 // [] = 显示全部列
        G_o_columns: {},                 // 列定制 { 列名: { attr:{}, style:{} } }
        G_FixWhere: [],                  // 固定条件：[{ name, value }] 或 { name: value }
        G_DelAll_DB_Data_Btn: false,     // 【删除全表数据】默认不显示
        G_scrollLoad: true,              // 滚动加载（false = 只显示第一批，不自动追加）
        btnMakeKariPlan: false,          // 【制作假计划】
        btnKariPlanToRealPlan: false,    // 【假计划导入到真计划】
        G_Ikkatu_All: false              // 【一括➡假计划➡真计划】
    };

    for (var key in source) {
        if (Object.prototype.hasOwnProperty.call(source, key)) {
            target[key] = source[key];
        }
    }
    return target;
}

/* “显示列”输入框：逗号 / 分号 / 空白 分隔 → 字符串数组 */
function parseShowCols(text) {
    var out = [];
    var parts = String(text || '').split(/[,;\s]+/);
    for (var i = 0; i < parts.length; i++) {
        var p = parts[i].replace(/^\s+|\s+$/g, '');
        if (p) out.push(p);
    }
    return out;
}

/* “固定条件”输入框："status=1; kbn=01" 或 "status:1" → [{name, value}]
 * 只做最简单的切分：第一个 = / : 之前是列名，之后是值（值里可以再出现 =）。 */
function parseFixWhere(text) {
    var out = [];
    var parts = String(text || '').split(/[;\n\r]+/);
    for (var i = 0; i < parts.length; i++) {
        var seg = parts[i].replace(/^\s+|\s+$/g, '');
        if (!seg) continue;
        var idx = seg.indexOf('=');
        if (idx < 0) idx = seg.indexOf(':');
        if (idx <= 0) continue;
        var name = seg.slice(0, idx).replace(/^\s+|\s+$/g, '');
        var value = seg.slice(idx + 1).replace(/^\s+|\s+$/g, '');
        if (name) out.push({ name: name, value: value });
    }
    return out;
}

/* 表名 / DbKey 都是“下拉列表 + 自定义”二合一：
 *   select#inpTable  / select#inpDbKey   常用值直接挑（选项 value 就是最终传给子页的值）
 *   value = *_CUSTOM                     则改读旁边的文本框（任意值）
 * 读参数的地方统一调 currentTableName() / currentDbKey()，不要直接读 select.value。 */
var TABLE_CUSTOM = '__custom__';
var DBKEY_CUSTOM = '__custom__';

/* 表名清单缓存：DbKey → [{ value, label, kind }]。
 * 同一个 DbKey 只向后端要一次（换库才重新要）；点【清理参数缓存】会一起清掉。
 * 服务端没有 GetTableList（没重建站点）/ 拉取失败时这里始终为空，
 * 表名下拉就保留 HTML 里写死的那几项 —— 不会变空、也不会挡住加载。 */
var TABLE_LIST_CACHE = {};
var TABLE_LIST_MAX = 3000;          // 单库最多塞进下拉多少项（几千张表的库也不卡）

/* DbKey → 目标库（只用于页面底部那行提示；真实连接串在服务端 GetConn 里，前端不接触密码）
 * ⚠ 这份表与 App_Code/WebService_MsSqlserver.cs 的 GetConn 一一对应，那边加连接键时这边也加一行。 */
var DBKEY_INFO = {
    'ZX_CHK_2SY': '10.160.200.39 / ZX_CHK_2SYS',
    'ZX_CHK_2SYS_39': '10.160.200.39 / ZX_CHK_2SYS',
    'ZX_CHK_39': '10.160.200.39 / ZX_CHK',
    'ZX_CHK_114': '10.160.192.114 / ZX_CHK',
    'ACHKDB_39': '10.160.200.39 / ACHKDB',
    'RW_CHK_39': '10.160.200.39 / RW_CHK_NEW',
    'RW_CHK_114': '10.160.192.114 / RW_CHK_NEW',
    'GKL_CHK_39': '10.160.200.39 / GKL',
    'GKL_CHK_114': '10.160.192.114 / GKL',
    'GKL2_CHK_45': '100.78.1.45 / GKL',
    'PZ_CHK_39': '10.160.200.39 / PZ_CHK',
    'GN_CHK_39': '10.160.200.39 / GN_CHK',
    'GN_CHK_114': '10.160.192.114 / GN_CHK',
    'sapfront_if_cooperation_39': '10.160.200.39 / sapfront_if_cooperation',
    'VVLABSLWRKWOYPR': 'VVLABSLWRKWOYPR / ZX_CHK',
    'WIN-20240915IDC': 'WIN-20240915IDC / ZX_CHK'
};

/* 下拉当前应该用的值：选中“自定义”项就读文本框，空则回落到默认值 */
function pickerValue(selId, inpId, customValue, dft) {
    var sel = byId(selId);
    var name = sel ? String(sel.value || '').replace(/^\s+|\s+$/g, '') : '';
    if (name === customValue) {
        var inp = byId(inpId);
        name = inp ? String(inp.value || '').replace(/^\s+|\s+$/g, '') : '';
    }
    return name || dft;
}

function currentTableName() {
    return pickerValue('inpTable', 'inpTableCustom', TABLE_CUSTOM, DEFAULT_TABLE);
}

function currentDbKey() {
    return pickerValue('inpDbKey', 'inpDbKeyCustom', DBKEY_CUSTOM, DEFAULT_DB_KEY);
}

/* 只有选了自定义项才显示文本框；focusCustom=true 时顺手聚焦 */
function syncPicker(selId, inpId, customValue, focusCustom) {
    var sel = byId(selId);
    var inp = byId(inpId);
    if (!sel || !inp) return;

    var custom = (sel.value === customValue);
    inp.style.display = custom ? '' : 'none';
    if (custom && focusCustom) inp.focus();
}

function syncTablePicker(focusCustom) {
    syncPicker('inpTable', 'inpTableCustom', TABLE_CUSTOM, focusCustom);
}

function syncDbKeyPicker(focusCustom) {
    syncPicker('inpDbKey', 'inpDbKeyCustom', DBKEY_CUSTOM, focusCustom);
}

/* ------------------------------------------------------------------
 * 表名下拉跟着 DbKey 走
 *
 *   DbKey 一改，HTML 里写死的那几项表名就都是“上一张库”的了 → 必须重拉。
 *   后端：WebService_MsSqlserver.asmx/GetTableList（只要 DbKey，库名由 GetConn 决定）
 *         成功 [{TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE}, ...]
 *         失败字符串 "NG: 原因"（GetConn 没登记 / 连不上 / 没权限）
 *   拉不到（服务端没重新生成 / 网络断）→ 保留 HTML 里写死的下拉，照常加载，
 *   只是提示里多一句 ⚠；绝不把下拉清空、绝不挡住取数。
 * ------------------------------------------------------------------ */

var lastTableListErr = '';          // 上一次拉表清单失败的原因（loadPreview 会把它带进提示）
var tableListToken = 0;             // 连续换库时只认最后一次请求的清单（防止先发后到的旧清单盖掉新库的）

/* 异步拉表清单；同一 DbKey 命中缓存就不再请求。onDone(list|null) 一定会被调用一次。 */
function fetchTableList(dbKey, onDone) {
    if (TABLE_LIST_CACHE[dbKey]) {
        onDone(TABLE_LIST_CACHE[dbKey]);
        return;
    }

    var list = null;
    var done = false;
    var finish = function () {
        if (done) return;
        done = true;
        if (list) TABLE_LIST_CACHE[dbKey] = list;
        onDone(list);
    };

    var xhr = new XMLHttpRequest();
    xhr.open('POST', 'WebService_MsSqlserver.asmx/GetTableList', true);
    xhr.setRequestHeader('Content-Type', 'application/json; charset=utf-8');

    // 超时兜底：后端连不上时不要一直等（8 秒就按“拉不到”处理，保留下拉照常加载）
    xhr.timeout = 8000;
    xhr.ontimeout = function () {
        lastTableListErr = '表名列表没刷新：请求超时（8 秒，沿用原下拉）';
        finish();
    };

    xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;

        if (xhr.status === 200) {
            try {
                // ASMX（ScriptService）对 string 返回值是把字符串原样放进 d：
                //   成功 → d = '[{"TABLE_SCHEMA":...}]'  （一段 JSON 文本，不是数组！）
                //   失败 → d = 'NG: 原因'
                var rtv = JSON.parse(xhr.responseText).d;
                var rows = null;

                if (rtv && typeof rtv === 'string') {
                    if (rtv.replace(/^\s+/, '').charAt(0) === '[') {
                        try { rows = JSON.parse(rtv); } catch (e0) { rows = null; }
                    }
                    if (!rows) {
                        lastTableListErr = '表名列表没刷新：' + rtv.replace(/^NG:\s*/, '') + '（沿用原下拉）';
                    }
                } else if (rtv && rtv.length) {
                    rows = rtv;                        // 服务端若改成直接返回数组，这里也认
                }

                if (rows && rows.length) {
                    list = [];
                    for (var i = 0; i < rows.length; i++) {
                        var nm = rows[i].TABLE_NAME || rows[i].table_name || '';
                        if (!nm) continue;
                        var sc = rows[i].TABLE_SCHEMA || rows[i].table_schema || 'dbo';
                        var ty = rows[i].TABLE_TYPE || rows[i].table_type || '';
                        list.push({
                            // 非 dbo 的表写成 schema.表名（服务端 GetTableInfoSql 认这个写法）
                            value: (sc && sc.toLowerCase() !== 'dbo') ? sc + '.' + nm : nm,
                            label: nm,
                            kind: ty.indexOf('VIEW') >= 0 ? '视图' : '表'
                        });
                    }
                    if (!list.length) {
                        list = null;
                        lastTableListErr = '表名列表没刷新：该库没有表 / 视图（沿用原下拉）';
                    } else if (list.length > TABLE_LIST_MAX) {
                        // 几千张表的库：下拉只放前 TABLE_LIST_MAX 项（再多浏览器也会卡）
                        list = list.slice(0, TABLE_LIST_MAX);
                    }
                } else if (rows) {
                    lastTableListErr = '表名列表没刷新：该库没有表 / 视图（沿用原下拉）';
                }
            } catch (e) {
                lastTableListErr = '表名列表没刷新：返回内容解析失败（' + e.message + '，沿用原下拉）';
            }
        } else {
            lastTableListErr = '表名列表没刷新：HTTP ' + xhr.status
                + '（服务端可能还没重新生成、没有 GetTableList；沿用原下拉）';
        }

        finish();
    };

    try {
        xhr.send(JSON.stringify({ DbKey: dbKey }));
    } catch (e2) {
        lastTableListErr = '表名列表没刷新：请求发不出去（' + e2.message + '，沿用原下拉）';
        finish();
    }
}

/* 用后端清单重填“表名”下拉。
   keepName：换库前的选择 —— 新库里还有同名表就继续选中它；
             没有就选 m_templete（默认表），再没有就选第一项。
   返回 true = 已重填；false = 清单不可用，原下拉保持不动。 */
function rebuildTableSelect(list, keepName) {
    var sel = byId('inpTable');
    if (!sel || !list || !list.length) return false;

    var want = String(keepName || '').replace(/^\s+|\s+$/g, '').toLowerCase();
    var dft = DEFAULT_TABLE.toLowerCase();
    var max = Math.min(list.length, TABLE_LIST_MAX);
    var found = -1;
    var fallback = -1;

    sel.innerHTML = '';

    for (var i = 0; i < max; i++) {
        var it = list[i];
        var opt = document.createElement('option');
        opt.value = it.value;
        opt.textContent = it.label + (it.kind === '视图' ? '（视图）' : '');
        sel.appendChild(opt);

        var lowVal = String(it.value).toLowerCase();
        var lowLbl = String(it.label).toLowerCase();
        if (found < 0 && want && (lowVal === want || lowLbl === want)) found = i;
        if (fallback < 0 && lowLbl === dft) fallback = i;
    }

    var custom = document.createElement('option');
    custom.value = TABLE_CUSTOM;
    custom.textContent = '其它（自定义）…';
    sel.appendChild(custom);                 // 自定义项永远最后，索引不影响上面的 pick

    sel.selectedIndex = (found >= 0) ? found : ((fallback >= 0) ? fallback : 0);
    syncTablePicker(false);
    return true;
}

/* 换库的标准流程：刷新表名下拉 → 再加载预览。
   拉清单是异步的，但不管成败最后都会 loadPreview()，不会卡住页面。 */
function refreshTableListThenLoad(dbKey) {
    var keep = currentTableName();           // 想保留的表（新库里没有就自动改选）
    var token = ++tableListToken;            // 连点几下 DbKey 时，只认最后一次

    fetchTableList(dbKey, function (list) {
        if (token !== tableListToken) return;   // 中途又换过库 / 又点过重新加载 → 这次结果作废
        rebuildTableSelect(list, keep);         // list = null 时内部直接返回 false，原下拉不动
        loadPreview();
    });
}

/* 从界面读参数。子页要的是「对象数组」：
 * 它按 MainParam[0].DbKey / MainParam[i].G_DB_TABLE_NAME 取值，
 * 传 JSON.stringify(...) 字符串会直接报错。 */
function readFormParams() {
    var pageSize = parseInt(byId('selPageSize').value, 10);
    if (isNaN(pageSize)) pageSize = DEFAULT_PAGE_SIZE;

    var dbKey = currentDbKey();
    var tableName = currentTableName();
    var userId = byId('inpUserId').value.trim() || DEFAULT_USER;

    return [GetParam({
        DbKey: dbKey,
        G_user_id: userId,
        G_DB_TABLE_NAME: tableName,
        G_IsNoUpd: byId('selMode').value !== 'rw',
        G_pageSize: pageSize,
        G_SHOW_COLS: parseShowCols(byId('inpShowCols').value),
        G_FixWhere: parseFixWhere(byId('inpFixWhere').value),
        G_scrollLoad: byId('chkScrollLoad').checked,
        G_wrapText: byId('chkWrapText') ? byId('chkWrapText').checked : true,
        G_autoFitCols: byId('chkAutoFitCols') ? byId('chkAutoFitCols').checked : true,
        G_DelAll_DB_Data_Btn: byId('chkDelAll').checked,
        btnMakeKariPlan: byId('chkKari').checked,
        btnKariPlanToRealPlan: byId('chkKariToReal').checked,
        G_Ikkatu_All: byId('chkIkkatu').checked
    })];
}

/* 两种传参方式都写，返回本次使用的 guid */
function prepareParams(paramsArray) {
    var guid = generateGUID();

    // ① 推荐：预写 sessionStorage[guid]（子页优先读；同 tab 刷新也还在）
    try {
        sessionStorage.setItem(guid, JSON.stringify(paramsArray));
    } catch (e) {
        console.warn('sessionStorage 写入失败，改用 opener 传参', e);
    }

    // ② 兜底：子页从 window.opener.ParentMenuMainParam 取
    window.ParentMenuMainParam = paramsArray;

    return guid;
}

/* 本页 iframe 预览：iframe 与父页同源、同 tab → 共享 sessionStorage，
 * 子页能直接读到参数（iframe 里的 window.opener 不是父页，所以不走 opener 那条路） */
function loadPreview() {
    var paramsArray = readFormParams();
    var guid = prepareParams(paramsArray);

    previewGuid = guid;

    // 每次换新 guid，保证子页一定会重新取一次数据；_t 防止浏览器用旧缓存
    var frame = byId('previewFrame');
    frame.src = CHILD_PAGE + '?guid=' + encodeURIComponent(guid) + '&_t=' + Date.now();

    var p = paramsArray[0];
    var tableCnt = TABLE_LIST_CACHE[p.DbKey] ? TABLE_LIST_CACHE[p.DbKey].length : 0;
    setMsg('已加载：' + p.G_DB_TABLE_NAME
        + '（' + (p.G_IsNoUpd ? '只读' : '可编辑')
        + '，' + p.G_pageSize + ' 行/批'
        + (p.G_scrollLoad ? '，滚动加载' : '，手动翻页') + '）'
        + (tableCnt ? '　表名列表：' + tableCnt + ' 张' : '')
        + (lastTableListErr ? '　⚠ ' + lastTableListErr : '')
        + '　guid=' + guid);

    lastTableListErr = '';      // 只提示一次，别让后面每次重载都挂着同一条警告

    // 底部的“目标表 / 目标连接”跟着下拉选择走（下拉挑的 / 自定义输入的都算）
    var lblTable = byId('lblTable');
    if (lblTable) lblTable.textContent = p.G_DB_TABLE_NAME;

    var lblConn = byId('lblConn');
    if (lblConn) {
        lblConn.textContent = p.DbKey + ' → '
            + (DBKEY_INFO[p.DbKey] || '（服务端 GetConn 未登记该键，可能取不到连接）');
    }

    watchPreviewResult(guid);
}

/* 子页是异步渲染的（页签点击 + asmx 请求），过几秒回头看一眼
 * iframe 里到底有没有画出网格 —— 同源，可以直接读 contentWindow。
 * Canvas 版没有 DOM 表格，判据是：子页全局变量 canvasSheet 存在且已加载到行。 */
function watchPreviewResult(guid) {
    window.setTimeout(function () {
        if (previewGuid !== guid) return;              // 已被下一次加载取代

        var win = null;
        try {
            win = byId('previewFrame').contentWindow;
            if (!win || !win.document || !win.document.getElementById('canvasSheetHost')) return;
        } catch (e) {
            return;                                    // 跨域/被禁用时不打扰用户
        }

        var sheet = null;
        try { sheet = win.canvasSheet; } catch (e2) { sheet = null; }
        if (!sheet || typeof sheet.getRowCount !== 'function') {
            setMsg('子页还没画出网格（可能仍在取数）。若一直如此，请检查 WebService_MsSqlserver.asmx / '
                + 'DbKey / 表名（guid=' + guid + '）', true);
            return;
        }

        var loaded = 0;
        var total = 0;
        try {
            loaded = sheet.getRowCount();
            total = sheet.getTotalRows();
        } catch (e3) {
            loaded = 0;
        }

        if (!loaded) {
            setMsg('预览区没有数据行：可能是表本身为空，或 WebService_MsSqlserver.asmx / '
                + 'DbKey / 表名有问题（guid=' + guid + '）', true);
        } else {
            setMsg('已渲染 ' + loaded + ' 行（本段共 ' + total + ' 行，guid=' + guid + '）');
        }
    }, 3000);
}

/* 新窗口打开：正式用法（iframe 只是方便在本页直接看） */
function openInNewWindow() {
    var paramsArray = readFormParams();
    var guid = prepareParams(paramsArray);

    var win = window.open(CHILD_PAGE + '?guid=' + encodeURIComponent(guid), '_blank');
    if (!win) {
        setMsg('浏览器拦截了新窗口：请允许本站弹出窗口，或直接用下方的预览区。', true);
        return;
    }
    setMsg('已在新窗口打开：表 ' + paramsArray[0].G_DB_TABLE_NAME + '　guid=' + guid);
}

/* 演示模式：不带 guid / 父页参数，子页会自动生成 1200 行演示数据（不连后端） */
function openDemo() {
    var win = window.open(CHILD_PAGE + '?demo=1', '_blank');
    if (!win) {
        setMsg('浏览器拦截了新窗口：请允许本站弹出窗口。', true);
        return;
    }
    setMsg('已用演示模式打开（1200 行演示数据，不连后端）。');
}

/* 清理本工程写在 sessionStorage 里的 guid 参数缓存。
 * 子页只读不清，翻页/刷新多了会攒一堆；只删“guid 形状”的键，别的键不动。 */
function clearParamCache() {
    var removed = 0;
    try {
        var keys = [];
        for (var i = 0; i < sessionStorage.length; i++) {
            keys.push(sessionStorage.key(i));
        }
        for (var j = 0; j < keys.length; j++) {
            if (keys[j] && PARAM_KEY_PATTERN.test(keys[j])) {
                sessionStorage.removeItem(keys[j]);
                removed++;
            }
        }
    } catch (e) {
        setMsg('清理缓存失败：' + e.message, true);
        return;
    }

    // 表名清单缓存也一起清（下次换库 / 重载会重新向后端要一遍，能看到新加的表）
    var tblCnt = 0;
    for (var k in TABLE_LIST_CACHE) {
        if (Object.prototype.hasOwnProperty.call(TABLE_LIST_CACHE, k)) tblCnt++;
    }
    TABLE_LIST_CACHE = {};
    lastTableListErr = '';

    setMsg('已清理 ' + removed + ' 条参数缓存、' + tblCnt + ' 份表名清单缓存'
        + '（预览区当前已加载的内容不受影响）。');
}

function setMsg(text, isError) {
    var el = byId('msg');
    el.textContent = text || '';
    el.className = isError ? 'msg err' : 'msg ok';
}

function onEnterReload(e) {
    if (e.key === 'Enter') loadPreview();
}

document.addEventListener('DOMContentLoaded', function () {
    // 【重新加载】也走“先刷表名再加载”：同一 DbKey 命中缓存 → 等价于 loadPreview()；
    // 还没缓存过（比如刚输了自定义 DbKey）就顺手把表名下拉也换成这个库的
    byId('btnReload').addEventListener('click', function () {
        refreshTableListThenLoad(currentDbKey());
    });
    byId('btnOpen').addEventListener('click', openInNewWindow);
    byId('btnDemo').addEventListener('click', openDemo);
    byId('btnClearCache').addEventListener('click', clearParamCache);

    var textInputs = ['inpUserId', 'inpShowCols', 'inpFixWhere'];
    for (var i = 0; i < textInputs.length; i++) {
        byId(textInputs[i]).addEventListener('keydown', onEnterReload);
    }

    // DbKey 下拉：挑已登记的连接 → 直接重载；挑【其它（自定义）】→ 亮出输入框，等用户输完再加载
    syncDbKeyPicker(false);
    byId('inpDbKey').addEventListener('change', function () {
        var custom = (byId('inpDbKey').value === DBKEY_CUSTOM);
        syncDbKeyPicker(true);
        if (custom) {
            setMsg('已切到自定义 DbKey：在右边输入连接键后按回车（或点【重新加载】）。');
            return;
        }
        // ★ 换库了 → 表名下拉必须跟着刷新（否则还留着上一张库的表名），刷完再加载
        refreshTableListThenLoad(currentDbKey());
    });
    byId('inpDbKeyCustom').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') refreshTableListThenLoad(currentDbKey());
    });
    byId('inpDbKeyCustom').addEventListener('change', function () {
        refreshTableListThenLoad(currentDbKey());          // 输完失焦也算换了库
    });

    // 表名下拉：挑常用表 → 直接重载；挑【其它（自定义）】→ 先亮出输入框并聚焦，等用户输完再加载
    syncTablePicker(false);
    byId('inpTable').addEventListener('change', function () {
        var custom = (byId('inpTable').value === TABLE_CUSTOM);
        syncTablePicker(true);
        if (custom) {
            setMsg('已切到自定义表名：在右边输入表名后按回车（或点【重新加载】）。');
            return;
        }
        loadPreview();
    });
    byId('inpTableCustom').addEventListener('keydown', onEnterReload);
    byId('inpTableCustom').addEventListener('change', loadPreview);   // 输完失焦也算改了参数

    // 下拉 / 复选框都是“子页参数”，改了就要重新加载才会生效
    var selects = ['selPageSize', 'selMode'];
    for (var s = 0; s < selects.length; s++) {
        byId(selects[s]).addEventListener('change', loadPreview);
    }

    var checks = ['chkScrollLoad', 'chkWrapText', 'chkAutoFitCols', 'chkDelAll', 'chkKari', 'chkKariToReal', 'chkIkkatu'];
    for (var c = 0; c < checks.length; c++) {
        byId(checks[c]).addEventListener('change', loadPreview);
    }

    // 打开本页：先用写死的表名下拉立刻加载（不等网络），同时后台拉这个库的表名清单来丰富下拉。
    // 清单回来后只重填下拉（保持当前表），不重新加载 —— 开页速度不受后端连接快慢影响。
    loadPreview();
    var firstToken = ++tableListToken;       // 清单回来前又换过库就作废（见 refreshTableListThenLoad）
    fetchTableList(currentDbKey(), function (list) {
        if (firstToken !== tableListToken) return;
        if (!rebuildTableSelect(list, currentTableName())) {
            // 拉不到清单：写死的下拉照旧，但要把原因说出来（不然用户以为联动坏了）
            if (lastTableListErr) {
                setMsg(lastTableListErr + '　（表名下拉保持 HTML 里写死的几项）', true);
                lastTableListErr = '';
            }
            return;
        }
        setMsg('已加载：' + currentTableName()
            + '　表名列表已刷新：' + list.length + ' 张（库 ' + currentDbKey() + '）'
            + (lastTableListErr ? '　⚠ ' + lastTableListErr : ''));
        lastTableListErr = '';
    });
});
