/* =========================================================================
 * SheetDemoForTable_Menu.js —— 调用页（父页 / 菜单页）脚本
 *
 * 作用：按 SheetDemoForTable.html 的调用契约组装 MainParam，然后
 *   ① 在本页 <iframe> 里预览   ② 或新窗口打开
 *
 * 子页取参顺序（SheetDemoForTable.js 的 resolveMainParam()，在 $(document).ready 里执行）：
 *     sessionStorage[?guid] 有 → 用它
 *     否则 → opener.ParentMenuMainParam（并回写 sessionStorage[guid]）
 * 所以这里两种都准备：预写 sessionStorage[guid] + 设置 ParentMenuMainParam。
 *
 * 连接串不在前端：服务端 WebService_MsSqlserver.asmx 按 DbKey 解析
 *     DbKey = "sapfront_if_cooperation_39"
 *       → Data Source=10.160.200.39; Initial Catalog=sapfront_if_cooperation;
 *         Persist Security Info=True; User ID=sa; Password=***;
 * ========================================================================= */

var CHILD_PAGE = 'SheetDemoForTable.html';

/* 服务端连接键的默认值（换库/换机时改这里，或用页面上的输入框临时改） */
var DEFAULT_DB_KEY = 'sapfront_if_cooperation_39';
var DEFAULT_TABLE = 'm_temp';
var DEFAULT_USER = '999999';
var DEFAULT_PAGE_SIZE = 100;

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
        G_IsNoUpd: true,               // true = 只读；false = 可编辑（出现 删除/更新 按钮）
        G_pageSize: DEFAULT_PAGE_SIZE, // 必须是 0/30/100/200/500/1000/2000
        G_SHOW_COLS: [],               // [] = 显示全部列
        G_o_columns: {},               // 列属性/样式定制 { 列名: { attr:{}, style:{} } }
        G_FixWhere: [],                // 固定条件：[{ name, value }] 或 { name: value } 均可（子页归一化）
        G_DelAll_DB_Data_Btn: false    // 【删除DB所有数据】默认不显示
    };

    for (var key in source) {
        if (Object.prototype.hasOwnProperty.call(source, key)) {
            target[key] = source[key];
        }
    }
    return target;
}

/* 从界面读参数。子页要的是「对象数组」：
 * 它按 MainParam[0].DbKey / MainParam[i].G_DB_TABLE_NAME 取值，
 * 传 JSON.stringify(...) 字符串会直接报错。 */
function readFormParams() {
    var pageSize = parseInt(byId('selPageSize').value, 10);
    if (isNaN(pageSize)) pageSize = DEFAULT_PAGE_SIZE;

    var dbKey = byId('inpDbKey').value.trim() || DEFAULT_DB_KEY;
    var tableName = byId('inpTable').value.trim() || DEFAULT_TABLE;
    var userId = byId('inpUserId').value.trim() || DEFAULT_USER;

    return [GetParam({
        DbKey: dbKey,
        G_user_id: userId,
        G_DB_TABLE_NAME: tableName,
        G_IsNoUpd: byId('selMode').value !== 'rw',
        G_pageSize: pageSize,
        G_DelAll_DB_Data_Btn: byId('chkDelAll').checked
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
    setMsg('已加载：' + p.G_DB_TABLE_NAME
        + '（' + (p.G_IsNoUpd ? '只读' : '可编辑')
        + '，' + p.G_pageSize + ' 行/页）　guid=' + guid);

    watchPreviewResult(guid);
}

/* 子页是异步渲染的（tab 点击有 500ms 延时 + asmx 请求），过几秒回头看一眼
 * iframe 里到底有没有画出数据 —— 同源，可以直接读 contentDocument。
 * 这样“白屏 / 空表”时不用打开控制台就知道是 asmx、DbKey 还是表名的问题。 */
function watchPreviewResult(guid) {
    window.setTimeout(function () {
        if (previewGuid !== guid) return;              // 已被下一次加载取代

        var doc = null;
        try {
            doc = byId('previewFrame').contentDocument;
        } catch (e) {
            return;                                    // 跨域/被禁用时不打扰用户
        }
        if (!doc || !doc.getElementById('sheetTable')) return;

        // 空白行（为了凑满一页）被标了 isBlankRow，只数真正的数据行
        var rows = doc.querySelectorAll('#sheetTable tbody tr:not([isBlankRow])');
        if (rows.length === 0) {
            setMsg('预览区没有数据行：可能是 m_temp 本身为空，或 WebService_MsSqlserver.asmx / '
                + 'DbKey / 表名有问题（guid=' + guid + '）', true);
        } else {
            setMsg('已渲染 ' + rows.length + ' 行数据（guid=' + guid + '）');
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

    setMsg('已清理 ' + removed + ' 条参数缓存（预览区当前已加载的内容不受影响）。');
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
    byId('btnReload').addEventListener('click', loadPreview);
    byId('btnOpen').addEventListener('click', openInNewWindow);
    byId('btnClearCache').addEventListener('click', clearParamCache);

    var textInputs = ['inpDbKey', 'inpTable', 'inpUserId'];
    for (var i = 0; i < textInputs.length; i++) {
        byId(textInputs[i]).addEventListener('keydown', onEnterReload);
    }

    byId('selPageSize').addEventListener('change', loadPreview);
    byId('selMode').addEventListener('change', loadPreview);
    byId('chkDelAll').addEventListener('change', loadPreview);

    // 打开本页就把 m_temp 显示出来
    loadPreview();
});
