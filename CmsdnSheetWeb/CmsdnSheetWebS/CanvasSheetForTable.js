/* ==================================================================
 * CanvasSheetForTable.js —— Canvas 版表格页（数据层）
 *
 *   渲染全部交给 Cmsdn_CanvasSheet.js，本文件只干“取数 / 拼列 / 写库 / 导出”：
 *     GetTableInfoAndData / GetTableInfoAndDataEx → 列信息 + 一批数据 + 总件数
 *       （Ex = 游标分页 + 第 2 批起不算总件数，大表滚动不会越滚越慢；服务端没有 Ex 时自动退回）
 *     UpdRows / DelRow / DelRowsByWhere / DelAllData   → 写库（UpdRows / DelRow / DelAllData 与老页面同款契约；
 *                                                       DelRowsByWhere = 按条件整批删，本 Canvas 版新增）
 *     InsRows                                          → 新增行插入（追加空白行 / 粘贴补出来的行）
 *
 *   与 SheetDemoForTable.js 的关系：互不引用，参数契约保持兼容 ——
 *   父页仍可用 ParentMenuMainParam（或 sessionStorage[guid]）传：
 *     DbKey / G_user_id / G_DB_TABLE_NAME / G_IsNoUpd / G_SHOW_COLS /
 *     G_FixWhere / G_scrollLoad / G_pageSize / G_DelAll_DB_Data_Btn / G_o_columns /
 *     G_wrapText / G_autoFitCols /
 *     btnMakeKariPlan / btnKariPlanToRealPlan / G_Ikkatu_All / G_DataSourceServ
 *
 *   ★ 跨域调用（父页与本站不同 origin）：用 URL 直传，别指望 sessionStorage / opener ——
 *       ...CanvasSheetForTable.html?p=<encodeURIComponent(JSON.stringify([{...}]))>
 *       或逐字段 ...CanvasSheetForTable.html?DbKey=ZX_CHK_2SY&tableName=m_templete&editable=1
 *       或 postMessage({type:'CanvasSheetMainParam', param:[...]})（子页加 ?wait=1 等消息）
 *     解析顺序见 resolveMainParam() / parseMainParamFromUrl()。
 *
 *   功能与老页面一一对应：滚动加载 / 筛选 / 排序 / 编辑 / 保存（UpdRows + InsRows）/
 *   三种删除（DelRow / DelRowsByWhere / DelAllData）/ 导出（.xls 或 CSV）/
 *   计划三按钮（GetPlanHan / SetKariToRealPlan → 跳页签）/ 页签切换 /
 *   列宽拖拽与复位 / 追加空白行 / 复制粘贴（TSV，可直接与 Excel 互倒）/
 *   Ctrl+Z·Ctrl+Y 撤销·重做（改格子 / 追加空白行；见 Cmsdn_CanvasSheet.js 的 undo()）。
 *
 *   ★ 没有翻页：【前页 / 后页 / 页码 / 总页数】已去掉（下一批由滚动自动接）。
 *     要“从头再看一遍”用【重新加载】（#btnReload），按当前筛选 / 排序从第 1 行重取。
 *
 *   尺寸自适应（比老页面多出来的部分）：
 *     列宽 —— 拖表头边界 / 双击边界按内容自适应 /【列宽自适应】/【复位列宽】
 *     行高 —— 内容超宽自动换行并撑高（可关）/ 拖行分隔线 / 双击行分隔线自适应 /
 *            【行高自适应】全部重算
 *
 *   没有取到参数时自动进入“演示数据模式”（1200 行假数据，不连后端），
 *   方便直接用浏览器打开看 canvas 的滚动加载效果。
 * ================================================================== */

var ASMX = "WebService_MsSqlserver";

var DbKey = "";
var G_user_id = "test";
var G_DB_TABLE_NAME = "t_check";
var G_IsNoUpd = true;
var G_DelAll_DB_Data_Btn = false;
var G_SHOW_COLS = [];
var G_o_columns = {};
var G_pageSize = 500;   // 每批行数：30 太小（80 万行要 2.6 万次请求），500 起步
var G_FixWhere = [];

/* 滚动加载（Google 表格式）：滚到接近底部就自动接下一批 */
var G_scrollLoad = true;
var G_nextPage = 1;
var G_lastWhereObjs = [];
var G_loadMoreRunning = false;
var G_loadMoreFail = 0;
var SCROLL_LOAD_MAX_FAIL = 3;
var SCROLL_LOAD_MAX_BATCH_PER_TICK = 20;   // 一次滚动最多补多少批（防止拖动滚动条时把服务端打爆）

/* 游标（keyset）分页状态
 *   G_keysetCol    —— 用来“接着往下取”的列（单列主键；或父页 G_KeysetCol 指定的列）
 *   G_keysetVal    —— 已加载最后一行该列的值，下一批就从“比它大”的地方开始
 *   为空 = 这张表没有可靠游标（无主键 / 复合主键 / 按别的列排序）→ 退回页码分页：
 *   结果一样正确，只是滚得越深越慢（页码分页要先把前面的行排序再丢掉）。 */
var G_keysetCol = '';
var G_keysetColForced = '';   // 父页可选参数 G_KeysetCol（有唯一列但没建主键的大表用）
var G_keysetVal = null;

/* 服务端是否已升级到 GetTableInfoAndDataEx：0=还没试过 / 1=有 / -1=没有（用老方法） */
var G_apiExState = 0;

/* 排序：与老页面一样拼成 "列名 ASC" / "列名 DESC"，空串 = 不排序 */
var G_sortStr = "";

/* 计划三按钮 / 预留连接键：与 SheetDemoForTable 同名同义
 *   btnMakeKariPlan        → 显示【制作假计划】（GetPlanHan）
 *   btnKariPlanToRealPlan  → 显示【假计划导入到真计划】（SetKariToRealPlan）
 *   G_Ikkatu_All           → 显示【一括➡假计划➡真计划】
 *   G_DataSourceServ       → 老页面也读取但未使用（预留），这里同样只保存 */
var G_btnMakeKariPlan = false;
var G_btnKariPlanToRealPlan = false;
var G_Ikkatu_All = false;
var G_DataSourceServ = "";

/* 演示模式 */
var G_demo = false;
var G_demoAll = null;

/* 列宽（用户拖过之后记住，筛选/重新加载后仍然生效） */
var G_colWidths = {};

/* 列宽（按内容自适应算出来的那一次结果）
 *   不能塞进 G_colWidths：那里表示“用户 / 参数明确指定了宽度”，buildColumns 会给它
 *   fixedWidth = true，之后【列宽自适应】也会跳过该列。
 *   而排序 / 筛选 / 重新取数都会重新 setColumns()（列宽按 buildColumns 重算），
 *   自适应出来的宽度不持久化就会被打回 guessColWidth 的默认值 ——
 *   表现就是“点一下排序，明细的列宽就变了”。所以单独存一份：重载时用它恢复，
 *   但仍不阻止下一次按内容自适应。 */
var G_autoColWidths = {};

/* 尺寸自适应：内容超宽就换行并把行撑高（G_wrapText）
 * G_autoFitCols：每张表第一次装载数据后，按内容算一次列宽（之后用户拖过的列不再动） */
var G_wrapText = true;
var G_autoFitCols = true;
var G_autoFitDone = false;

var TABLE_COLUMNS_NAME = [];// 需要改写表头文字时按“列序号”放进来
var READONLY_COLUMNS_NAME = ['ins_user', 'ins_date', 'upd_user', 'upd_date', 'chk_date'];

var arrTableInfo = [];
var msCount = 0;

var MainParam;
var HAS_SHEET_HOST = false;
var canvasSheet;
var G_infoIndexToDisplay = [];   // arrTableInfo 下标 → canvas 显示列下标（-1 = 该列没显示）
var G_tabIndex = 0;              // 当前页签（selectTab 里维护；【表信息】面板要显示“第几个”）

/* ------------------------------------------------------------------
 * G_FixWhere 归一化：数组 [{name,value}] 或对象 {列: 值} 都接受
 * ------------------------------------------------------------------ */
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
        for (var k in src) {
            if (Object.prototype.hasOwnProperty.call(src, k)) out.push({ name: k, value: src[k] });
        }
    }
    return out;
}

/* 哪些类型不该用“字符个数”去比 DataLength（与老页面 A2 的判定保持一致） */
var NO_CHAR_LENGTH_TYPES = ['int', 'smallint', 'tinyint', 'bigint', 'decimal', 'numeric',
    'float', 'real', 'money', 'smallmoney', 'bit', 'date', 'datetime', 'datetime2',
    'smalldatetime', 'time', 'datetimeoffset', 'uniqueidentifier',
    'binary', 'varbinary', 'image', 'timestamp', 'rowversion',
    'text', 'ntext', 'xml'];

function charLimitOf(dataType, dataLength) {
    var len = Number(dataLength);
    if (!(len > 0)) return 0;
    var t = String(dataType == null ? "" : dataType).toLowerCase().split("(")[0].trim();
    if (NO_CHAR_LENGTH_TYPES.indexOf(t) >= 0) return 0;
    return len;
}

function clampNum(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
}
/* ------------------------------------------------------------------
 * 值类型校验（与老页面同款，未知类型一律放行，绝不 throw）
 * ------------------------------------------------------------------ */
function validateValue(dataType, value) {
    if (value === "" || value == null) return true;

    var s = String(value).trim();
    var t = String(dataType == null ? "" : dataType).toLowerCase().split("(")[0].trim();

    function isInt(min, max) {
        if (!/^[+-]?\d+$/.test(s)) return false;
        var n = Number(s);
        return n >= min && n <= max;
    }

    switch (t) {
        case 'char':
        case 'nchar':
        case 'varchar':
        case 'nvarchar':
        case 'text':
        case 'ntext':
        case 'xml':
            return true;

        case 'tinyint': return isInt(0, 255);
        case 'smallint': return isInt(-32768, 32767);
        case 'int': return isInt(-2147483648, 2147483647);
        case 'bigint': return /^[+-]?\d+$/.test(s);

        case 'decimal':
        case 'numeric':
        case 'money':
        case 'smallmoney':
        case 'float':
        case 'real':
            return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s);

        case 'bit':
            return /^(0|1|true|false)$/i.test(s);

        case 'date':
        case 'datetime':
        case 'datetime2':
        case 'smalldatetime':
        case 'datetimeoffset': {
            if (/^\/?Date\(-?\d+\)\/?$/.test(s)) return true;
            var m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})([ T](\d{1,2}):(\d{2})(:(\d{2})(\.\d{1,7})?)?)?$/.exec(s);
            if (!m) return false;
            var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
            if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
            var dt = new Date(y, mo - 1, d, Number(m[5] || 0), Number(m[6] || 0), Number(m[8] || 0));
            return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
        }

        case 'time':
            return /^([01]?\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,7})?)?$/.test(s);

        case 'uniqueidentifier':
            return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

        case 'binary':
        case 'varbinary':
        case 'image':
        case 'timestamp':
        case 'rowversion':
            return true;

        default:
            return true;
    }
}

/* ------------------------------------------------------------------
 * 页面参数（按优先级）：
 *   1) URL 直传 ?p= / ?param=        —— 完整 MainParam（JSON），跨域首选，刷新后仍在
 *   2) URL 直传逐字段 ?DbKey=..&tableName=..  —— 跨域、URL 好拼好读
 *   3) sessionStorage[guid]           —— 同站调用页（CanvasSheetForTable_Menu.js 用的就是它）
 *   4) window.opener.ParentMenuMainParam —— 同源弹窗（跨域访问会被浏览器拒绝，已 try/catch）
 *   5) postMessage({type:'CanvasSheetMainParam', param:[...]}) —— 跨域 iframe / 弹窗，
 *      异步到达，配合 ?wait=1 等父页先发再初始化
 * 1~4 同步可得；5 见 listenMainParamMessage()。
 * ------------------------------------------------------------------ */
function getQueryGuid() {
    try {
        return new URLSearchParams(window.location.search).get("guid") || "";
    } catch (e) {
        return "";
    }
}

function readMainParamFromSession(guid) {
    if (!guid) return null;
    var raw = null;
    try { raw = sessionStorage.getItem(guid); } catch (e) { return null; }
    if (!raw || raw === "undefined" || raw === "null") return null;
    var obj;
    try { obj = JSON.parse(raw); }
    catch (e) {
        console.warn("[CanvasSheet] sessionStorage[" + guid + "] 不是合法 JSON，已清除：", raw);
        try { sessionStorage.removeItem(guid); } catch (e2) { }
        return null;
    }
    return (Array.isArray(obj) && obj.length) ? obj : null;
}

function writeMainParamToSession(guid, param) {
    if (!guid || !Array.isArray(param) || !param.length) return false;
    try { sessionStorage.setItem(guid, JSON.stringify(param)); return true; }
    catch (e) { console.warn("[CanvasSheet] 写 sessionStorage 失败", e); return false; }
}

/* ------------------------------------------------------------------
 * URL 直传解析 —— 跨域调用就靠它（sessionStorage / opener 都过不了域）
 *
 *   ?p=<encodeURIComponent(JSON.stringify(MainParamArray))>     完整参数（多页签也能传）
 *   ?param= / ?mainParam=                                       同上（别名）
 *   ?DbKey=..&tableName=..&G_user_id=..&G_IsNoUpd=..&G_pageSize=..   逐字段
 *
 * JSON 三种写法都认：原文 / encodeURIComponent 过 / base64。
 * ------------------------------------------------------------------ */
function qsPick(qs, names) {
    for (var i = 0; i < names.length; i++) {
        var v = qs.get(names[i]);
        if (v !== null && v !== "") return v;
    }
    return "";
}

function qsBool(qs, names, dft) {
    var v = qsPick(qs, names);
    if (v === "") return dft;
    var s = String(v).toLowerCase();
    if (s === "1" || s === "true" || s === "y" || s === "yes" || s === "on") return true;
    if (s === "0" || s === "false" || s === "n" || s === "no" || s === "off") return false;
    return dft;
}

/* base64 → UTF-8 文本（atob 只认 latin1，含中文得绕一圈） */
function b64ToUtf8(s) {
    var bin = window.atob(s);
    var esc = "";
    for (var i = 0; i < bin.length; i++) esc += "%" + ("00" + bin.charCodeAt(i).toString(16)).slice(-2);
    return decodeURIComponent(esc);
}

/* 参数 JSON：数组 / 单个对象都接受；原文、URL 编码、base64 都试一遍 */
function tryParseParamJson(raw) {
    if (!raw) return null;
    var s = String(raw).replace(/^\s+|\s+$/g, "");
    var cands = [s];
    try { cands.push(decodeURIComponent(s)); } catch (e1) { }
    try { cands.push(b64ToUtf8(s)); } catch (e2) { }
    for (var i = 0; i < cands.length; i++) {
        var t = String(cands[i] || "").replace(/^\s+|\s+$/g, "");
        if (t.charAt(0) !== "{" && t.charAt(0) !== "[") continue;
        try {
            var obj = JSON.parse(t);
            if (Array.isArray(obj)) return obj.length ? obj : null;
            if (obj && typeof obj === "object") return [obj];
        } catch (e3) { }
    }
    return null;
}

/* 只要对象形态（G_o_columns 的 JSON 写法） */
function parseObjParam(raw) {
    if (!raw) return null;
    var s = String(raw).replace(/^\s+|\s+$/g, "");
    var cands = [s];
    try { cands.push(decodeURIComponent(s)); } catch (e1) { }
    for (var i = 0; i < cands.length; i++) {
        var t = String(cands[i] || "").replace(/^\s+|\s+$/g, "");
        if (t.charAt(0) !== "{") continue;
        try {
            var o = JSON.parse(t);
            if (o && typeof o === "object" && !Array.isArray(o)) return o;
        } catch (e2) { }
    }
    return null;
}

/* "a,b;c d" → ['a','b','c','d']（显示列） */
function splitListText(text) {
    var out = [];
    var parts = String(text || "").split(/[,;\s]+/);
    for (var i = 0; i < parts.length; i++) {
        var p = parts[i].replace(/^\s+|\s+$/g, "");
        if (p) out.push(p);
    }
    return out;
}

/* "line_cd=01;hinmei=xx" / "line_cd:01" → [{name,value}]（固定条件） */
function parseFixWhereText(text) {
    var out = [];
    var parts = String(text || "").split(/[;&]/);
    for (var i = 0; i < parts.length; i++) {
        var s = parts[i].replace(/^\s+|\s+$/g, "");
        if (!s) continue;
        var idx = s.indexOf("=");
        if (idx < 0) idx = s.indexOf(":");
        if (idx <= 0) continue;
        out.push({
            name: s.slice(0, idx).replace(/^\s+|\s+$/g, ""),
            value: s.slice(idx + 1).replace(/^\s+|\s+$/g, "")
        });
    }
    return out;
}


/* 逐字段 URL（跨域最直观）：?DbKey=ZX_CHK_2SY&tableName=m_templete&editable=1 */
function parseMainParamFromUrl() {
    var qs;
    try { qs = new URLSearchParams(window.location.search); } catch (e) { return null; }

    // 1) 完整 JSON：?p= / ?param= / ?mainParam=
    var arr = tryParseParamJson(qsPick(qs, ["p", "param", "mainParam", "MainParam"]));
    if (arr) return arr;

    // 2) 逐字段（DbKey / tableName 至少给一个）
    var dbKey = qsPick(qs, ["DbKey", "dbKey", "dbkey"]);
    var table = qsPick(qs, ["G_DB_TABLE_NAME", "tableName", "table"]);
    if (!dbKey && !table) return null;

    var ps = parseInt(qsPick(qs, ["G_pageSize", "pageSize"]), 10);
    var rawFx = qsPick(qs, ["G_FixWhere", "fixWhere"]);

    var p = {
        DbKey: dbKey,
        G_user_id: qsPick(qs, ["G_user_id", "userId"]) || "999999",
        G_DB_TABLE_NAME: table,
        G_pageSize: isNaN(ps) ? 500 : ps,
        G_IsNoUpd: qsBool(qs, ["G_IsNoUpd", "readOnly", "readonly"], true),
        G_SHOW_COLS: splitListText(qsPick(qs, ["G_SHOW_COLS", "showCols"])),
        G_o_columns: parseObjParam(qsPick(qs, ["G_o_columns", "oColumns"])) || {},
        G_FixWhere: parseObjParam(rawFx) || tryParseParamJson(rawFx) || parseFixWhereText(rawFx),
        G_DelAll_DB_Data_Btn: qsBool(qs, ["G_DelAll_DB_Data_Btn", "delAllBtn"], false),
        G_scrollLoad: qsBool(qs, ["G_scrollLoad", "scrollLoad"], true),
        G_KeysetCol: qsPick(qs, ["G_KeysetCol", "keysetCol"]) || "",
        btnMakeKariPlan: qsBool(qs, ["btnMakeKariPlan"], false),
        btnKariPlanToRealPlan: qsBool(qs, ["btnKariPlanToRealPlan"], false),
        G_Ikkatu_All: qsBool(qs, ["G_Ikkatu_All"], false),
        G_wrapText: qsBool(qs, ["G_wrapText"], true),
        G_autoFitCols: qsBool(qs, ["G_autoFitCols"], true)
    };
    // 反义写法：?editable=1 / ?canEdit=1 → G_IsNoUpd=false
    if (qsBool(qs, ["editable", "canEdit"], false)) p.G_IsNoUpd = false;

    return [p];
}

function resolveMainParam() {
    var guid = getQueryGuid();

    // 1) URL 直传（跨域首选；有 guid 就顺手缓存一份，刷新后即使去掉参数也还在）
    var fromUrl = parseMainParamFromUrl();
    if (fromUrl) {
        writeMainParamToSession(guid, fromUrl);
        return fromUrl;
    }

    // 2) 同站调用页：sessionStorage[guid]
    var cached = readMainParamFromSession(guid);
    if (cached) return cached;

    // 3) 同源弹窗：opener.ParentMenuMainParam
    //    注意：父页与本站不同源时，读这个属性浏览器会抛 SecurityError —— 必须包住，
    //    否则整个 ready 回调中断，页面就是一片空白（跨域调用的第一坑）。
    try {
        var fromOpener = window.opener ? window.opener.ParentMenuMainParam : null;
        if (Array.isArray(fromOpener) && fromOpener.length) {
            writeMainParamToSession(guid, fromOpener);
            return fromOpener;
        }
    } catch (e) {
        console.warn("[CanvasSheet] 跨域读 window.opener 被浏览器拒绝（正常现象，改用 ?p= 或 postMessage 传参）：" + (e && e.message));
    }
    return null;
}

/* ------------------------------------------------------------------
 * 跨域 postMessage 传参（异步）：
 *   父页：frame.contentWindow.postMessage({type:'CanvasSheetMainParam', param:[...]}, '*')
 *   子页：?wait=1 时不立即进演示模式，先等这条消息（默认 10 秒，?waitms=5000 可调）
 * ------------------------------------------------------------------ */
var MSG_TYPE_MAIN_PARAM = "CanvasSheetMainParam";
var MSG_WAIT_MS_DEFAULT = 10000;
var G_booted = false;

function wantWaitMainParam() {
    var v = "";
    try {
        var qs = new URLSearchParams(window.location.search);
        v = String(qs.get("wait") || qs.get("from") || "").toLowerCase();
    } catch (e) { return false; }
    return v === "1" || v === "true" || v === "postmessage" || v === "message";
}

function mainParamWaitMs() {
    try {
        var n = parseInt(new URLSearchParams(window.location.search).get("waitms"), 10);
        if (n > 0) return n;
    } catch (e) { }
    return MSG_WAIT_MS_DEFAULT;
}

function listenMainParamMessage() {
    if (!window.addEventListener) return;
    window.addEventListener("message", function (ev) {
        var d = ev && ev.data;
        if (!d || d.type !== MSG_TYPE_MAIN_PARAM) return;
        var arr = Array.isArray(d.param) ? d.param : (Array.isArray(d.MainParam) ? d.MainParam : null);
        if (!arr || !arr.length) return;
        if (G_booted) {
            showSheetInfo("页面已初始化，后到的 postMessage 参数被忽略（要换表请刷新）");
            return;
        }
        bootSheet(arr, false);
    }, false);
}

/* 统一提示：页头 #msg + 控制台 + 调试条（不弹 alert，不阻塞） */
function showSheetError(msg, err) {
    var text = String(msg || "");
    if (err) text += "：" + (err.message ? err.message : String(err));
    console.error("[CanvasSheet] " + text, err || "");
    logToScreen(text);
    var jqMsg = $("#msg");
    if (jqMsg.length) jqMsg.text(text).css("color", "#c5221f");
}

function showSheetInfo(msg) {
    var jqMsg = $("#msg");
    if (jqMsg.length) jqMsg.text(String(msg || "")).css("color", "#5f6368");
}

/* ------------------------------------------------------------------
 * 异步 AJAX（与 WebMethod 的参数 / 返回结构一致，只是不再阻塞 UI）
 * ------------------------------------------------------------------ */
function cvWebMethod(asmxName, functionName, payload) {
    return new Promise(function (resolve) {
        $.ajax({
            type: "POST",
            url: asmxName + ".asmx/" + functionName,
            contentType: "application/json;charset=utf-8",
            dataType: "json",
            data: JSON.stringify(payload),
            cache: false,
            success: function (data) {
                var d = data ? data.d : null;
                if (typeof d === "string") {
                    try { resolve(JSON.parse(d)); } catch (e) { resolve(d); }
                } else {
                    resolve(d);
                }
            },
            error: function (xhr, textStatus, errorThrown) {
                try {
                    console.error("[CanvasSheet] " + asmxName + "." + functionName + " 调用失败 status="
                        + (xhr && xhr.status) + " textStatus=" + textStatus
                        + "\n响应=" + String((xhr && xhr.responseText) || errorThrown || "").slice(0, 2000));
                } catch (logErr) { /* 日志失败不影响主流程 */ }
                resolve("NG");
            }
        });
    });
}
/* ------------------------------------------------------------------
 * 演示数据（拿不到页面参数时用，不连后端）
 * ------------------------------------------------------------------ */
var DEMO_COLUMNS = [
    { ColumnName: 'temp_id', DataType: 'int', DataLength: 4, IsPrimaryKey: true, IsNullable: false },
    { ColumnName: 'kbn', DataType: 'nvarchar', DataLength: 10, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'xingfan', DataType: 'nvarchar', DataLength: 30, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'hinmei', DataType: 'nvarchar', DataLength: 60, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'suisuu', DataType: 'decimal', DataLength: 9, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'tani', DataType: 'nvarchar', DataLength: 6, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'kakaku', DataType: 'money', DataLength: 8, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'shiharai_date', DataType: 'date', DataLength: 3, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'bikou', DataType: 'nvarchar', DataLength: 200, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'ins_user', DataType: 'nvarchar', DataLength: 20, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'ins_date', DataType: 'datetime', DataLength: 8, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'upd_user', DataType: 'nvarchar', DataLength: 20, IsPrimaryKey: false, IsNullable: true },
    { ColumnName: 'upd_date', DataType: 'datetime', DataLength: 8, IsPrimaryKey: false, IsNullable: true }
];
var DEMO_ROW_COUNT = 1200;

function buildDemoRows() {
    var kbnList = ['01', '02', '03', '04', '05'];
    var taniList = ['個', '箱', '枚', 'm', 'kg'];
    var rows = [];
    for (var i = 1; i <= DEMO_ROW_COUNT; i++) {
        var day = (i % 28) + 1;
        var mm = (i % 12) + 1;
        rows.push({
            temp_id: i,
            kbn: kbnList[i % kbnList.length],
            xingfan: 'XG-' + String(1000 + i),
            hinmei: '演示品名 ' + i + '（滚动加载测试行）',
            suisuu: (i % 37) * 1.5,
            tani: taniList[i % taniList.length],
            kakaku: (i % 500) * 12.3,
            shiharai_date: '2026-' + (mm < 10 ? '0' + mm : mm) + '-' + (day < 10 ? '0' + day : day),
            bikou: '第 ' + i + ' 行：这是 canvas 画出来的格子，不是 DOM 表格。',
            ins_user: 'demo',
            ins_date: '2026-01-01 09:00:00',
            upd_user: 'demo',
            upd_date: '2026-01-02 10:30:00'
        });
    }
    return rows;
}

function demoFetchPage(pageNumber, pageSize) {
    if (!G_demoAll) G_demoAll = buildDemoRows();
    var total = G_demoAll.length;
    var size = pageSize > 0 ? pageSize : total;
    var start = Math.max(0, (pageNumber - 1) * size);
    var slice = G_demoAll.slice(start, start + size);
    return { Table0: DEMO_COLUMNS, Table1: slice, Table2: [{ cnt: total }] };
}
/* ------------------------------------------------------------------
 * 列定义：接口列信息 → canvas 列
 * ------------------------------------------------------------------ */
/* 默认对齐（明细列；G_o_columns 里的 style.textAlign 仍优先）：
 *   数字（int / decimal / money / float …）→ 右
 *   日期时间（date / datetime / datetime2 / smalldatetime / time / datetimeoffset）→ 居中
 *   bit（0/1 布尔）                        → 居中
 *   其它（char / varchar / nchar / nvarchar / text / uniqueidentifier …）→ 左
 */
function alignOfType(dataType) {
    var t = String(dataType || '').toLowerCase().split('(')[0].trim();
    if (['int', 'smallint', 'tinyint', 'bigint', 'decimal', 'numeric', 'float', 'real',
        'money', 'smallmoney'].indexOf(t) >= 0) return 'right';
    if (['date', 'datetime', 'datetime2', 'smalldatetime', 'time', 'datetimeoffset'].indexOf(t) >= 0) return 'center';
    if (t === 'bit') return 'center';
    return 'left';
}

function isReadonlyColumn(info) {
    if (!info) return true;
    if (READONLY_COLUMNS_NAME.indexOf(info.ColumnName) >= 0) return true;
    if (info.IsComputed) return true;
    var t = String(info.DataType || '').toLowerCase().split('(')[0].trim();
    return t === 'timestamp' || t === 'rowversion';
}

function guessColWidth(info, title) {
    var t = String((info && info.DataType) || '').toLowerCase().split('(')[0].trim();
    var w;
    if (t === 'bit') w = 80;
    else if (['tinyint', 'smallint', 'int', 'bigint'].indexOf(t) >= 0) w = 110;
    else if (['decimal', 'numeric', 'float', 'real', 'money', 'smallmoney'].indexOf(t) >= 0) w = 120;
    else if (['date', 'datetime', 'datetime2', 'smalldatetime', 'time', 'datetimeoffset'].indexOf(t) >= 0) w = 155;
    else if (t === 'uniqueidentifier') w = 300;
    else if (['char', 'nchar', 'varchar', 'nvarchar'].indexOf(t) >= 0) {
        var len = Number(info.DataLength) || 0;
        w = clampNum(90 + Math.min(len, 50) * 7, 100, 420);
    } else if (t === 'text' || t === 'ntext' || t === 'xml') w = 280;
    else w = 140;

    var titleW = String(title || '').length * 14 + 60;
    return Math.max(w, Math.min(titleW, 320));
}

/* ------------------------------------------------------------------
 * G_o_columns：老页面是「attr 写到 <td>、style 生成 CSS 类」。
 * canvas 没有 DOM 可挂，所以只映射视觉/交互上真正有意义的几项：
 *   style.width / attr.width   → 列宽（用户拖过之后仍以拖拽值为准）
 *   style.text-align / textAlign → 对齐
 *   attr.readonly = true/1     → 只读（真正的只读语义，比老页面写 <td readonly> 更实在）
 * 背景色 / 字体等其余样式不做映射（见说明“已知限制”）。
 * ------------------------------------------------------------------ */
function oColStyleOf(oCol) {
    return (oCol && oCol.style && typeof oCol.style === "object") ? oCol.style : {};
}

function oColAttrOf(oCol) {
    return (oCol && oCol.attr && typeof oCol.attr === "object") ? oCol.attr : {};
}

function pickPx(v) {
    var n = parseFloat(String(v == null ? "" : v).replace(/px/i, ""));
    return (isFinite(n) && n > 0) ? n : 0;
}

function columnWidthOf(oCol) {
    var w = pickPx(oColStyleOf(oCol).width);
    if (!w) w = pickPx(oColAttrOf(oCol).width);
    return w;
}

function columnAlignOf(oCol) {
    var st = oColStyleOf(oCol);
    var t = String(st.textAlign || st["text-align"] || "").toLowerCase();
    return (t === "left" || t === "center" || t === "right") ? t : "";
}

function columnReadonlyOf(oCol) {
    var a = oColAttrOf(oCol);
    if (a.readonly === undefined) return false;
    var v = a.readonly;
    if (v === false || v === 0 || v === "" || v === null) return false;
    return String(v).toLowerCase() !== "false";
}

function buildColumns(tableInfo, showCols) {
    var out = [];
    G_infoIndexToDisplay = [];
    for (var i = 0; i < tableInfo.length; i++) {
        var info = tableInfo[i] || {};
        if (showCols && showCols.length && showCols.indexOf(info.ColumnName) < 0) {
            G_infoIndexToDisplay.push(-1);
            continue;
        }
        var key = info.ColumnName;
        var title = (i < TABLE_COLUMNS_NAME.length)
            ? TABLE_COLUMNS_NAME[i]
            : GetColKanjiNameByEn(key);

        // 画面级列定制（G_o_columns）：宽度 / 对齐 / 只读，优先于按类型估算的值
        var oCol = (G_o_columns && G_o_columns[key]) ? G_o_columns[key] : null;
        var oWidth = oCol ? columnWidthOf(oCol) : 0;
        var exactWidth = Number(G_colWidths[key]) > 0 ? Number(G_colWidths[key]) : oWidth;
        // 上次按内容自适应算出来的宽度：排序 / 筛选 / 重新取数后保持原样，
        // 不让 setColumns() 把列宽打回 guessColWidth 的默认值。
        // 注意它不算“用户指定宽度”，所以不参与 fixedWidth（下次还能再自适应）。
        var autoWidth = exactWidth > 0 ? 0 : (Number(G_autoColWidths[key]) || 0);
        var width = exactWidth > 0 ? exactWidth
            : (autoWidth > 0 ? autoWidth : guessColWidth(info, title));

        G_infoIndexToDisplay.push(out.length);
        out.push({
            key: key,
            title: title,
            width: width,
            /* 明确指定了宽度（G_o_columns / 用户拖过）→【列宽自适应】不动它 */
            fixedWidth: exactWidth > 0,
            align: (oCol && columnAlignOf(oCol)) || alignOfType(info.DataType),
            type: String(info.DataType || '').toLowerCase(),
            readonly: isReadonlyColumn(info) || !!(oCol && columnReadonlyOf(oCol)),
            sortable: true,
            infoIndex: i,
            isPrimaryKey: !!info.IsPrimaryKey
        });
    }
    return out;
}

function displayColOfInfo(infoIndex) {
    var c = G_infoIndexToDisplay[infoIndex];
    return (c == null) ? -1 : c;
}

/* 没有主键就没法定位行：更新 / 删除一律拒绝，免得变成全表扫描或无条件更新 */
function hasPrimaryKey() {
    for (var i = 0; i < arrTableInfo.length; i++) {
        if (arrTableInfo[i] && arrTableInfo[i].IsPrimaryKey) return true;
    }
    return false;
}

/* 服务端行（{列:值}）→ canvas 行对象（null 原样保留，写库时要还原） */
function toRowObject(src) {
    var out = {};
    for (var k in src) {
        if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
    }
    return out;
}

/* 当前筛选条件：canvas 筛选项 + 父页固定条件（G_FixWhere） */
function collectWhereObjs() {
    var whereObjs = [];
    var filters = canvasSheet ? canvasSheet.getFilters() : {};
    for (var key in filters) {
        if (!Object.prototype.hasOwnProperty.call(filters, key)) continue;
        if (filters[key] == null || filters[key] === '') continue;
        whereObjs.push([key, filters[key]]);
    }
    for (var i = 0; i < G_FixWhere.length; i++) {
        var fw = G_FixWhere[i];
        if (!fw || !fw.name) continue;
        whereObjs.push([fw.name, fw.value]);
    }
    return whereObjs;
}

function sortKeyOf(sortStr) {
    return String(sortStr || '').split(' ')[0] || '';
}

function sortDirOf(sortStr) {
    var d = String(sortStr || '').split(' ')[1] || '';
    d = d.toUpperCase();
    return (d === 'ASC' || d === 'DESC') ? d : '';
}

/* ------------------------------------------------------------------
 * 游标（keyset）分页
 *   页码分页（ROW_NUMBER + BETWEEN）要先把“从第一行到当前页”的行全部排序再丢掉，
 *   所以滚到 100 万行时最后一批接近全表排序 —— 越滚越慢。
 *   游标分页只问“键值比上一批最后一行大的前 N 行”，每批都只看 pageSize 行。
 *   前提：有一个“唯一、可排序、有索引”的单列键 —— 就是单列主键。
 *   无主键 / 复合主键 / 按别的列排序 → 返回 ''，退回页码分页（正确但深页慢）。
 *   父页可以用 G_KeysetCol 指定一个唯一列（例如自增 id）来给没建主键的大表提速。
 * ------------------------------------------------------------------ */
var KEYSET_OK_TYPES = ['char', 'varchar', 'nchar', 'nvarchar', 'int', 'bigint', 'smallint', 'tinyint',
    'decimal', 'numeric', 'money', 'smallmoney', 'float', 'real',
    'datetime', 'datetime2', 'smalldatetime', 'date', 'uniqueidentifier'];

function colInfoOf(colName) {
    for (var i = 0; i < arrTableInfo.length; i++) {
        var info = arrTableInfo[i];
        if (info && String(info.ColumnName).toLowerCase() === String(colName).toLowerCase()) return info;
    }
    return null;
}

function resolveKeysetCol() {
    // ① 父页点名的列（G_KeysetCol）：给“有唯一列但没建主键”的大表用
    if (G_keysetColForced) {
        var fo = colInfoOf(G_keysetColForced);
        if (fo && KEYSET_OK_TYPES.indexOf(String(fo.DataType || '').toLowerCase()) >= 0) {
            return fo.ColumnName;
        }
    }

    // ② 自动：单列主键
    var pks = [];
    for (var i = 0; i < arrTableInfo.length; i++) {
        var info = arrTableInfo[i] || {};
        if (info.IsPrimaryKey) pks.push(info.ColumnName);
    }
    if (pks.length !== 1) return '';                    // 无主键 / 复合主键：没有可靠的游标

    var sortCol = sortKeyOf(G_sortStr);
    if (sortCol && sortCol.toLowerCase() !== String(pks[0]).toLowerCase()) return '';   // 按别的列排序

    var infoPk = colInfoOf(pks[0]);
    if (!infoPk || KEYSET_OK_TYPES.indexOf(String(infoPk.DataType || '').toLowerCase()) < 0) return '';

    return pks[0];
}

/* 一批行里取游标值（服务端已经把日期转成字符串，这里拿到的就是字符串，原样回传即可） */
function keysetValOf(rows, keyCol) {
    if (!rows || !rows.length || !keyCol) return null;
    var v = rows[rows.length - 1][keyCol];
    if (v === undefined || v === null || v === '') return null;
    return v;
}

/* 取一批数据：{Table0:列, Table1:行, Table2:[{cnt}]} ；失败返回 null
 *   opt.withCount = false → 服务端不算总件数（滚动加载第 2 批起；百万行的表每批 count(*) 是全表扫）
 *   opt.keyCol / opt.lastKeyVal → 游标分页：从“上一批最后一行”之后接着取
 * 服务端若还没编译出 GetTableInfoAndDataEx，会自动退回老的 GetTableInfoAndData（结果一样，只是慢）。 */
async function fetchPage(pageNumber, pageSize, whereObjs, opt) {
    if (G_demo) return demoFetchPage(pageNumber, pageSize);

    var o = opt || {};
    var useEx = (G_apiExState >= 0);
    var payload = {
        DbKey: DbKey,
        tableName: G_DB_TABLE_NAME,
        pageNumber: pageNumber,
        pageSize: pageSize,
        whereObjs: whereObjs,
        sortStr: G_sortStr
    };
    if (useEx) {
        payload.noCount = (o.withCount === false) ? "1" : "";
        payload.keyCol = o.keyCol || "";
        payload.lastKeyObj = (o.keyCol && o.lastKeyVal != null) ? JSON.stringify([o.lastKeyVal]) : "";
    }

    var rtv = await cvWebMethod(ASMX, useEx ? "GetTableInfoAndDataEx" : "GetTableInfoAndData", payload);

    // 第一次调用 Ex 就失败（服务端还是老版本 / 还没重建站点）→ 退回老方法，之后不再尝试
    if (useEx && G_apiExState === 0 && (rtv === "NG" || !rtv || !rtv.Table0)) {
        G_apiExState = -1;
        return fetchPage(pageNumber, pageSize, whereObjs, { withCount: true });
    }
    if (useEx && rtv && rtv.Table0) G_apiExState = 1;

    if (rtv === "NG" || !rtv || !rtv.Table0) {
        showSheetError("取数失败：" + ASMX + ".GetTableInfoAndData");
        return null;
    }
    return rtv;
}
/* ------------------------------------------------------------------
 * 网格实例（只创建一次，之后筛选/重新加载只换数据，不重建 canvas）
 * ------------------------------------------------------------------ */
function createSheet(cols, totalRows) {
    canvasSheet = new CanvasSheet({
        container: document.getElementById('canvasSheetHost'),
        columns: cols,
        totalRows: totalRows,
        rowHeight: 28,
        minRowHeight: 22,
        maxRowHeight: 200,
        wrapText: G_wrapText,
        autoRowHeight: G_wrapText,
        headerHeight: 34,
        filterHeight: 30,
        indexWidth: 70,
        fontSize: 13,
        editable: true,
        emptyText: '没有数据',
        onCellChange: function () { updateDirtyHint(); },
        // Ctrl+Z / Ctrl+Y：行数（撤销补出来的空行）和脏标记都可能变，两个提示都刷一遍
        onUndo: function (label) { afterUndoRedo('撤销', label); },
        onRedo: function (label) { afterUndoRedo('重做', label); },
        onUndoSkip: function (label) {
            showSheetInfo('「' + label + '」这一步退不回去了：之后又加载过数据，行号已经对不上');
        },
        onFilterChange: function () { scheduleReloadFromFirstPage(); },
        onSort: function (key, dir) {
            G_sortStr = dir ? (key + ' ' + dir) : '';
            $('#hidSort').val(G_sortStr);
            reloadAll();
        },
        onScroll: function () { checkScrollLoad(); },
        // 粘贴进来的行数超过“已加载行”→ 先把行补够（真实数据优先，其次追加空白行）再粘
        onPasteNeedRows: function (needRows, text) { pasteWithAutoRows(needRows, text); },
        onColumnResize: function (key, width) { G_colWidths[key] = width; },
        onRowResize: function (row, height) {
            if (isDebug) logToScreen('row ' + (row + 1) + ' → ' + height + 'px');   // 拖动时每帧都会来，非调试模式别碰 DOM
        }
    });
}

/* 把“当前实际的列宽”记成自适应结果。
 *   setColumns() 会按 buildColumns() 重建列（列宽取 G_colWidths / G_autoColWidths / guessColWidth），
 *   而排序、筛选、重新取数都会走一遍 setColumns()；G_autoFitDone 之后又不会重算自适应，
 *   所以自适应出来的宽度必须记下来，否则一排序就全被打回默认值。
 *   用户明确拖过的列不记（那份在 G_colWidths 里，优先级更高）。 */
function rememberAutoWidths() {
    if (!canvasSheet) return;
    var cols = canvasSheet.getColumns();
    for (var i = 0; i < cols.length; i++) {
        var key = cols[i].key;
        if (Number(G_colWidths[key]) > 0) continue;        // 用户/参数指定过的列不动
        if (cols[i].width > 0) G_autoColWidths[key] = cols[i].width;
    }
}

function applySavedColumnWidths() {
    if (!canvasSheet) return;
    var cols = canvasSheet.getColumns();
    for (var i = 0; i < cols.length; i++) {
        var w = Number(G_colWidths[cols[i].key]);
        if (w > 0 && Math.abs(w - cols[i].width) > 0.5) canvasSheet.setColumnWidth(i, w);
    }
}

function updateDirtyHint() {
    if (!canvasSheet) return;
    var n = canvasSheet.getChanges().length;
    $('#loadProgress').attr('title', n ? ('有 ' + n + ' 个格子改过还没保存') : '本网格已加载 / 本网格共有');
}

/* Ctrl+Z / Ctrl+Y 之后：行数和脏标记都可能变，两个提示一起刷；调试模式记一行 */
function afterUndoRedo(what, label) {
    updateLoadProgress();
    updateDirtyHint();
    if (isDebug) logToScreen(what + '：' + (label || ''));
}

function updateLoadProgress() {
    var $p = $('#loadProgress');
    if (!$p.length) return;
    if (!canvasSheet) {
        $p.text('已加载 0 行');
        return;
    }
    var loaded = canvasSheet.getRowCount();
    var total = Number(msCount) || canvasSheet.getTotalRows() || 0;
    var txt;

    // 没有翻页：网格永远从第 1 行开始，所以 loaded 就是“已加载”
    if (G_scrollLoad && G_pageSize > 0 && total > loaded) {
        txt = '已加载 ' + loaded + ' / 共 ' + total + ' 行（继续向下滚动自动加载）';
    } else if (total > 0) {
        txt = '已加载 ' + loaded + ' / 共 ' + total + ' 行';
    } else {
        txt = '已加载 ' + loaded + ' 行';
    }

    $p.text(txt);
    updateDirtyHint();
}

/* 重新从第 1 行取数（原来【前页/后页/页码】的职责，现在由滚动加载 + 这个入口代替）。
 * 不传 keepScroll 就回到顶部 —— 重新加载后网格里只剩第一批，停在原来的深位置没有意义。 */
function reloadAll(keepScroll) {
    G_nextPage = 1;
    G_loadMoreFail = 0;
    return BindData(!!keepScroll);
}

/* 【跳到最底】：把滚动条拉到最后一行。
 * 滚动条按“全表行数”画（未加载的行按基础行高占位），所以可以直接滚到最后；
 * 滚过去以后 onScroll → checkScrollLoad() 会一批一批往回补，直到最后一行真的有数据。
 * 滚动加载关掉 / 一次取全表时没有“下一批”，那就只滚到已经加载的最后一行。 */
function scrollToBottom() {
    if (!canvasSheet) return;
    var loaded = canvasSheet.getRowCount();
    // 用 getTotalRows()（= 滚动条按它画的那个“全表行数”），服务端条数不足时它已经被收敛过
    var total = Math.max(loaded, canvasSheet.getTotalRows() || 0);

    if (total <= 0) {
        showSheetInfo('没有数据');
        return;
    }

    if (G_pageSize <= 0) {                 // 一次取全表：直接到最后一行
        canvasSheet.scrollToRow(Math.max(0, loaded - 1), 'bottom');
        return;
    }
    if (!G_scrollLoad) {                   // 不会自动补批：只滚到已加载的最后一行
        canvasSheet.scrollToRow(Math.max(0, loaded - 1), 'bottom');
        if (total > loaded) showSheetInfo('还有 ' + (total - loaded) + ' 行未加载（滚动加载已关闭）');
        return;
    }

    canvasSheet.scrollToRow(total - 1, 'bottom');
    checkScrollLoad();                     // 通常 onScroll 已经触发过，这里兜一次
}

/* ------------------------------------------------------------------
 * 主取数入口：筛选 / 排序 / 清条件 / 重新加载 / 更新后重载 / 页签切换 都走这里
 *   keepScroll = true → 保留当前滚动位置（保存后回读用）；否则回到顶部
 * 没有翻页：这里只取第一批（G_pageSize 条），往下滚由 loadMoreRows() 追加
 * ------------------------------------------------------------------ */
async function BindData(keepScroll) {
    ShowLoading();
    try {
        var whereObjs = collectWhereObjs();
        G_lastWhereObjs = whereObjs.slice();

        var data = await fetchPage(1, G_pageSize, whereObjs);
        if (!data) return false;

        arrTableInfo = data.Table0 || [];
        var rows = data.Table1 || [];
        var count = (data.Table2 && data.Table2.length)
            ? (Number(data.Table2[0].cnt) || 0)
            : rows.length;

        msCount = count;
        $('#lblCount').text(count);

        // 滚动加载的起跑线：第一批之后从第 2 批开始往后追
        G_nextPage = 2;
        G_loadMoreFail = 0;

        // 滚动条按“全表行数”画：还没加载的行按基础行高占位，滚到那儿再补
        var remainRows = Math.max(rows.length, count);

        var cols = buildColumns(arrTableInfo, G_SHOW_COLS);
        var mapped = [];
        for (var i = 0; i < rows.length; i++) mapped.push(toRowObject(rows[i]));

        // 游标分页：第一批最后一行就是“下一批的起点”（没有可用锚点时两个值都是空/空）
        G_keysetCol = resolveKeysetCol();
        G_keysetVal = G_keysetCol ? keysetValOf(mapped, G_keysetCol) : null;

        if (!canvasSheet) {
            createSheet(cols, remainRows);
        }
        canvasSheet.setColumns(cols);              // 首次创建后也再设一次，保证列定义与本次结果一致
        canvasSheet.setSortState(sortKeyOf(G_sortStr), sortDirOf(G_sortStr));
        canvasSheet.setRows(mapped);
        canvasSheet.setTotalRows(remainRows);
        canvasSheet.setEmptyText(whereObjs.length ? '没有符合条件的数据' : '没有数据');
        applySavedColumnWidths();
        // 每张表第一次装载数据后按内容算一次列宽（G_o_columns / 用户拖过的列 fixedWidth，不会被动）
        // 算完立刻记住：后面排序 / 筛选 / 重新取数都会 setColumns() 重建列，不记住列宽就会变
        if (G_autoFitCols && !G_autoFitDone) {
            G_autoFitDone = true;
            canvasSheet.autoFitColumns({ skipKeys: Object.keys(G_colWidths) });
            rememberAutoWidths();
        }
        if (!keepScroll) canvasSheet.scrollToRow(0, 'top');   // 没有翻页：重新取数就回到第一行
        updateLoadProgress();
        updateWriteButtons();

        // 首屏若没被一批数据填满（屏幕很高、每批只有 30 行），自动补下一批
        setTimeout(checkScrollLoad, 0);
        return true;
    } catch (e) {
        showSheetError('查询失败', e);
        return false;
    } finally {
        HideLoading();
    }
}

/* 筛选/排序改变：回到第一行重新查（防抖，避免边打字边请求） */
var scheduleReloadFromFirstPage = debounce(function () {
    reloadAll();
}, 350);

/* ------------------------------------------------------------------
 * 滚动加载下一批
 * ------------------------------------------------------------------ */
function checkScrollLoad() {
    if (!canvasSheet || !G_scrollLoad) return;
    if (G_loadMoreRunning || G_loadMoreFail >= SCROLL_LOAD_MAX_FAIL) return;
    if (G_pageSize <= 0) return;                       // 一次取全表，没有“下一批”
    if (canvasSheet.getRowCount() >= canvasSheet.getTotalRows()) return;
    if (!canvasSheet.needsMoreRows(5)) return;
    loadMoreRows();
}

/* 取下一批追加到网格末尾。
 *   force = true 时无视【滚动加载】开关（粘贴行数不够要靠它把真实数据取够）。 */
async function loadMoreRows(force) {
    if (G_loadMoreRunning || !canvasSheet) return;
    if (!G_scrollLoad && !force) return;
    if (G_pageSize <= 0) return;
    if (G_loadMoreFail >= SCROLL_LOAD_MAX_FAIL) return;
    if (canvasSheet.getRowCount() >= canvasSheet.getTotalRows()) return;

    G_loadMoreRunning = true;
    canvasSheet.setLoading(true);
    try {
        // 用户可能直接把滚动条拖到很远的地方：那就一次补多批，直到把视口填满
        var vis = canvasSheet.getVisibleRowRange();
        var needRows = Math.min(canvasSheet.getTotalRows(),
            Math.max(vis.bottom + 1, canvasSheet.getRowCount() + G_pageSize));
        var batch = 0;

        while (canvasSheet.getRowCount() < needRows
            && G_loadMoreFail < SCROLL_LOAD_MAX_FAIL
            && batch < SCROLL_LOAD_MAX_BATCH_PER_TICK) {

            batch++;
            var page = G_nextPage;
            var data = await fetchPage(page, G_pageSize, G_lastWhereObjs, {
                withCount: false,               // 第 2 批起不再重算总件数（百万行 count(*) 是全表扫）
                keyCol: G_keysetCol,            // 有游标：从上一批最后一行之后接着取 → 每批一样快
                lastKeyVal: G_keysetVal
            });
            if (!data) { G_loadMoreFail++; break; }

            var rows = data.Table1 || [];
            if (!rows.length) {
                // 服务端没有更多了：把总行数收敛到已加载行数，滚动条跟着缩回
                canvasSheet.setTotalRows(canvasSheet.getRowCount());
                break;
            }

            var mapped = [];
            for (var i = 0; i < rows.length; i++) mapped.push(toRowObject(rows[i]));
            canvasSheet.appendRows(mapped);
            G_nextPage = page + 1;
            G_loadMoreFail = 0;

            // 下一批的起点 = 这一批最后一行；拿不到值（空/NULL）就退回页码分页
            if (G_keysetCol) {
                var kv = keysetValOf(mapped, G_keysetCol);
                if (kv == null) {
                    G_keysetCol = '';
                    // 回退页码分页时，页码要和“已加载行数”对齐，否则会重复/跳过行
                    G_nextPage = Math.floor(canvasSheet.getRowCount() / G_pageSize) + 1;
                } else {
                    G_keysetVal = kv;
                }
            }

            vis = canvasSheet.getVisibleRowRange();
            needRows = Math.min(canvasSheet.getTotalRows(), vis.bottom + 1);
        }
        updateLoadProgress();
    } catch (e) {
        G_loadMoreFail++;
        showSheetError('滚动加载失败（第 ' + G_nextPage + ' 批）', e);
    } finally {
        G_loadMoreRunning = false;
        if (canvasSheet) canvasSheet.setLoading(false);
        setTimeout(checkScrollLoad, 0);                 // 屏幕还没填满就继续追下一批
    }
}

/* ------------------------------------------------------------------
 * 粘贴补行：粘进来得多行、比“已加载行”还长时，自动把行补够
 *   ① 服务端还有没取的行 → 一批一批接（和滚动加载同一套接口、同一个 G_nextPage）
 *   ② DB 里本来就没那么多行 → 追加空白行（isNew，保存时被 UpdateData 当対象外跳过，
 *      但数据先落住：可以接着编辑、复制、导出）
 * ------------------------------------------------------------------ */
var G_pasteBusy = false;          // 防止连续 Ctrl+V 把补行流程叠在一起
var G_PASTE_MAX_GROW = 10000;     // 一次粘贴最多自动补的行数（误粘超大表时兜底）

/* 等正在跑的滚动加载结束：不然它还在 appendRows 时我们就补空白行，
 * 真实数据会被接到空白行后面，顺序就乱了。 */
function waitScrollLoadIdle() {
    return new Promise(function (resolve) {
        var guard = 0;
        (function tick() {
            if (!G_loadMoreRunning || guard++ >= 600) return resolve();   // 最多等 30 秒
            setTimeout(tick, 50);
        })();
    });
}

async function pasteWithAutoRows(needRows, text) {
    if (!canvasSheet) return;
    if (G_pasteBusy) {
        showSheetInfo('上一次粘贴还在补行，请稍候再粘');
        return;
    }
    G_pasteBusy = true;
    try {
        var lackNow = needRows - canvasSheet.getRowCount();
        if (lackNow > G_PASTE_MAX_GROW) {
            alert('要粘贴 ' + needRows + ' 行，现在只有 ' + canvasSheet.getRowCount()
                + ' 行；一次最多自动补 ' + G_PASTE_MAX_GROW + ' 行，请分批粘贴。');
            return;
        }

        // ① 先把真实数据取够（JSON 里 total 是取数前的全表行数，之后追加的空白行不会算进来）
        var total = canvasSheet.getTotalRows();
        if (G_pageSize > 0) {
            canvasSheet.setLoading(true);
            while (canvasSheet.getRowCount() < needRows && canvasSheet.getRowCount() < total) {
                await waitScrollLoadIdle();
                var before = canvasSheet.getRowCount();
                if (before >= needRows) break;
                await loadMoreRows(true);              // force：粘贴要行，不看【滚动加载】开关
                await waitScrollLoadIdle();
                if (canvasSheet.getRowCount() === before && !G_loadMoreRunning) break;   // 取不动了
            }
        }

        // ① 后自检：服务端还有真实行没取回来（取数失败 / 连续失败被停）就不要补空白行，
        //    否则真实数据会被 appendRows 接到空白行后面，顺序就错了
        var curTotal = canvasSheet.getTotalRows();        // 取数过程中可能已经“收敛”过
        var stillMissing = Math.min(needRows, curTotal);
        if (canvasSheet.getRowCount() < stillMissing) {
            showSheetError('粘贴需要 ' + needRows + ' 行，但只取到 ' + canvasSheet.getRowCount()
                + ' 行（表内还有数据没取回来，已取消本次粘贴）');
            return;
        }

        // ② 还不够（DB 里行数就这么多）→ 追加空白行，数据先落住
        //    「补行 + 粘贴」合成一步：Ctrl+Z 一次把整次粘贴（含补出来的空行）退掉
        var lack = needRows - canvasSheet.getRowCount();
        canvasSheet.beginUndoGroup('粘贴 ' + needRows + ' 行');
        if (lack > 0) {
            canvasSheet.appendBlankRows(lack);
            showSheetInfo('粘贴超出表内行数：已自动追加 ' + lack
                + ' 空白行（填好后【保存修改】会作为新增行插入表里）');
        }

        canvasSheet.pasteText(text, 'none');           // 行已经补好，别让引擎再补一遍
        canvasSheet.endUndoGroup();
        updateLoadProgress();
        updateDirtyHint();
        canvasSheet.focus();
    } catch (e) {
        showSheetError('粘贴补行失败', e);
    } finally {
        if (canvasSheet) canvasSheet.endUndoGroup();   // 幂等：异常时别把撤销分组留在半开状态
        G_pasteBusy = false;
        if (canvasSheet) canvasSheet.setLoading(false);
    }
}

/* ------------------------------------------------------------------
 * 写库：更新一览中的修正
 *   只有“和原值不同”的格子会被收集；key 用原值，value 用整行当前值
 *   （这样即使列被 G_SHOW_COLS 隐藏，也不会把没显示的值写空）
 * ------------------------------------------------------------------ */
async function UpdateData(noAlert) {
    if (!canvasSheet) return false;
    if (G_demo) {
        alert('演示数据模式：不连后端，保存已跳过。');
        return false;
    }
    var changes = canvasSheet.getChanges();
    if (!changes.length) {
        if (!noAlert) alert('没有找到更新行');
        return false;
    }
    var dirtyRows = {};
    for (var i = 0; i < changes.length; i++) dirtyRows[changes[i].row] = true;

    var updData = [];          // 已有行 → UpdRows（key 用原值定位，服务端 DELETE + INSERT）
    var insData = [];          // 追加行（isNew）→ InsRows（纯 INSERT）
    var rowsKey = Object.keys(dirtyRows).map(Number).sort(function (a, b) { return a - b; });
    var skippedBlank = 0;      // 空白行：整行没填值 / 主键全空、DB 里定位不到 —— 不提交

    for (var k = 0; k < rowsKey.length; k++) {
        var r = rowsKey[k];
        var rowData = canvasSheet.getRowData(r) || {};
        var rowOld = canvasSheet.getRowOldData(r) || {};
        var isAppended = canvasSheet.isNewRow(r);   // 【追加100空白行】/ 粘贴补出来的行：没有 DB 身份

        var keyObj = {};
        var valueObj = {};
        var pkCount = 0, pkFilled = 0, pkBlankCol = '', hasValue = false;

        for (var ci = 0; ci < arrTableInfo.length; ci++) {
            var info = arrTableInfo[ci];
            if (!info || !info.ColumnName) continue;      // 脏列信息（没有列名）直接忽略，别拼出 "undefined" 列
            var colName = info.ColumnName;
            var value = rowData[colName] == null ? '' : rowData[colName];
            var oldValue = rowOld[colName] == null ? '' : rowOld[colName];

            if (info.IsPrimaryKey) {
                keyObj[colName] = oldValue;
                pkCount++;
                if (String(oldValue) !== '') pkFilled++;
                else if (!pkBlankCol) pkBlankCol = colName;
            }
            valueObj[colName] = value;
            if (String(value) !== '') hasValue = true;
        }

        /* ① 追加行（isNew）→ InsRows：直接 INSERT，没有 key 可定位
         *   整行一个值都没填的跳过（不往表里插空记录）；
         *   主键可以留空，交给 DB 的默认值 / identity（identity 列服务端会自动跳过） */
        if (isAppended) {
            if (!hasValue) { skippedBlank++; continue; }
            if (!validateRowValues(r, valueObj)) return false;
            insData.push(valueObj);
            continue;
        }

        // ② 已有行：主键一个值都没有 = 在 DB 里定位不到（DB 里的空行 / 脏数据），同样当空白行跳过
        if (pkCount === 0 || pkFilled === 0) { skippedBlank++; continue; }

        // 复合主键只填了一部分：按这种 key 更新会跑到别的行上，直接拦下
        if (pkFilled < pkCount) {
            alert((r + 1) + ' 行目，Key项目值不可以为空（' + pkBlankCol + '）');
            canvasSheet.focus();
            return false;
        }

        // 只在“确实要提交这一行”时才做长度 / 类型校验（空白行不再白白弹窗）
        if (!validateRowValues(r, valueObj)) return false;

        updData.push({ key: keyObj, value: valueObj });
    }

    if (!insData.length && !updData.length) {
        if (!noAlert) {
            alert(skippedBlank > 0
                ? '没有可保存的行：改动都在空白行上（' + skippedBlank + ' 行），这些行还一个值都没填'
                : '没有可保存的行');
        }
        return false;
    }

    // 更新已有行必须有主键（新增行不需要：主键留空就交给 DB 的默认值 / identity）
    if (updData.length && !hasPrimaryKey()) {
        alert('该表没有主键列，无法定位行，不能更新已有行（新增行不受影响；详见控制台）');
        console.warn('[CanvasSheet] ' + G_DB_TABLE_NAME + ' 没有 IsPrimaryKey 列，已拒绝 UpdRows');
        return false;
    }

    // ① 先插入追加行（InsRows），② 再更新已有行（UpdRows）
    if (insData.length && !(await saveInsRows(insData))) return false;

    if (updData.length) {
        var rtv = await cvWebMethod(ASMX, "UpdRows", {
            user_id: G_user_id,
            DbKey: DbKey,
            tableName: G_DB_TABLE_NAME,
            updData: updData
        });

        if (rtv === "NG") {
            alert('更新失败：服务端返回 NG（详见控制台）'
                + (insData.length ? '\n（新增的 ' + insData.length + ' 行已经写进表里了）' : ''));
            return false;
        }
    }

    canvasSheet.clearChanges();
    updateDirtyHint();
    if (!noAlert) {
        var doneMsg = [];
        if (insData.length) doneMsg.push('新增 ' + insData.length + ' 行');
        if (updData.length) doneMsg.push('更新 ' + updData.length + ' 行');
        alert('保存完了：' + doneMsg.join('、')
            + (skippedBlank ? '\n空白行（一个值都没填）' + skippedBlank + ' 行已跳过' : '')
            + (insData.length ? '\n新增的行按主键排序，可能不在第一批里（往下滚或【清空条件】后重查就能看到）' : ''));
    }

    // 回读一次，确认落库（也能带回 upd_date 之类的服务端值）
    await reloadAll();             // 没有翻页：重新取第一批并回到第一行
    return true;
}

/* 追加行写库：分批调 InsRows（每批 500 行）——
 *   ① 单批由服务端一个事务包住（失败全回滚）；分了多批时，前面成功的批次已经提交，
 *      所以失败提示里会告诉用户“已经写进去多少行”。
 *   ② 分批也避免单次请求体过大（IIS 的 maxRequestLength / JSON 长度上限）。 */
var G_INS_BATCH = 500;

async function saveInsRows(insData) {
    var total = insData.length;
    var done = 0;

    for (var s = 0; s < total; s += G_INS_BATCH) {
        var part = insData.slice(s, s + G_INS_BATCH);
        if (total > G_INS_BATCH) showSheetInfo('正在新增：' + done + ' / ' + total + ' 行…');

        var rtv = await cvWebMethod(ASMX, "InsRows", {
            user_id: G_user_id,
            DbKey: DbKey,
            tableName: G_DB_TABLE_NAME,
            insData: part
        });

        if (typeof rtv === 'string' && rtv.indexOf('NG') === 0) {
            var why = rtv.slice(2).replace(/^[:\s]+/, '');
            console.error('[CanvasSheet] InsRows 失败：', rtv);
            alert('新增失败：' + (why || '服务端返回 NG')
                + (done ? '\n本批之前的 ' + done + ' 行已经写进表里了' : '')
                + (why ? '' : '\n若服务端还没有 InsRows 方法，需要重新编译 App_Code/WebService_MsSqlserver.cs'));
            return false;
        }

        done += part.length;
    }

    if (total > G_INS_BATCH) showSheetInfo('新增完成：' + done + ' 行');
    return true;
}

/* 一行值的长度 / 类型校验（新增行与更新行共用）：不合就弹窗 + 回到网格，返回 false */
function validateRowValues(rowIndex, valueObj) {
    for (var vi = 0; vi < arrTableInfo.length; vi++) {
        var vInfo = arrTableInfo[vi];
        if (!vInfo || !vInfo.ColumnName) continue;
        var vCol = vInfo.ColumnName;
        var vVal = valueObj[vCol] == null ? '' : valueObj[vCol];

        var maxLen = charLimitOf(vInfo.DataType, vInfo.DataLength);
        if (maxLen > 0 && String(vVal).length > maxLen) {
            alert((rowIndex + 1) + ' 行目，' + vCol + '：最大长度是' + maxLen
                + '，值长度是：' + String(vVal).length);
            canvasSheet.focus();
            return false;
        }

        if (!validateValue(vInfo.DataType, vVal)) {
            alert((rowIndex + 1) + ' 行目，' + vCol + '：项目类型' + vInfo.DataType + '值是：[' + vVal + ']');
            canvasSheet.focus();
            return false;
        }
    }
    return true;
}

/* 删除：选中行（按主键）/ 条件数据（一条 DELETE）/ 全表 */
function keyObjsOfRows(rowIndexes) {
    var keyObjs = [];
    for (var i = 0; i < rowIndexes.length; i++) {
        var r = rowIndexes[i];
        if (!canvasSheet || canvasSheet.isNewRow(r)) continue;
        var rowOld = canvasSheet.getRowOldData(r) || {};
        var keyObj = {};
        var has = false;
        for (var ci = 0; ci < arrTableInfo.length; ci++) {
            var info = arrTableInfo[ci];
            if (!info || !info.IsPrimaryKey) continue;
            var v = rowOld[info.ColumnName];
            keyObj[info.ColumnName] = v == null ? '' : v;
            if (v != null && v !== '') has = true;
        }
        if (has) keyObjs.push(keyObj);
    }
    return keyObjs;
}

async function deleteSelectedRows() {
    if (G_demo) { alert('演示数据模式：不连后端，删除已跳过。'); return; }
    if (!canvasSheet) return;
    var rows = canvasSheet.getSelectedRows();
    if (!rows.length) { alert('没有选择行，不能删除'); return; }
    if (!hasPrimaryKey()) { alert('该表没有主键列，无法定位行，不能删除'); return; }
    if (!confirm('真的删除选中的 ' + rows.length + ' 行么？')) return;

    ShowLoading();
    try {
        var keyObjs = keyObjsOfRows(rows);
        for (var i = 0; i < keyObjs.length; i++) {
            var rtv = await cvWebMethod(ASMX, "DelRow", {
                DbKey: DbKey, tableName: G_DB_TABLE_NAME, keyObj: keyObjs[i]
            });
            if (rtv === "NG") { showSheetError('删除失败（第 ' + (i + 1) + ' 行）'); break; }
        }
        await reloadAll();
    } catch (e) {
        showSheetError('删除失败', e);
    } finally {
        HideLoading();
    }
}

/* 【删除本批数据】= 删除“当前条件下数据库里的全部数据”
 *   条件用 G_lastWhereObjs（网格正在显示的这一批数据用的条件快照，与屏幕一致）：
 *   后端 DelRowsByWhere 一条 DELETE 删干净，不受每批条数 / 滚动加载影响 ——
 *   没加载到的行、翻过页的行，只要符合条件一样会被删掉（这才是“删除符合条件的所有数据”）。
 *   一个条件都没有时不在这里删（那等于清空全表），提示改用【删除全表数据】。 */
async function deleteThisBatch() {
    if (G_demo) { alert('演示数据模式：不连后端，删除已跳过。'); return; }
    if (!canvasSheet) return;

    var whereObjs = (G_lastWhereObjs && G_lastWhereObjs.length)
        ? G_lastWhereObjs.slice()
        : collectWhereObjs();

    if (!whereObjs.length) {
        alert('当前没有任何筛选条件（也没有父页固定条件），不能按条件删除。'
            + '\n如果要清空整张表，请用【删除全表数据】。');
        return;
    }

    var loaded = canvasSheet.getRowCount();
    var dirty = canvasSheet.getChanges().length;
    var msg = '真的删除【当前条件下】数据库里的全部数据么？\n\n'
        + '条件：' + whereObjsText(whereObjs)
        + '\n库中命中：' + (msCount > 0 ? msCount + ' 行' : '（未知，以实际删除结果为准）')
        + '\n已加载：' + loaded + ' 行 —— 删除范围不只是这些已加载的行'
        + (dirty ? '\n\n注意：网格里还有未保存的修改，删除后会一起消失。' : '');
    if (!confirm(msg)) return;

    ShowLoading();
    try {
        var rtv = await cvWebMethod(ASMX, "DelRowsByWhere", {
            DbKey: DbKey, tableName: G_DB_TABLE_NAME, whereObjs: whereObjs
        });
        if (typeof rtv !== 'number' || isNaN(rtv)) {
            showSheetError('删除失败：' + rtv);
        } else {
            showSheetInfo('已按条件删除 ' + rtv + ' 行');
        }
        await reloadAll();
    } catch (e) {
        showSheetError('删除失败', e);
    } finally {
        HideLoading();
    }
}

/* whereObjs（[[列, 值], ...]）→ 确认框里给人看的短文本 */
function whereObjsText(whereObjs) {
    var parts = [];
    for (var i = 0; i < whereObjs.length; i++) {
        var w = whereObjs[i];
        if (!w) continue;
        var v = (w[1] == null ? '' : String(w[1]));
        if (v.length > 30) v = v.slice(0, 30) + '…';
        parts.push(w[0] + ' = ' + v);
    }
    return parts.length ? parts.join('　；　') : '（无）';
}

async function deleteAllData() {
    if (G_demo) { alert('演示数据模式：不连后端，删除已跳过。'); return; }
    if (!confirm('真的删除【' + G_DB_TABLE_NAME + '】的所有数据么？')) return;

    ShowLoading();
    try {
        var rtv = await cvWebMethod(ASMX, "DelAllData", { DbKey: DbKey, tableName: G_DB_TABLE_NAME });
        if (rtv === "NG") showSheetError('删除失败：DelAllData');
        await reloadAll();
    } catch (e) {
        showSheetError('删除失败', e);
    } finally {
        HideLoading();
    }
}
/* ------------------------------------------------------------------
 * 计划三按钮（与老页面同款后端方法 / 同款确认框）
 *   制作假计划       → GetPlanHan
 *   假计划导入真计划  → SetKariToRealPlan
 *   一括            → 先保存修改，再 GetPlanHan + SetKariToRealPlan
 * 跳页签失败时必须自己关 loading，否则遮罩会永远留在画面上（老页面 A11 的坑）。
 * ------------------------------------------------------------------ */
function jumpToTab(tabName) {
    var el = document.getElementById(tabName);
    if (!el) {
        HideLoading();
        alert('跳转失败：本页面没有【' + tabName + '】页签。\r\n请确认父页面传给 MainParam 的表一览里包含这张表。');
        return false;
    }
    $(el).click();
    return true;
}

async function makeKariPlan() {
    if (G_demo) { alert('演示数据模式：不连后端，制作假计划已跳过。'); return; }
    var jumped = false;
    ShowLoading();
    try {
        var rtv = await cvWebMethod(ASMX, "GetPlanHan", { DbKey: DbKey });
        if (rtv === "NG") {
            showSheetError('制作假计划失败：' + ASMX + '.GetPlanHan 返回 NG');
            return;
        }
        if (confirm('假计划制作完成。是否跳转到【假计划】页查看')) {
            jumped = jumpToTab('m_chk_plan_gnfm_new_kari');
        }
    } catch (e) {
        showSheetError('制作假计划失败', e);
    } finally {
        if (!jumped) HideLoading();
    }
}

async function kariPlanToRealPlan() {
    if (G_demo) { alert('演示数据模式：不连后端，假计划导入已跳过。'); return; }
    var jumped = false;
    ShowLoading();
    try {
        var rtv = await cvWebMethod(ASMX, "SetKariToRealPlan", { DbKey: DbKey, user_id: G_user_id });
        if (rtv === "NG") {
            showSheetError('假计划导入真计划失败：' + ASMX + '.SetKariToRealPlan 返回 NG');
            return;
        }
        if (confirm('计划制作完成。是否跳转到【计划】页查看')) {
            jumped = jumpToTab('m_chk_plan_gnfm_new');
        }
    } catch (e) {
        showSheetError('假计划导入真计划失败', e);
    } finally {
        if (!jumped) HideLoading();
    }
}

async function ikkatuToRealPlan() {
    if (G_demo) { alert('演示数据模式：不连后端，一括处理已跳过。'); return; }
    var jumped = false;
    ShowLoading();
    try {
        // 先把画面上的修改落库；没有修改时 UpdateData(true) 返回 false，但不算错误
        var changed = canvasSheet ? canvasSheet.getChanges().length : 0;
        if (changed > 0) {
            var saved = await UpdateData(true);
            if (!saved) {
                showSheetError('一括处理已中止：保存修改失败');
                return;
            }
        }

        var rtv = await cvWebMethod(ASMX, "GetPlanHan", { DbKey: DbKey });
        if (rtv === "NG") {
            showSheetError('一括处理失败：' + ASMX + '.GetPlanHan 返回 NG');
            return;
        }
        rtv = await cvWebMethod(ASMX, "SetKariToRealPlan", { DbKey: DbKey, user_id: G_user_id });
        if (rtv === "NG") {
            showSheetError('一括处理失败：' + ASMX + '.SetKariToRealPlan 返回 NG');
            return;
        }

        jumped = jumpToTab('m_chk_plan_gnfm_new');
    } catch (e) {
        showSheetError('一括➡假计划➡真计划 失败', e);
    } finally {
        if (!jumped) HideLoading();
    }
}

/* ------------------------------------------------------------------
 * 导出：canvas 里没有 <table>，所以：
 *   ① 【导出 Excel】临时拼一张隐藏表交给 jquery.table2excel（与老页面同款 .xls），
 *      导出后立刻删掉，DOM 里不会留下表格；
 *   ② 【导出 CSV】直接拼文本（UTF-8 BOM，Excel 双击可开）。
 * ------------------------------------------------------------------ */
function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
}

function timestampForFileName() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate())
        + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

/* 导出用：当前网格里的数据行
 *   —— 含【追加空白行】里已经填过内容的行（它们保存时会 InsRows 插进表里，导出要能看到）；
 *      整行都空白的追加行没有内容，跳过。 */
function exportDataOf() {
    var d = { cols: [], rows: [] };
    if (!canvasSheet) return d;
    d.cols = canvasSheet.getColumns();
    var all = canvasSheet.getAllRows();
    for (var i = 0; i < all.length; i++) {
        if (canvasSheet.isNewRow(i)) {
            var row = all[i] || {};
            var empty = true;
            for (var key in row) {
                if (!Object.prototype.hasOwnProperty.call(row, key)) continue;
                if (row[key] != null && String(row[key]) !== '') { empty = false; break; }
            }
            if (empty) continue;
        }
        d.rows.push(all[i]);
    }
    return d;
}

function exportBaseName() {
    return GetTableKanjiNameByEn(G_DB_TABLE_NAME) + '_' + timestampForFileName();
}

/* 滚动加载没到底时导出的只是“已加载的行”——与老页面一样提醒一次 */
function logExportPartial(exported) {
    var totalCnt = Number(msCount);
    if (!isNaN(totalCnt) && totalCnt > 0 && exported < totalCnt) {
        var msg = '[导出] 已加载 ' + exported + ' / 全表 ' + totalCnt + ' 行；'
            + '如需全量导出，请滚动加载到底，或把每批条数切到 0（全部）后再导出';
        logToScreen(msg);
        showSheetInfo(msg);
    }
}

function escapeHtml(v) {
    var s = v == null ? '' : String(v);
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function exportCsv() {
    if (!canvasSheet || !canvasSheet.getColumns().length) {
        alert('没有可导出的数据');
        return;
    }
    var d = exportDataOf();
    var cols = d.cols;
    var rows = d.rows;
    var lines = [];
    var head = [];
    var c, r;

    for (c = 0; c < cols.length; c++) head.push(csvCell(cols[c].title));
    lines.push(head.join(','));

    for (r = 0; r < rows.length; r++) {
        var line = [];
        for (c = 0; c < cols.length; c++) line.push(csvCell(rows[r][cols[c].key]));
        lines.push(line.join(','));
    }

    var csv = '\ufeff' + lines.join('\r\n');           // BOM：Excel 直接认出 UTF-8
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = exportBaseName() + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);

    logExportPartial(rows.length);
}

/* 【导出 Excel】：与 SheetDemoForTable 同款（隐藏中转表 + jquery.table2excel → .xls）。
 *   中转表用完立刻 remove()，页面上不会留下任何 DOM 表格；
 *   插件没加载（例如自己换了页面壳）时自动退回 CSV，不让按钮变成“点了没反应”。 */
function exportExcel() {
    if (!canvasSheet || !canvasSheet.getColumns().length) {
        alert('没有可导出的数据');
        return;
    }
    if (!$.fn || typeof $.fn.table2excel !== 'function') {
        showSheetInfo('未加载 jquery.table2excel，已改用 CSV 导出');
        exportCsv();
        return;
    }

    var d = exportDataOf();
    var cols = d.cols;
    var rows = d.rows;
    var html = ['<tr>'];
    var c, r;

    for (c = 0; c < cols.length; c++) html.push('<th>' + escapeHtml(cols[c].title) + '</th>');
    html.push('</tr>');

    for (r = 0; r < rows.length; r++) {
        html.push('<tr>');
        for (c = 0; c < cols.length; c++) {
            html.push('<td>' + escapeHtml(rows[r][cols[c].key]) + '</td>');
        }
        html.push('</tr>');
    }

    var $tbl = $('<table id="tblExcel"></table>').css('display', 'none');
    $('body').append($tbl);
    try {
        $tbl.html(html.join(''));
        $tbl.table2excel({
            exclude: '.noExl',
            name: 'Excel Document Name',
            filename: exportBaseName() + '.xls',
            fileext: '.xls',
            exclude_img: true,
            exclude_links: true,
            exclude_inputs: true,
            preserveColors: false
        });
        logExportPartial(rows.length);
    } catch (e) {
        console.error('[导出] 生成 Excel 失败', e);
        alert('导出失败：' + ((e && e.message) ? e.message : e));
    } finally {
        $tbl.remove();                     // 中转表用完就删
    }
}

/* 前端追加空白行：填好内容后点【保存修改】，这些行会作为新增行（InsRows）插进表里 */
function addBlankRows() {
    if (!canvasSheet) return;
    canvasSheet.appendBlankRows(100);
    canvasSheet.scrollToRow(Math.max(0, canvasSheet.getRowCount() - 100), 'top');
    updateLoadProgress();
    showSheetInfo('已追加 100 空白行（浅黄底）：填好内容后【保存修改】会作为新增行插进表里（Ctrl+Z 可撤销这次追加）');
}

function updateWriteButtons() {
    // 与老页面 MsPageload() 一致：只读模式（G_IsNoUpd=true）隐藏 更新 / 删除 三个按钮；
    // 演示模式例外 —— 没有后端，按钮留着方便试交互（点了会提示“不连后端”）。
    var canWrite = G_demo || !G_IsNoUpd;
    if (canWrite) $('#btnUpd, #btnDelRow, #btnDelAllRowsThisPage').show();
    else $('#btnUpd, #btnDelRow, #btnDelAllRowsThisPage').hide();

    if (G_DelAll_DB_Data_Btn) $('#btnDelAllData').show(); else $('#btnDelAllData').hide();

    // 计划三按钮：父页参数控制（与老页面 btnMakeKariPlan / btnKariPlanToRealPlan / G_Ikkatu_All 同名）
    if (G_btnMakeKariPlan) $('#btnMakeKariPlan').show(); else $('#btnMakeKariPlan').hide();
    if (G_btnKariPlanToRealPlan) $('#btnKariPlanToRealPlan').show(); else $('#btnKariPlanToRealPlan').hide();
    if (G_Ikkatu_All) $('#btnIkkatuToRealPlan').show(); else $('#btnIkkatuToRealPlan').hide();
}

/* ------------------------------------------------------------------
 * 参数 / 页签
 * ------------------------------------------------------------------ */
function MainParamInit() {
    if (!MainParam || MainParam.length < 1) return;
    var p = MainParam[0];
    DbKey = p.DbKey;
    G_user_id = p.G_user_id;
    G_DB_TABLE_NAME = p.G_DB_TABLE_NAME;
    G_IsNoUpd = (p.G_IsNoUpd === undefined) ? true : !!p.G_IsNoUpd;
    G_DelAll_DB_Data_Btn = !!p.G_DelAll_DB_Data_Btn;
    G_SHOW_COLS = Array.isArray(p.G_SHOW_COLS) ? p.G_SHOW_COLS : [];
    G_o_columns = (p.G_o_columns && typeof p.G_o_columns === "object" && !Array.isArray(p.G_o_columns)) ? p.G_o_columns : {};
    G_FixWhere = normalizeFixWhere(p.G_FixWhere);
    G_scrollLoad = (p.G_scrollLoad === undefined) ? true : !!p.G_scrollLoad;
    // 可选：游标分页用的列（给“有唯一列但没建主键”的大表；不传就自动用单列主键）
    G_keysetColForced = (p.G_KeysetCol == null) ? "" : String(p.G_KeysetCol);

    // 计划三按钮 / 预留连接键（与老页面同名同义）
    G_btnMakeKariPlan = !!p.btnMakeKariPlan;
    G_btnKariPlanToRealPlan = !!p.btnKariPlanToRealPlan;
    G_Ikkatu_All = !!p.G_Ikkatu_All;
    if (p.G_DataSourceServ != null) G_DataSourceServ = String(p.G_DataSourceServ);

    var ps = parseInt(p.G_pageSize, 10);
    if (ps >= 0 && !isNaN(ps)) G_pageSize = ps;

    // 尺寸自适应参数（可选）：不传就是“自动换行 + 首次按内容算列宽”
    G_wrapText = (p.G_wrapText === undefined) ? true : !!p.G_wrapText;
    G_autoFitCols = (p.G_autoFitCols === undefined) ? true : !!p.G_autoFitCols;
    G_autoFitDone = false;
}

function selectTab(idx) {
    var p = MainParam[idx];
    if (!p) return;

    G_tabIndex = idx;
    DbKey = p.DbKey;
    G_user_id = p.G_user_id;
    G_DB_TABLE_NAME = p.G_DB_TABLE_NAME;
    G_IsNoUpd = (p.G_IsNoUpd === undefined) ? true : !!p.G_IsNoUpd;
    G_DelAll_DB_Data_Btn = !!p.G_DelAll_DB_Data_Btn;
    G_SHOW_COLS = Array.isArray(p.G_SHOW_COLS) ? p.G_SHOW_COLS : [];
    G_o_columns = (p.G_o_columns && typeof p.G_o_columns === "object" && !Array.isArray(p.G_o_columns)) ? p.G_o_columns : {};
    G_FixWhere = normalizeFixWhere(p.G_FixWhere);
    G_scrollLoad = (p.G_scrollLoad === undefined) ? true : !!p.G_scrollLoad;
    // 可选：游标分页用的列（换表要跟着换，不能沿用上一张表的）
    G_keysetColForced = (p.G_KeysetCol == null) ? "" : String(p.G_KeysetCol);
    G_keysetCol = "";
    G_keysetVal = null;

    var ps = parseInt(p.G_pageSize, 10);
    if (ps >= 0 && !isNaN(ps)) G_pageSize = ps;

    // 计划三按钮按“当前页签”重设（老页面也是每次切换都重设，避免上一张表的按钮残留）
    G_btnMakeKariPlan = !!p.btnMakeKariPlan;
    G_btnKariPlanToRealPlan = !!p.btnKariPlanToRealPlan;
    G_Ikkatu_All = !!p.G_Ikkatu_All;
    if (p.G_DataSourceServ != null) G_DataSourceServ = String(p.G_DataSourceServ);

    G_sortStr = "";
    $('#hidSort').val("");
    G_colWidths = {};                                  // 换表不能沿用上一张表的列宽
    G_autoColWidths = {};                              // 自动列宽同理（按内容算的，跨表套用没意义）
    G_autoFitDone = false;                             // 换表重新按内容算一次列宽
    // 尺寸自适应参数（每张表可以不一样）
    G_wrapText = (p.G_wrapText === undefined) ? true : !!p.G_wrapText;
    G_autoFitCols = (p.G_autoFitCols === undefined) ? true : !!p.G_autoFitCols;
    $('#chkAutoWrap').prop('checked', G_wrapText);
    if (canvasSheet) {                                 // 随后的 setColumns / setRows 会重算行高
        canvasSheet.wrapText = G_wrapText;
        canvasSheet.autoRowHeight = G_wrapText;
    }
    if (canvasSheet) canvasSheet.clearFilters();        // 换表也不能把上一张表的筛选条件带过去
    $('#selpageSize').val(String(G_pageSize));
    $('#chkScrollLoad').prop('checked', G_scrollLoad);
    $('#aUser').text(G_user_id);
    updateWriteButtons();
}
/* ------------------------------------------------------------------
 * 表基本信息（工具条【表信息】→ 弹出只读面板）
 *
 *   概要：这是哪张表 / 从哪儿取 / 什么权限 / 多少行 / 当前筛选与排序 …
 *   列定义：列名 / 汉字名 / 类型 / 长度 / 主键 / NULL / 只读原因 / 是否显示 / 当前宽度
 *
 *   数据全部取自运行中的状态（MainParam / arrTableInfo / canvasSheet），
 *   不额外请求服务端 —— 打开面板看到的就是当下这一刻的样子。
 * ------------------------------------------------------------------ */

/* 面板用 innerHTML 拼表，任何来自服务端 / 参数的文字都要先转义 */
function tinfoEsc(v) {
    return String(v == null ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/* 空值统一显示成 —（面板里不出现 undefined / null） */
function tinfoText(v, emptyText) {
    var blank = (emptyText == null) ? '—' : emptyText;
    if (v == null) return blank;
    var s = String(v);
    return s === '' ? blank : s;
}

/* 只读原因：判定顺序与 isReadonlyColumn() 完全一致，便于对照“这格为什么改不了” */
function tinfoReadonlyReason(info) {
    if (!info) return '';
    if (info.IsComputed) return '计算列';
    if (READONLY_COLUMNS_NAME.indexOf(info.ColumnName) >= 0) return '系统列';
    var t = String(info.DataType || '').toLowerCase().split('(')[0].trim();
    if (t === 'timestamp' || t === 'rowversion') return '行版本';
    var oCol = (G_o_columns && G_o_columns[info.ColumnName]) ? G_o_columns[info.ColumnName] : null;
    if (oCol && columnReadonlyOf(oCol)) return 'G_o_columns 指定';
    return '';
}

/* 当前筛选行条件 → "列 = 值" 文本；没有就返回空串 */
function tinfoFilterText() {
    if (!canvasSheet) return '';
    var filters = canvasSheet.getFilters();
    var parts = [];
    for (var k in filters) {
        if (!Object.prototype.hasOwnProperty.call(filters, k)) continue;
        if (filters[k] == null || filters[k] === '') continue;
        parts.push(k + ' = ' + filters[k]);
    }
    return parts.join('　');
}

/* 父页固定条件（G_FixWhere）→ 文本；没有就返回空串 */
function tinfoFixWhereText() {
    var parts = [];
    for (var i = 0; i < G_FixWhere.length; i++) {
        var fw = G_FixWhere[i];
        if (!fw || !fw.name) continue;
        parts.push(fw.name + ' = ' + fw.value);
    }
    return parts.join('　');
}

/* 收齐面板要显示的全部内容：渲染（innerHTML）和【复制为文本】（TSV）共用这一份 */
function collectTableInfo() {
    var tabCount = (MainParam && MainParam.length) ? MainParam.length : 0;
    var tableKanji = GetTableKanjiNameByEn(G_DB_TABLE_NAME) || '';
    var title = '表基本信息 — ' + (tableKanji || G_DB_TABLE_NAME);

    var hasInfo = arrTableInfo.length > 0;
    var cols = canvasSheet ? canvasSheet.getColumns() : [];
    var loaded = canvasSheet ? canvasSheet.getRowCount() : 0;
    var gridTotal = canvasSheet ? canvasSheet.getTotalRows() : 0;
    var dirty = canvasSheet ? canvasSheet.getChanges().length : 0;

    var pks = [];
    for (var i = 0; i < arrTableInfo.length; i++) {
        if (arrTableInfo[i] && arrTableInfo[i].IsPrimaryKey) pks.push(arrTableInfo[i].ColumnName);
    }

    /* 第 1 段：这是哪张表 / 从哪儿取 / 什么权限 */
    var kv1 = [];
    kv1.push(['页签', tabCount
        ? ((G_tabIndex + 1) + ' / ' + tabCount + (tableKanji ? '　' + tableKanji : ''))
        : '—']);
    kv1.push(['表名', G_DB_TABLE_NAME + (tableKanji ? '（' + tableKanji + '）' : '')]);
    // 多页签时把“这一页还有哪些表”一起列出来（切页签时对号用）
    if (tabCount > 1 && MainParam) {
        var tabNames = [];
        for (var t = 0; t < tabCount; t++) {
            var pm = MainParam[t] || {};
            var nm = pm.G_DB_TABLE_NAME || '(空)';
            var nmKanji = GetTableKanjiNameByEn(nm);
            tabNames.push((t === G_tabIndex ? '▶ ' : '')
                + (t + 1) + '. ' + nm + (nmKanji ? '（' + nmKanji + '）' : ''));
        }
        kv1.push(['全部页签', tabNames.join('　')]);
    }
    kv1.push(['数据库连接（DbKey）', tinfoText(DbKey)]);
    kv1.push(['服务（asmx）', ASMX]);
    kv1.push(['登录者（G_user_id）', tinfoText(G_user_id)]);
    kv1.push(['数据来源', G_demo ? '演示模式（不连后端，内置 1200 行假数据）' : '服务端 GetTableInfoAndData']);

    var pkHint;
    if (!hasInfo) pkHint = '（还没有列信息，无法判断主键）';
    else if (!pks.length) pkHint = '★ 表无主键：【保存修改】【删除选中行】会被拒绝（key 定位不到记录）';
    else pkHint = '主键 OK（' + pks.join(' + ') + '）';
    kv1.push(['权限模式',
        (G_IsNoUpd ? '只读（不显示保存 / 删除按钮）' : '可编辑（显示保存 / 删除按钮）') + '　' + pkHint,
        !G_IsNoUpd && hasInfo && !pks.length]);

    /* 第 2 段：行数 / 取数方式 / 当前条件 */
    var kv2 = [];
    kv2.push(['全表行数（当前条件）', hasInfo ? (Number(msCount) + ' 行') : '—']);
    kv2.push(['网格已加载', canvasSheet
        ? (loaded + ' 行' + (gridTotal > loaded
            ? '（滚动条按 ' + gridTotal + ' 行占位，往下滚自动补）' : ''))
        : '网格还没创建（首屏取数未完成或失败）']);
    kv2.push(['每批条数（G_pageSize）', G_pageSize > 0 ? (G_pageSize + ' 行 / 批') : '0 ＝ 一次取全表']);
    kv2.push(['滚动加载（G_scrollLoad）',
        G_scrollLoad ? '开（滚到接近底部自动接下一批）' : '关（只显示第一批）']);
    kv2.push(['未保存的修改', dirty ? (dirty + ' 个格子（点【保存修改】提交）') : '无']);
    kv2.push(['排序（sortStr）', G_sortStr ? G_sortStr : '（不排序）']);
    kv2.push(['筛选条件（筛选行）', (tinfoFilterText() || '（无）') + '　※ % 为通配符，\'\'（两个单引号）表示空值']);
    kv2.push(['父页固定条件（G_FixWhere）', (tinfoFixWhereText() || '（无）') + '　※ 同上']);
    kv2.push(['显示列限制（G_SHOW_COLS）', (G_SHOW_COLS && G_SHOW_COLS.length)
        ? (G_SHOW_COLS.join(', ') + '　（只显示这 ' + G_SHOW_COLS.length + ' 列）')
        : '（没有限制，全部列都显示）']);
    kv2.push(['列数', hasInfo ? ('表 ' + arrTableInfo.length + ' 列 / 画面上 ' + cols.length + ' 列') : '—']);
    kv2.push(['尺寸自适应',
        (G_wrapText ? '自动换行：开' : '自动换行：关')
        + '　列宽自适应：' + (G_autoFitCols ? '装载时算一次' : '不自动')
        + '　手动 / 参数指定过宽度的列：' + Object.keys(G_colWidths).length + ' 列']);

    /* 第 3 段：按钮显示情况（与老页面同款参数控制） */
    var planBtns = [];
    if (G_btnMakeKariPlan) planBtns.push('制作假计划');
    if (G_btnKariPlanToRealPlan) planBtns.push('假计划导入到真计划');
    if (G_Ikkatu_All) planBtns.push('一括➡假计划➡真计划');
    var kv3 = [];
    kv3.push(['计划按钮', planBtns.length ? planBtns.join(' / ') : '（不显示）']);
    kv3.push(['删除全表按钮（G_DelAll_DB_Data_Btn）', G_DelAll_DB_Data_Btn ? '显示' : '（不显示）']);

    /* 列定义：i 是 arrTableInfo 下标，显示顺序 / 宽度按 canvas 当前列算 */
    var colRows = [];
    for (var j = 0; j < arrTableInfo.length; j++) {
        var info = arrTableInfo[j] || {};
        var disp = displayColOfInfo(j);
        var colTitle = (j < TABLE_COLUMNS_NAME.length)
            ? TABLE_COLUMNS_NAME[j]
            : GetColKanjiNameByEn(info.ColumnName);
        colRows.push({
            no: j + 1,
            key: info.ColumnName,
            title: colTitle || '',
            type: info.DataType || '',
            len: (info.DataLength == null ? '' : info.DataLength),
            pk: !!info.IsPrimaryKey,
            nullable: (info.IsNullable == null ? null : !!info.IsNullable),
            readonlyReason: tinfoReadonlyReason(info),
            shown: disp >= 0,
            width: (disp >= 0 && cols[disp]) ? Math.round(cols[disp].width) : 0
        });
    }

    return {
        title: title,
        groups: [
            { name: '这张表（连接 / 权限）', rows: kv1 },
            { name: '行数与取数条件', rows: kv2 },
            { name: '按钮显示', rows: kv3 }
        ],
        cols: colRows
    };
}

/* 概要区：<table class="tinfo_kv">，rows = [键, 值, 是否警示红字] */
function tinfoKvHtml(rows) {
    var html = '<table class="tinfo_kv"><tbody>';
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i] || [];
        html += '<tr><th>' + tinfoEsc(r[0]) + '</th>'
            + '<td' + (r[2] ? ' class="tinfo_warn"' : '') + '>'
            + tinfoEsc(r[1]) + '</td></tr>';
    }
    return html + '</tbody></table>';
}

/* 把当前状态画到面板里（每次打开 / 点【刷新】都重算，不做增量） */
function renderTableInfo() {
    var body = document.getElementById('tableInfoBody');
    if (!body) return;

    var d = collectTableInfo();
    $('#tableInfoTitle').text(d.title);

    var html = '';
    for (var g = 0; g < d.groups.length; g++) {
        html += '<div class="tinfo_sect"><h4>' + tinfoEsc(d.groups[g].name) + '</h4>'
            + tinfoKvHtml(d.groups[g].rows) + '</div>';
    }

    html += '<div class="tinfo_sect"><h4>列定义（' + d.cols.length + ' 列）</h4>';
    if (!d.cols.length) {
        html += '<p class="tinfo_note">还没有列信息：首屏取数未完成或失败（见页头提示 / 控制台）。</p>';
    } else {
        html += '<table class="tinfo_cols"><thead><tr>'
            + '<th>#</th><th>列名</th><th>汉字名</th><th>类型</th><th>长度</th>'
            + '<th>主键</th><th>NULL</th><th>只读</th><th>显示</th><th>当前宽度</th>'
            + '</tr></thead><tbody>';
        for (var i = 0; i < d.cols.length; i++) {
            var c = d.cols[i];
            html += '<tr' + (c.shown ? '' : ' class="tinfo_hide"') + '>'
                + '<td class="tinfo_num">' + c.no + '</td>'
                + '<td>' + tinfoEsc(c.key) + '</td>'
                + '<td>' + tinfoEsc(c.title) + '</td>'
                + '<td>' + tinfoEsc(c.type) + '</td>'
                + '<td class="tinfo_num">' + tinfoEsc(c.len) + '</td>'
                + '<td>' + (c.pk ? '<span class="tinfo_pk">●</span>' : '') + '</td>'
                + '<td>' + (c.nullable === null ? '' : (c.nullable ? '可空' : 'NOT NULL')) + '</td>'
                + '<td>' + tinfoEsc(c.readonlyReason) + '</td>'
                + '<td>' + (c.shown ? '是' : '否') + '</td>'
                + '<td class="tinfo_num">' + (c.width ? (c.width + ' px') : '') + '</td>'
                + '</tr>';
        }
        html += '</tbody></table>';
        html += '<p class="tinfo_note">灰字 = 被 G_SHOW_COLS 过滤、画面上不显示；'
            + '「当前宽度」是拖动 / 自适应之后实际使用的像素宽度。</p>';
    }
    html += '</div>';

    body.innerHTML = html;
}

function openTableInfo() {
    if (!$('#tableInfoMask').length) return;
    renderTableInfo();
    $('#tableInfoMask').show();
    $('#btnTableInfoClose').trigger('focus');
}

function closeTableInfo() {
    $('#tableInfoMask').hide();
}

/* 复制到剪贴板：http 下优先 navigator.clipboard，file:// 或老浏览器退回 textarea + execCommand */
function copyPlainText(text) {
    try {
        var isFile = (location.protocol === 'file:');
        if (!isFile && navigator.clipboard && navigator.clipboard.writeText) {
            // writeText 是异步的，失败也不影响面板本身；静默吞掉 rejection
            navigator.clipboard.writeText(text).then(null, function () { });
            return true;
        }
    } catch (e) { /* 走兜底 */ }

    try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return !!ok;
    } catch (e2) {
        return false;
    }
}

/* 面板内容 → TSV 文本（可直接粘进 Excel / 邮件，也方便贴给开发排查） */
function tinfoCopyText() {
    var d = collectTableInfo();
    var lines = [d.title];

    for (var g = 0; g < d.groups.length; g++) {
        lines.push('');
        lines.push('[' + d.groups[g].name + ']');
        for (var i = 0; i < d.groups[g].rows.length; i++) {
            var r = d.groups[g].rows[i] || [];
            lines.push(r[0] + '\t' + r[1]);
        }
    }

    lines.push('');
    lines.push('[列定义]');
    lines.push('#\t列名\t汉字名\t类型\t长度\t主键\tNULL\t只读\t显示\t当前宽度');
    for (var j = 0; j < d.cols.length; j++) {
        var c = d.cols[j];
        lines.push([
            c.no, c.key, c.title, c.type, c.len,
            c.pk ? 'PK' : '',
            (c.nullable === null ? '' : (c.nullable ? '可空' : 'NOT NULL')),
            c.readonlyReason || '',
            c.shown ? '是' : '否',
            c.width || ''
        ].join('\t'));
    }
    return lines.join('\r\n');
}

/* ------------------------------------------------------------------
 * 页面初始化
 * ------------------------------------------------------------------ */
function bindToolbar() {
    // 没有翻页：只有【重新加载】，按当前筛选/排序从第一行重取
    $('#btnReload').click(function () { reloadAll(); });
    // 滚动条直接拉到最后一行（未加载的行由滚动加载补上）
    $('#btnScrollBottom').click(function () { scrollToBottom(); });

    $('#selpageSize').change(function () {
        var v = parseInt($(this).val(), 10);
        G_pageSize = isNaN(v) ? 500 : v;
        reloadAll();                       // 每批条数变了，重新取第一批
    });

    $('#chkScrollLoad').change(function () {
        G_scrollLoad = !!this.checked;
        if (G_scrollLoad) checkScrollLoad();
    });

    $('#btnClearJouken').click(function () {
        if (canvasSheet) canvasSheet.clearFilters();
        G_sortStr = '';
        $('#hidSort').val('');
        reloadAll();
    });

    $('#btnUpd').click(async function () {
        if (!confirm('真的更新么？')) return;
        ShowLoading();
        try { await UpdateData(false); }
        catch (e) { showSheetError('更新失败', e); }
        finally { HideLoading(); }
    });

    $('#btnDelRow').click(function () { deleteSelectedRows(); });
    $('#btnDelAllRowsThisPage').click(function () { deleteThisBatch(); });
    $('#btnDelAllData').click(function () { deleteAllData(); });
    $('#btnExcel').click(function () { exportExcel(); });
    $('#btnCsv').click(function () { exportCsv(); });
    $('#btnAddEmptyRow').click(function () { addBlankRows(); });

    // 计划三按钮（默认隐藏，父页参数 btnMakeKariPlan / btnKariPlanToRealPlan / G_Ikkatu_All 控制）
    $('#btnMakeKariPlan').click(function () { makeKariPlan(); });
    $('#btnKariPlanToRealPlan').click(function () { kariPlanToRealPlan(); });
    $('#btnIkkatuToRealPlan').click(function () { ikkatuToRealPlan(); });
    $('#btnResetCols').click(function () {
        G_colWidths = {};
        G_autoColWidths = {};                          // 自适应出来的宽度也一起复位
        if (canvasSheet) canvasSheet.resetColumnWidths();
    });

    // 列宽自适应：按表头 + 已加载数据的实际内容重算（用户拖过的列跳过）
    $('#btnAutoFitCols').click(function () {
        if (!canvasSheet) return;
        var n = canvasSheet.autoFitColumns({ skipKeys: Object.keys(G_colWidths) });
        rememberAutoWidths();                          // 记住结果：之后排序 / 重新取数不会被打回默认宽度
        showSheetInfo(n ? ('已按内容调整了 ' + n + ' 列的宽度') : '列宽已经是最合适的，没有改动');
    });

    // 行高自适应：清除手动拖过的高度，全部按内容重算
    $('#btnAutoFitRows').click(function () {
        if (!canvasSheet) return;
        if (!$('#chkAutoWrap').prop('checked')) {
            G_wrapText = true;
            $('#chkAutoWrap').prop('checked', true);
            canvasSheet.setWrapText(true);          // 引擎侧也要打开，否则 autoFitAllRows 没有折行可算
        }
        var n = canvasSheet.autoFitAllRows();
        showSheetInfo('行高已按内容重算（' + n + ' 行需要换行）');
    });

    // 自动换行开关：关掉后一行显示，超出部分用 … 截断，行高回到 28
    $('#chkAutoWrap').change(function () {
        G_wrapText = !!this.checked;
        if (canvasSheet) canvasSheet.setWrapText(G_wrapText);
    });

    // 表基本信息面板（只读）：打开时现场读状态；Esc / 点遮罩 / 【关闭】都能关
    $('#btnTableInfo').click(function () { openTableInfo(); });
    $('#btnTableInfoClose').click(function () { closeTableInfo(); });
    $('#btnTableInfoRefresh').click(function () { renderTableInfo(); });
    // 复制：面板盖着页头，所以成功提示直接写在按钮上（1.2 秒后还原）
    $('#btnTableInfoCopy').click(function () {
        var $btn = $(this);
        if (!copyPlainText(tinfoCopyText())) {
            showSheetError('复制失败：浏览器不允许脚本写剪贴板，请手动选中面板内容再 Ctrl+C');
            return;
        }
        var old = $btn.val();
        $btn.val('已复制 ✓').prop('disabled', true);
        setTimeout(function () { $btn.val(old).prop('disabled', false); }, 1200);
    });
    $('#tableInfoMask').click(function (e) { if (e.target === this) closeTableInfo(); });
    $(document).keydown(function (e) {
        if (e.key === 'Escape' && $('#tableInfoMask').is(':visible')) closeTableInfo();
    });

    $('#btnClose').click(function () { window.close(); });
}

function SheetInit() {
    if (!isDebug) $('#debugDiv').hide();
    // A12 风格：调试信息只进控制台，不写页头
    if (isDebug) logToScreen('CanvasSheetForTable init', { demo: G_demo, table: G_DB_TABLE_NAME });

    var host = document.getElementById('tableName');
    for (var i = 0; i < MainParam.length; i++) {
        var div = document.createElement('div');
        div.className = 'cvs_tab';
        div.setAttribute('idx', i);
        div.setAttribute('id', MainParam[i].G_DB_TABLE_NAME);
        div.setAttribute('tabindex', '-1');
        div.innerText = GetTableKanjiNameByEn(MainParam[i].G_DB_TABLE_NAME);
        host.appendChild(div);

        $(div).click(async function () {
            var idx = Number($(this).attr('idx'));
            ShowLoading();
            try {
                $('.cvs_tab').removeClass('cvs_tab_on');
                $(this).addClass('cvs_tab_on');
                document.title = this.innerText + ' - ILIKETABLE';
                selectTab(idx);
                await reloadAll();
            } catch (e) {
                showSheetError('切换页签失败', e);
            } finally {
                HideLoading();
            }
        });
    }

    bindToolbar();
    $('#chkAutoWrap').prop('checked', G_wrapText);   // 与参数 / 当前引擎状态对齐
    updateWriteButtons();          // 首屏取数失败（网络/权限）时按钮状态也要正确

    setTimeout(function () {
        var $first = $('.cvs_tab').first();
        if ($first.length) $first.click();
    }, 60);
}

/* 真正初始化（只跑一次）：URL/缓存/opener 同步取到参数 → 这里；
 * postMessage 是异步后到 → 也走这里，避免重复绑定事件 */
function bootSheet(param, isDemo) {
    if (G_booted) return;
    G_booted = true;
    G_demo = !!isDemo;
    MainParam = param;
    MainParamInit();
    SheetInit();
}

function startDemoMode(msg) {
    if (G_booted) return;
    if (msg) showSheetInfo(msg);
    bootSheet([{
        DbKey: 'demo',
        G_user_id: 'demo',
        G_DB_TABLE_NAME: 'demo_table',
        G_IsNoUpd: false,
        G_DelAll_DB_Data_Btn: false,
        G_SHOW_COLS: [],
        G_o_columns: {},
        G_FixWhere: [],
        G_scrollLoad: true,
        G_pageSize: 30
    }], true);
}

$(document).ready(function () {
    HAS_SHEET_HOST = !!document.getElementById('canvasSheetHost');
    if (!HAS_SHEET_HOST) return;               // 被别的页面顺带引用时安静退出

    // 先挂 postMessage 监听：父页可能在 iframe onload / window.open 后立刻发参数
    listenMainParamMessage();

    // 页面卸载时释放 canvas / 事件监听
    window.addEventListener('beforeunload', function () {
        if (canvasSheet) { try { canvasSheet.destroy(); } catch (e) { } canvasSheet = null; }
    });

    var param = resolveMainParam();
    if (param && param.length) { bootSheet(param, false); return; }

    // 没参数但 ?wait=1：先等父页 postMessage（跨域 iframe 常见写法），超时再进演示模式
    if (wantWaitMainParam()) {
        var ms = mainParamWaitMs();
        showSheetInfo('等待父页 postMessage 传参…（' + Math.round(ms / 1000) + ' 秒内有效）');
        setTimeout(function () {
            if (G_booted) return;
            startDemoMode('等待父页 postMessage 超时（' + Math.round(ms / 1000) + ' 秒），先进入演示数据模式');
        }, ms);
        return;
    }

    // 完全没有参数：进演示模式，直接看 canvas 的效果（1200 行、每批 30 行）
    startDemoMode('未取到页面参数（URL ?p= / guid / ParentMenuMainParam / postMessage）：当前是演示数据，不对后端取数。');
});








