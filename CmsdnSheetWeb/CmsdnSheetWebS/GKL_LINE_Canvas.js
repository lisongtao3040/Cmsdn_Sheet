/* ==================================================================
 * GKL_LINE_Canvas.js —— 生产线主数据（m_line）画面的 Canvas 版
 *
 *   原型：GKL_LINE.aspx（CodeFile=GKL_LINE.aspx.cs，Inherits=RW_LINE）
 *         后端逻辑 RW_LINE.aspx.cs / GKL_LINE.aspx.cs 完全一样，只差连接键
 *         （GKL 版 GetConn("GKL_CHK_114")，且 UPDATE 的 WHERE 只按 line_cd 定位）。
 *
 *   原页面做的事（1:1 对照）
 *   ---------------------------------------------------------------
 *     Page_Load → BindMs()：
 *         SELECT * FROM m_line WHERE line_cd = '<URL 的 line_cd>'
 *         → GridView gvMs 绑 13 列；4 个图片列把 varbinary 转成
 *           ImageUrl = "data:image/jpeg;base64," + Convert.ToBase64String(bytes)
 *     btnUpdate_Click → UPDATE m_line SET cj_suu=?, qianTxt=?, [4 张图],
 *         upd_user=?, upd_date=getdate() WHERE line_cd=?
 *         （图片是 FileUpload.HasFiles 才更新，没选就不动 —— 页面上那句
 *           “*图片登录更新的时候，如果不选择图片，那么这个图片项目就不更新”）
 *     btnInsert_Click → INSERT INTO m_line (line_cd, line_name, department_cd,
 *         cj_suu, qianTxt, [4 张图], upd_user, upd_date, ins_user, ins_date)
 *     btnDelete_Click → DELETE FROM m_line WHERE line_cd=?
 *         （原页还带了 line_name / department_cd 两个条件，主键是 line_cd，
 *           多那两个条件只是缩小范围；这里按主键删，语义等价且更安全）
 *     前端交互：$("#tbxqian").dblclick → $("#flqian").click()
 *         → FileReader.readAsDataURL → img.src = result（4 个印章各一套）
 *
 *   本版的差别（都是“换个实现方式”，业务行为不变）
 *   ---------------------------------------------------------------
 *     ① 表格由 Cmsdn_CanvasSheet.js 画在 <canvas> 上（原页是 GridView 的 DOM 表格），
 *        4 个 varbinary 列用引擎新增的 type:'image' 直接画缩略图。
 *     ② 不再有 .aspx.cs：读写全部走 WebService_MsSqlserver 的通用方法
 *        GetTableInfoAndData / UpdRows / InsRows / DelRow。
 *     ③ 打开时把第一行回填到录入行（原 aspx 不回填，录入框一直是空的，
 *        要改什么都得手打一遍 line_cd）。
 *
 *   参数来源（与 CanvasSheetForTable.js 的 resolveMainParam 同一套优先级）
 *   ---------------------------------------------------------------
 *     1) URL ?p= / ?param= / ?mainParam= / ?MainParam=   JSON（可 %编码 或 b64）
 *     2) URL 逐字段 ?DbKey=..&line_cd=..&G_user_id=..
 *     3) sessionStorage[?guid]                —— 老菜单页 OpenDataPage2 的用法
 *     4) window.opener.ParentMenuMainParam    —— 同源弹窗
 *     5) postMessage：兼容两种老协议
 *          · { data: '<MainParam 的 JSON 字符串>' }       ← GKL_CHK_MENU.js 发的就是它
 *          · { type:'CanvasSheetMainParam', param:[...] } ← Canvas 版菜单页的协议
 *     6) 都没有 → 进入“空画面”，录入行可以手工输入后点【登録】
 *
 *   已知风险（服务端不在本工程里，无法静态确认）
 *   ---------------------------------------------------------------
 *     · 读：假定 GetTableInfoAndData 返回的 varbinary 列是 base64 字符串
 *       （Newtonsoft 默认行为）；若是 0x 十六进制或字节数组也能吃，见 toImageSrc()。
 *     · 写：见下面「图片列写库的形态」—— 服务端把 JSON 里的字符串原样做成
 *       SqlParameter（字符串 → nvarchar(max)），而 4 个图片列是 varbinary(max)，
 *       SQL Server 不允许 nvarchar → varbinary 的隐式转换，会直接报：
 *         「不允许从数据类型 nvarchar(max) 到 varbinary(max) 的隐式转换。
 *           请使用 CONVERT 函数来运行此查询。」
 *       这不是前端传的格式不对（base64 / 0x 十六进制都一样），是服务端参数类型的问题，
 *       根治要改服务端（说明文档第 5.3 节有补丁代码）；前端这边做的是
 *       「换形态重试 → 实在不行就只保存业务字段」，并把原因明确告诉用户。
 *
 *   图片列写库的形态（IMG_WRITE_MODE）
 *   ---------------------------------------------------------------
 *     'base64'  纯 base64 字符串      ← 服务端能按 byte[] 传参时用这个
 *     'hex'     '0x89504E47…'         ← 服务端在 SQL 里 CONVERT(varbinary(max), @p, 1) 时用这个
 *     'none'    4 个图片列完全不提交  ← 业务字段先落库，图片保持原值 / NULL
 *     'auto'    依次试 base64 → hex →（弹窗确认后）none
 *   'auto' 会把「已被服务端拒绝」的形态记进 BAD_IMG_MODES，同一次会话里不再重复踩；
 *   降到 'none' 之前一定先 confirm（会直白地说「这 4 张图不写库」），不会静默丢图。
 *   也可以用 URL ?imgMode=base64|hex|none|auto 强制指定。
 * ================================================================== */
(function () {
    'use strict';

    /* ================= 0. 常量 ================= */

    var DEFAULT_ASMX = 'WebService_MsSqlserver.asmx';
    var DEFAULT_DBKEY = 'GKL_CHK_114';       // 照抄 GKL_CHK_MENU.js 的 G_DbKey
    var DEFAULT_USER = '999999';             // 照抄 GKL_CHK_MENU.js 的 G_user_id 默认值
    var TABLE = 'm_line';

    /* 4 个 varbinary 印章列（顺序 = GridView 里的顺序 = 标题行的语义顺序） */
    var IMG_COLS = ['qian', 'queren', 'shencha', 'chengren'];
    var SEAL_LABEL = { qian: '起案', queren: '确认', shencha: '审查', chengren: '承认' };

    /* 图片列写库形态（见文件头「图片列写库的形态」）。
     * 默认 'auto'：先用 base64（服务端按 byte[] 传参时就是它），
     * 服务端报 varbinary 转换错就换 0x 十六进制，再不行问过用户后跳过这 4 列。 */
    var IMG_WRITE_MODE = 'auto';
    var BAD_IMG_MODES = {};       // { base64:true } —— 本次会话里已证实服务端不接受的形态

    /* GridView gvMs 的 13 列。
     *
     * 宽度说明：以 aspx 的 ItemStyle Width 为基准，但**必须为 canvas 表头放宽几列**。
     *   原页的标题行是 HTML <table>，内容放不下时浏览器会自动把 td 撑宽，所以 aspx 里
     *   「部门=30px / CJ_SUU=50px / 起案汉字=50px」这些值在屏幕上其实不是 30/50/50；
     *   canvas 不会自动撑宽（_paintHeader 里是 fitText(label, w-22) 硬截断），
     *   照抄 30px 会把「部门」画成「部…」。所以按「16px 加粗标题 + 左右各 11px 留白」
     *   反推出最小可行宽度。
     *
     *   fixedWidth: true = 就按这个宽度画，不让引擎再按内容自适应 —— 为了和录入行的
     *   td 宽度逐一相等（GKL_LINE_Canvas.html 里那几个 width 必须与本表同步修改）。
     *   合计 100+200+60+84+90+60*4+90+150+90+160 = 1264px
     */
    var COLUMNS = [
        { key: 'line_cd', title: '生产线CD', width: 100, align: 'left', fixedWidth: true },
        { key: 'line_name', title: '生产线名', width: 200, align: 'left', fixedWidth: true },
        { key: 'department_cd', title: '部门', width: 60, align: 'left', fixedWidth: true },
        { key: 'cj_suu', title: 'CJ_SUU', width: 84, align: 'right', fixedWidth: true },
        { key: 'qianTxt', title: '起案汉字', width: 90, align: 'left', fixedWidth: true },
        { key: 'qian', title: '起案', width: 60, type: 'image', readonly: true, sortable: false, fixedWidth: true },
        { key: 'queren', title: '确认', width: 60, type: 'image', readonly: true, sortable: false, fixedWidth: true },
        { key: 'shencha', title: '审查', width: 60, type: 'image', readonly: true, sortable: false, fixedWidth: true },
        { key: 'chengren', title: '承认', width: 60, type: 'image', readonly: true, sortable: false, fixedWidth: true },
        { key: 'upd_user', title: '更新者', width: 90, align: 'left', readonly: true, fixedWidth: true },
        { key: 'upd_date', title: '更新日', width: 150, align: 'left', readonly: true, fixedWidth: true },
        { key: 'ins_user', title: '登录者', width: 90, align: 'left', readonly: true, fixedWidth: true },
        { key: 'ins_date', title: '登录日', width: 160, align: 'left', readonly: true, fixedWidth: true }
    ];

    /* ================= 1. 运行时状态 ================= */

    var ASMX = DEFAULT_ASMX;
    var DbKey = DEFAULT_DBKEY;
    var G_user_id = DEFAULT_USER;
    var G_line_cd = '';           // 画面参数里的“生产线”（banner 上显示的那个）
    var QueryLineCd = '';         // 从 URL ?line_cd= 来的（原页 Request.QueryString["line_cd"]）
    var MainParam = null;         // 原始参数数组（调试用）

    var canvasSheet = null;       // CanvasSheet 实例
    var ROWS = [];                // 服务端返回的原始行（Table1）
    var CUR_ROW = null;           // 当前显示 / 正在编辑的那一行
    var ORIG_IMG = {};            // { line_cd: { qian:'纯base64', ... } } 写回时用
    var PENDING_IMG = {};         // 本次新选的图 { qian:'dataURL', ... }（空 = 这列不动）
    var BUSY = false;

    /* ================= 2. 小工具 ================= */

    function el(id) { return document.getElementById(id); }

    function toText(v) {
        if (v === null || v === undefined) return '';
        return String(v);
    }

    function setMsg(s, kind) {
        var m = el('msg');
        if (!m) return;
        m.textContent = s || '';
        m.className = 'banner_msg' + (kind ? ' is_' + kind : '');
        if (s) console.log('[GKL_LINE] ' + s);
    }

    function showErr(where, e) {
        var m = (e && (e.message || e.toString())) || '未知错误';
        setMsg(where + '失败：' + m, 'err');
        console.error('[GKL_LINE] ' + where + ' 失败：', e);
    }

    /* ---- base64 / 二进制互转 ---- */

    /* 分块 btoa：块长必须是 3 的倍数，否则每块各自补 '=' 拼起来就错位了 */
    var B64_CHUNK = 32766;
    function b64FromBinary(bin) {
        if (bin.length <= B64_CHUNK) return btoa(bin);
        var out = [];
        for (var i = 0; i < bin.length; i += B64_CHUNK) {
            out.push(btoa(bin.substring(i, i + B64_CHUNK)));
        }
        return out.join('');
    }

    function hexToB64(hex) {
        var bin = '';
        for (var i = 0; i + 1 < hex.length; i += 2) {
            bin += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
        }
        return b64FromBinary(bin);
    }

    /* 纯 base64 → '0x…' 十六进制
     *   服务端若把参数声明成 nvarchar，SQL 里 CONVERT(varbinary(max), @p, 1) 认的是
     *   「带 0x 前缀的十六进制串」（style 1）；不写 SQL 转换时它就是一段普通文本，
     *   一样会被 nvarchar → varbinary 挡住，所以这只是「换形态试试」。 */
    function b64ToHex(b64) {
        var bin;
        try {
            bin = window.atob(b64);
        } catch (e) {
            /* 不是合法 base64：宁可这一列不提交，也不要让整个写库流程抛错（会把按钮卡在禁用态） */
            console.warn('[GKL_LINE] 图片数据不是合法 base64，这一列按「没有图」处理：'
                + String(b64).slice(0, 32) + '…');
            return '';
        }
        var hex = '';
        for (var i = 0; i < bin.length; i++) {
            var h = bin.charCodeAt(i).toString(16);
            hex += (h.length < 2 ? '0' + h : h);
        }
        return '0x' + hex.toUpperCase();
    }

    function byteArrToB64(arr) {
        var bin = '';
        for (var i = 0; i < arr.length; i++) {
            bin += String.fromCharCode(arr[i] & 0xFF);
        }
        return b64FromBinary(bin);
    }

    /* 服务端 varbinary 回来可能是四种形状，统一成 <img src> 能吃的：
     *   ① 'data:image/jpeg;base64,/9j/...'   （已经带头的）
     *   ② '/9j/4AAQSkZJRg...'                （Newtonsoft 默认：byte[] → base64 字符串）
     *   ③ '0x89504E47...'                    （有人手工转成十六进制）
     *   ④ '[137,80,78,71,...]'               （byte[] 被序列化成数字数组）
     * 都不是就返回 ''（当作没有图）。 */
    function toImageSrc(v) {
        if (v === null || v === undefined || typeof v === 'object') return '';
        var s = String(v).trim();
        if (!s) return '';
        if (/^data:image\//i.test(s)) return s;
        if (/^0x[0-9A-Fa-f]+$/.test(s)) return 'data:image/jpeg;base64,' + hexToB64(s.slice(2));
        if (s.charAt(0) === '[') {
            try {
                var arr = JSON.parse(s);
                if (Array.isArray(arr) && arr.length) {
                    return 'data:image/jpeg;base64,' + byteArrToB64(arr);
                }
            } catch (e) { }
            return '';
        }
        return 'data:image/jpeg;base64,' + s;
    }

    /* dataURL → 纯 base64（写库用：服务端期望的是 byte[] / 裸 base64，不要 data: 头） */
    function stripDataUrl(s) {
        if (!s) return '';
        var i = s.indexOf(',');
        return (s.slice(0, 5) === 'data:' && i >= 0) ? s.slice(i + 1) : s;
    }

    /* 写库前的「图片值」编码：入参可以是 dataURL / 纯 base64 / '0x…'，
     * 统一成 mode 指定的形态；空图返回 ''（调用方据此决定要不要提交这一列）。
     *   mode='base64' → 纯 base64
     *   mode='hex'    → '0x89504E47…'
     *   mode='none'   → ''（调用方不应调用，保险起见只返回 ''） */
    function encodeImgValue(v, mode) {
        var s = String(v === null || v === undefined ? '' : v).replace(/^\s+|\s+$/g, '');
        if (!s) return '';
        if (mode === 'none') return '';
        /* 已经是十六进制（'0x…'）：base64 形态要反过来转一次 */
        if (/^0x[0-9A-Fa-f]*$/.test(s)) {
            var hexBody = s.slice(2);
            if (!hexBody) return '';
            return mode === 'hex' ? '0x' + hexBody.toUpperCase() : hexToB64(hexBody);
        }
        var b64 = stripDataUrl(s);
        if (!b64) return '';
        return mode === 'hex' ? b64ToHex(b64) : b64;
    }

    function readFileAsDataURL(file) {
        return new Promise(function (resolve, reject) {
            var r = new FileReader();
            r.onload = function (e) { resolve(e.target.result); };
            r.onerror = function () { reject(new Error('图片读取失败')); };
            r.readAsDataURL(file);
        });
    }

    /* 把控件锁住 / 放开（请求进行中不许重复点） */
    function setBusy(on, msg) {
        BUSY = !!on;
        var ids = ['btnUpdate', 'btnInsert', 'btnDelete'];
        for (var i = 0; i < ids.length; i++) {
            if (el(ids[i])) el(ids[i]).disabled = !!on;
        }
        if (on && msg) setMsg(msg);
    }

    function fillBanner() {
        if (el('tbxUserId')) el('tbxUserId').value = G_user_id;
        if (el('tbxLineCd')) el('tbxLineCd').value = G_line_cd;
    }

    /* 把 MainParam[0] 里的东西吃进来（字段名照抄 GKL_LINE.js 的 MainParamInit） */
    function applyMainParam(arr, from) {
        if (!Array.isArray(arr) || !arr.length) return false;
        MainParam = arr;
        var p = arr[0] || {};
        if (p.DbKey) DbKey = toText(p.DbKey);
        if (p.G_user_id !== undefined && toText(p.G_user_id) !== '') {
            G_user_id = toText(p.G_user_id);
        }
        var lc = toText(p.G_line_cd || p.line_cd || '');
        if (lc) G_line_cd = lc;
        fillBanner();
        console.log('[GKL_LINE] 参数来源=' + (from || '?')
            + '，DbKey=' + DbKey + '，G_user_id=' + G_user_id + '，line_cd=' + G_line_cd);
        return true;
    }

    /* ---- postMessage：两种老协议都认 ----
     *   ① GKL_CHK_MENU.js 的 OpenDataPage2：postMessage({ data: '<MainParam 的 JSON 字符串>' })
     *   ② Canvas 版菜单页：              postMessage({ type:'CanvasSheetMainParam', param:[...] })
     * 页面已初始化后再收到，就按新参数重查（不再“忽略后到的消息”，这里只有一张表，重查很便宜）。 */
    var MSG_TYPE = 'CanvasSheetMainParam';

    function paramArrFromMessage(d) {
        if (!d) return null;
        if (Array.isArray(d)) return d.length ? d : null;
        if (typeof d !== 'object') return null;

        if (d.data !== undefined) {
            if (Array.isArray(d.data)) return d.data.length ? d.data : null;
            var fromData = tryParseParamJson(typeof d.data === 'string' ? d.data : JSON.stringify(d.data));
            if (fromData) return fromData;
        }
        var cand = d.param || d.MainParam || d.mainParam;
        if (Array.isArray(cand) && cand.length) return cand;
        return null;
    }

    function listenMainParamMessage() {
        window.addEventListener('message', function (ev) {
            var arr = null;
            try { arr = paramArrFromMessage(ev.data); }
            catch (e) {
                console.warn('[GKL_LINE] postMessage 内容无法解析：', ev.data);
                return;
            }
            if (!arr) return;
            applyMainParam(arr, 'postMessage');
            loadAndRender('收到父页 postMessage');
        }, false);
    }

    /* ================= 5. 取数 / 建行 / Canvas 网格 ================= */

    function sheetHost() { return el('canvasSheetHost'); }

    /* 取 m_line（原页 BindMs：SELECT * FROM m_line WHERE line_cd = '<line_cd>'） */
    function fetchRows() {
        var where = [];
        if (QueryLineCd) where.push(['line_cd', QueryLineCd]);

        return callAsmx('GetTableInfoAndData', {
            DbKey: DbKey,
            tableName: TABLE,
            pageNumber: 1,
            pageSize: 200,
            whereObjs: where,
            sortStr: ''
        }).then(function (rtv) {
            if (rtv === null || rtv === undefined) throw new Error('服务端没有返回数据');
            if (typeof rtv === 'string') throw new Error('服务端返回：' + rtv.slice(0, 300));
            if (!rtv.Table1) throw new Error('返回里没有 Table1（DbKey / 表名 / 参数是否写错？）');
            var data = Array.isArray(rtv.Table1) ? rtv.Table1 : [];

            /* whereObjs 在服务端可能是 LIKE 语义，原页是 line_cd = '...' 精确匹配。
               这里再精确过滤一次，保证只显示原页那一条。 */
            if (QueryLineCd) {
                data = data.filter(function (r) {
                    return toText(r && r.line_cd) === QueryLineCd;
                });
            }
            return data;
        });
    }

    /* 服务端一行 → 引擎的 { data, old, img }
     *   图片列：data 里只放 '[图]' / ''（短文本），真地址放 img[列key]，
     *   纯 base64 另存 orig[列key]（写回时用，不能把 data 里的 '[图]' 写进库）。 */
    function toSheetRow(raw) {
        var data = {}, img = {}, orig = {};
        for (var k in raw) {
            if (!Object.prototype.hasOwnProperty.call(raw, k)) continue;
            if (IMG_COLS.indexOf(k) >= 0) {
                var s = toImageSrc(raw[k]);
                img[k] = s;
                /* orig 统一存「纯 base64」：0x 十六进制 / 字节数组 / 带 data: 头的
                   在这里都被规范化，写回 UpdRows 时服务端拿到的永远是同一种形态 */
                orig[k] = s ? stripDataUrl(s) : '';
                data[k] = s ? '[图]' : '';
            } else {
                data[k] = raw[k];
            }
        }
        return { data: data, old: Object.assign({}, data), img: img, orig: orig };
    }

    function ensureSheet() {
        var host = sheetHost();
        if (!host) return null;
        if (canvasSheet) return canvasSheet;

        canvasSheet = new CanvasSheet({
            container: host,
            columns: COLUMNS,
            rowHeight: 40,          // 原页 <img width="40"> 把 GridView 行撑到 ~44px，这里 40 让印章接近原尺寸
            headerHeight: 30,       // 原页标题行 .ms_input tr { height: 30px }
            headerFontSize: 16,     // 原页标题行 font-size: 16px（引擎默认跟随 fontSize，这里单独放大）
            fontSize: 12,           // 原页 tmp.css .jq_ms td { font-size: 12px }
            showRowIndex: false,    // 原页 GridView 没有行号列
            showFilterRow: false,   // 原页没有筛选行
            editable: false,        // 原页的编辑入口是上面的录入行，网格只读
            wrapText: false,
            autoRowHeight: false,
            emptyText: '没有数据（请确认生产线CD）',
            imageFit: 'contain',
            /* 表头 / 网格线照原页：
             *   标题行 → aspx inline style「background-color: #82a5ca; text-align: center;
             *            font-weight: bolder; font-size: 16px」+ 未指定字色（黑）
             *   网格线 → GridView BorderColor="black" + tmp.css .jq_ms td { border: 1px solid #000 }
             * 表头由 _paintHeader 画在 canvas 上（和数据行共用 _colOffsets，列宽天然对齐） */
            theme: {
                headerBg: '#82a5ca',
                headerText: '#111',
                headerActiveBg: '#6f94bd',   // 点过排序的列：同色系压暗一档
                headerActiveText: '#000',
                headerBorder: '#000',
                gridColor: '#000',
                text: '#111'
            },
            onImageDblClick: onSheetImageDblClick,
            onSort: function (key, dir) {
                setMsg('画面里只有一条记录，排序对显示没有影响（' + key + ' ' + dir + '）');
            }
        });
        return canvasSheet;
    }

    function renderRows(list) {
        if (!ensureSheet()) return;
        var sheetRows = [];
        for (var i = 0; i < list.length; i++) {
            var sr = toSheetRow(list[i]);
            if (list[i] && list[i].line_cd !== undefined && list[i].line_cd !== null) {
                ORIG_IMG[toText(list[i].line_cd)] = sr.orig;
            }
            sheetRows.push(sr);
        }
        canvasSheet.setColumns(COLUMNS);
        canvasSheet.setRows(sheetRows);
        canvasSheet.setTotalRows(sheetRows.length);
        canvasSheet.resize();
    }

    /* 取数 → 画网格 → 回填录入行 */
    function loadAndRender(msg) {
        if (BUSY) return Promise.resolve();
        setBusy(true, (msg ? msg + '，' : '') + '正在读取 ' + TABLE + '…');
        return fetchRows().then(function (list) {
            ROWS = list;
            renderRows(list);
            if (list.length) {
                fillEntry(list[0]);
                setMsg('读取完了：' + list.length + ' 条（line_cd=' + QueryLineCd + '）', 'ok');
            } else {
                clearEntry();
                setMsg(QueryLineCd
                    ? '没有找到 line_cd = ' + QueryLineCd + ' 的记录；可以直接输入内容后点【登録】新建。'
                    : 'URL 没带 line_cd，画面为空；手工输入生产线CD 后点【登録】新建。');
            }
        }).catch(function (e) {
            showErr('读取', e);
            ROWS = [];
            renderRows([]);
        }).then(function () {
            setBusy(false);
        });
    }

    /* ================= 6. 录入行（对应 aspx 的 tbx* 控件） ================= */

    var ENTRY_FIELDS = [
        { id: 'tbxline_cd', key: 'line_cd' },
        { id: 'tbxline_name', key: 'line_name' },
        { id: 'tbxdepartment_cd', key: 'department_cd' },
        { id: 'tbxcj_suu', key: 'cj_suu' },
        { id: 'tbxqianTxt', key: 'qianTxt' }
    ];

    function fillEntry(row) {
        CUR_ROW = row || null;
        for (var i = 0; i < ENTRY_FIELDS.length; i++) {
            var f = ENTRY_FIELDS[i];
            if (el(f.id)) el(f.id).value = toText(row ? row[f.key] : '');
        }
        /* 印章先用服务端回来的图（原页 BindMs 把 varbinary 转成 dataURL 塞 ImageUrl） */
        PENDING_IMG = {};                 // 换了一行，之前选过的图作废
        for (var j = 0; j < IMG_COLS.length; j++) {
            var k = IMG_COLS[j];
            drawSeal(k, row ? toImageSrc(row[k]) : '');
        }
    }

    function clearEntry() { fillEntry(null); }

    /* 录入行 → 待写库的对象（原页 btnUpdate_Click / btnInsert_Click 读的就是这些控件） */
    function readEntry() {
        var o = {};
        for (var i = 0; i < ENTRY_FIELDS.length; i++) {
            var f = ENTRY_FIELDS[i];
            o[f.key] = el(f.id) ? toText(el(f.id).value) : '';
        }
        /* cj_suu 在原页是直接拼进 SQL 的数值（"cj_suu = " + Text），空值交 null */
        if (o.cj_suu === '') o.cj_suu = null;
        return o;
    }

    /* ---- 印章画布 ---- */

    function sealCanvas(key) { return el('cvseal_' + key); }

    /* 把图等比画到 40×40（CSS 显示 40px，内部 80×80，高分屏不糊） */
    function drawSeal(key, src) {
        var cv = sealCanvas(key);
        if (!cv) return;
        var ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (!src) return;
        var img = new Image();
        img.onload = function () {
            var s = Math.min(cv.width / img.naturalWidth, cv.height / img.naturalHeight, 1);
            var w = img.naturalWidth * s, h = img.naturalHeight * s;
            ctx.clearRect(0, 0, cv.width, cv.height);
            ctx.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
        };
        img.onerror = function () {
            console.warn('[GKL_LINE] 印章图片无法解析（可能不是图片数据）：' + key);
        };
        img.src = src;
    }

    /* 双击画布 → 打开选图 → 读成 dataURL → 画到画布上，并记进 PENDING_IMG
     * 原页：$("#tbxqian").dblclick(function () { $("#flqian").click(); })
     *       FileReader.readAsDataURL → img.src = e.target.result */
    function bindSeal() {
        for (var i = 0; i < IMG_COLS.length; i++) {
            (function (key) {
                var cv = sealCanvas(key);
                var fl = el('fl' + key);
                if (!cv || !fl) return;

                cv.addEventListener('dblclick', function () { fl.click(); }, false);

                fl.addEventListener('change', function () {
                    var f = fl.files && fl.files[0];
                    if (!f) return;
                    readFileAsDataURL(f).then(function (url) {
                        PENDING_IMG[key] = url;
                        drawSeal(key, url);
                        setMsg('已选择【' + (SEAL_LABEL[key] || key) + '】印章：' + f.name
                            + '（点【更新】才写库）', 'ok');
                    }).catch(function (e) {
                        showErr('读取图片', e);
                    }).then(function () {
                        fl.value = '';        // 允许重复选同一个文件
                    });
                }, false);
            })(IMG_COLS[i]);
        }
    }

    /* ================= 7. 更新 / 登録 / 削除 ================= */

    /* 原页 btnUpdate_Click 的 SET 子句：cj_suu / qianTxt / 4 张图（选了的才改）/ upd_*，
     * 这里改成「整行 value + 覆盖那几列」——UpdRows 的 value 要整行，
     * 否则 ins_user / ins_date 这些没显示的列会被写空（见调用说明第 6 节）。 */
    function buildUpdValue(entry, mode) {
        var old = CUR_ROW || {};
        var v = Object.assign({}, old);          // 整行原值打底
        v.line_cd = entry.line_cd;
        v.line_name = entry.line_name;
        v.department_cd = entry.department_cd;
        v.cj_suu = entry.cj_suu;
        v.qianTxt = entry.qianTxt;

        /* 图片：选了新图 → 新图；没选 → 保持库里的原值
         *   （对应原页那句“不选择图片，那么这个图片项目就不更新”）
         * mode='none' → 这 4 列整个不提交（服务端写不进 varbinary 时的保底） */
        var orig = ORIG_IMG[toText(entry.line_cd)] || {};
        for (var i = 0; i < IMG_COLS.length; i++) {
            var k = IMG_COLS[i];
            if (mode === 'none') { delete v[k]; continue; }
            var val = '';
            if (PENDING_IMG[k]) val = PENDING_IMG[k];        // dataURL
            else if (orig[k]) val = orig[k];                 // 纯 base64
            val = encodeImgValue(val, mode);
            if (val) v[k] = val;
            else delete v[k];        // 没有可用的图 → 这一列不提交（别把 '[图]' 之类的占位符写进库）
        }
        return v;
    }

    /* 原页 btnInsert_Click 的 INSERT：(line_cd, line_name, department_cd, cj_suu, qianTxt, 图…)
     *   upd_user / upd_date / ins_user / ins_date 由服务端 InsRows 自动写（取登录者 / getdate()） */
    function buildInsRow(entry, mode) {
        var v = {
            line_cd: entry.line_cd,
            line_name: entry.line_name,
            department_cd: entry.department_cd,
            cj_suu: entry.cj_suu,
            qianTxt: entry.qianTxt
        };
        if (mode === 'none') return v;        // 只写业务字段
        for (var i = 0; i < IMG_COLS.length; i++) {
            var k = IMG_COLS[i];
            var val = encodeImgValue(PENDING_IMG[k], mode);
            if (val) v[k] = val;
        }
        return v;
    }

    /* ================= 7.1 写库入口（图片列形态自动降级） ================= */

    var MODE_LABEL = { base64: 'base64 字符串', hex: '0x 十六进制', none: '不写图片列' };

    /* 这次提交里有没有图片要写（没有就不用换形态重试） */
    function payloadHasImg(payload) {
        var list = (payload && (payload.insData || payload.updData)) || [];
        for (var i = 0; i < list.length; i++) {
            var v = list[i] && (list[i].value || list[i]);
            if (!v) continue;
            for (var j = 0; j < IMG_COLS.length; j++) {
                var x = v[IMG_COLS[j]];
                if (x !== undefined && x !== null && String(x) !== '') return true;
            }
        }
        return false;
    }

    /* 服务端错误串是不是「图片列类型转换不了」这一类（决定要不要换形态重试） */
    function isBinaryWriteError(text) {
        var s = String(text === null || text === undefined ? '' : text);
        if (!s) return false;
        if (s.indexOf('NG') !== 0 && !/^\s*NG/i.test(s)) return false;
        return /varbinary|binary|image|隐式转换|转换|convert|base64|hex|十六进制/i.test(s);
    }

    function shortErrText(e) {
        var s = (e && (e.serverText || e.message)) || String(e === undefined ? '' : e);
        s = s.replace(/^NG[:\s]*/i, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
        return s.length > 300 ? s.slice(0, 300) + ' …' : s;
    }

    function imgModesToTry() {
        if (IMG_WRITE_MODE !== 'auto') return [IMG_WRITE_MODE];
        var order = ['base64', 'hex', 'none'];
        var out = [];
        for (var i = 0; i < order.length; i++) {
            if (!BAD_IMG_MODES[order[i]]) out.push(order[i]);
        }
        return out.length ? out : ['none'];
    }

    /* 统一写库：makePayload(mode) 生成 InsRows / UpdRows 的参数
     *   · 服务端报 varbinary 转换错 → 记下该形态（BAD_IMG_MODES），换下一种再试
     *   · 降到 none（不写 4 张图）之前 confirm 一次，绝不静默丢图
     *   成功 resolve { rtv, mode }；失败 reject 最后一个错误（服务端原文在 e.serverText） */
    function writeWithImgFallback(method, makePayload, where) {
        var modes = imgModesToTry();
        /* 用 base64 形态探一下「这次到底有没有图要写」——
         * 不能拿 modes[0] 探：mode 可能已经是 none，那永远探不到图，
         * 会在第二次点击时静默跳过印章图（连 confirm 都不弹）。 */
        var withImg = payloadHasImg(makePayload('base64'));
        if (!withImg) modes = [modes[0]];
        var idx = 0;
        var lastErr = null;
        var askedSkip = false;

        function next() {
            if (idx >= modes.length) return Promise.reject(lastErr || new Error(where + '失败'));
            var mode = modes[idx++];

            if (mode === 'none' && withImg && !askedSkip) {
                askedSkip = true;
                var goOn = window.confirm(
                    where + '失败：4 个印章列（qian / queren / shencha / chengren）写不进数据库的 varbinary(max)。\n'
                    + '数据库原文：' + shortErrText(lastErr) + '\n\n'
                    + '原因：服务端 WebService_MsSqlserver 把这 4 列的值当 nvarchar 参数传给了\n'
                    + 'varbinary(max) 列，SQL Server 不做这种隐式转换（前端传 base64 还是 0x 都一样）。\n\n'
                    + '继续的话：【这 4 张印章图不写库】，只保存生产线CD / 名称 / 部门 / CJ_SUU / 起案汉字。\n'
                    + (where === '更新'
                        ? '⚠ 服务端 UpdRows 是「先 DELETE 再 INSERT」，所以库里原有的印章图会被清空（变成 NULL）。\n'
                        : '')
                    + '\n（根治办法：让服务端按 byte[] 传参，见 GKL_LINE_Canvas_说明.md 第 5.3 节）\n\n'
                    + '继续么？');
                if (!goOn) return Promise.reject(lastErr || new Error(where + '已取消'));
            }

            console.log('[GKL_LINE] ' + where + '：图片列形态 = ' + mode
                + (withImg ? '' : '（本次没有图片要写）'));

            return callAsmx(method, makePayload(mode)).then(function (rtv) {
                if (typeof rtv === 'string' && rtv.indexOf('NG') === 0) {
                    var err = new Error('服务端返回 ' + rtv);
                    err.serverText = rtv;
                    throw err;
                }
                if (mode !== modes[0]) {
                    setMsg(where + '完了（图片列改用「' + (MODE_LABEL[mode] || mode) + '」提交）', 'warn');
                }
                return { rtv: rtv, mode: mode };
            }).catch(function (e) {
                lastErr = e;
                var text = (e && (e.serverText || e.message)) || '';
                if (!isBinaryWriteError(text) || mode === 'none') return Promise.reject(e);
                BAD_IMG_MODES[mode] = true;
                console.warn('[GKL_LINE] ' + where + '：图片列形态「' + mode
                    + '」服务端不接受，换下一种再试。服务端原文：' + text);
                return next();
            });
        }
        return next();
    }

    function onUpdate() {
        if (BUSY) return;
        var entry = readEntry();
        if (!entry.line_cd) { setMsg('生产线CD 不能为空', 'err'); el('tbxline_cd').focus(); return; }
        if (!CUR_ROW) { setMsg('画面上没有这条记录，请先【登録】新建', 'err'); return; }

        var keyLineCd = toText(CUR_ROW.line_cd);
        if (entry.line_cd !== keyLineCd) {
            if (!confirm('生产线CD 从「' + keyLineCd + '」改成了「' + entry.line_cd + '」。\n'
                + '记录按【原生产线CD】定位，主键本身不会被改。要继续么？')) return;
        }
        if (!confirm('更新 line_cd = ' + keyLineCd + ' 的记录？')) return;

        setBusy(true, '正在更新…');
        writeWithImgFallback('UpdRows', function (mode) {
            return {
                user_id: G_user_id,
                DbKey: DbKey,
                tableName: TABLE,
                updData: [{ key: { line_cd: keyLineCd }, value: buildUpdValue(entry, mode) }]
            };
        }, '更新').then(function (res) {
            setBusy(false);
            return loadAndRender(res.mode === 'none'
                ? '更新完了（4 张印章图没有写库，业务字段已保存）'
                : '更新完了（line_cd = ' + keyLineCd + '）'
            ).then(function () {
                /* loadAndRender 最后会把横幅改成「读取完了」，这里再补一句最终结果 */
                if (res.mode === 'none') {
                    setMsg('更新完了：4 张印章图没有写库（服务端写不进 varbinary），业务字段已保存', 'warn');
                } else if (res.mode === 'hex') {
                    setMsg('更新完了：印章图按「0x 十六进制」提交的', 'warn');
                }
            });
        }).catch(function (e) {
            showErr('更新', e);
            setBusy(false);
        });
    }

    function onInsert() {
        if (BUSY) return;
        var entry = readEntry();
        if (!entry.line_cd) { setMsg('生产品CD 不能为空', 'err'); el('tbxline_cd').focus(); return; }
        if (!confirm('新建 line_cd = ' + entry.line_cd + ' 的记录？')) return;

        setBusy(true, '正在登録…');
        writeWithImgFallback('InsRows', function (mode) {
            return {
                user_id: G_user_id,
                DbKey: DbKey,
                tableName: TABLE,
                insData: [buildInsRow(entry, mode)]
            };
        }, '登録').then(function (res) {
            QueryLineCd = entry.line_cd;          // 登録成功后就把画面切到这条
            setBusy(false);
            return loadAndRender(res.mode === 'none'
                ? '登録完了（4 张印章图没有写库，业务字段已保存）'
                : '登録完了（line_cd = ' + entry.line_cd + '）'
            ).then(function () {
                /* loadAndRender 最后会把横幅改成「读取完了」，这里再补一句最终结果 */
                if (res.mode === 'none') {
                    setMsg('登録完了：4 张印章图没有写库（服务端写不进 varbinary），业务字段已保存。'
                        + '要登图请先按说明 5.3 改服务端，或用原 GKL_LINE.aspx', 'warn');
                } else if (res.mode === 'hex') {
                    setMsg('登録完了：印章图按「0x 十六进制」提交的', 'warn');
                }
            });
        }).catch(function (e) {
            showErr('登録', e);
            setBusy(false);
        });
    }

    function onDelete() {
        if (BUSY) return;
        if (!CUR_ROW) { setMsg('画面上没有可删除的记录', 'err'); return; }
        var keyLineCd = toText(CUR_ROW.line_cd);
        if (!keyLineCd) { setMsg('生产线CD 为空，无法删除', 'err'); return; }
        if (!confirm('真的要删除 line_cd = ' + keyLineCd + ' 的记录么？')) return;

        setBusy(true, '正在删除…');
        callAsmx('DelRow', {
            DbKey: DbKey,
            tableName: TABLE,
            keyObj: { line_cd: keyLineCd }
        }).then(function (rtv) {
            if (typeof rtv === 'string' && rtv.indexOf('NG') === 0) {
                throw new Error('服务端返回 ' + rtv);
            }
            setBusy(false);
            return loadAndRender('削除完了（line_cd = ' + keyLineCd + '）');
        }).catch(function (e) {
            showErr('删除', e);
            setBusy(false);
        });
    }

    function bindButtons() {
        if (el('btnUpdate')) el('btnUpdate').addEventListener('click', onUpdate, false);
        if (el('btnInsert')) el('btnInsert').addEventListener('click', onInsert, false);
        if (el('btnDelete')) el('btnDelete').addEventListener('click', onDelete, false);
    }

    /* ================= 8. 网格里双击图片列 → 放大预览 ================= */

    function onSheetImageDblClick(row, col, colDef) {
        var r = canvasSheet ? canvasSheet.rows[row] : null;
        var src = (r && r.img) ? r.img[colDef.key] : '';
        if (!src) { setMsg('这一格没有【' + colDef.title + '】图片'); return; }
        showPreview(colDef.title + '（第 ' + (row + 1) + ' 行）', src);
    }

    function showPreview(title, src) {
        var mask = el('imgPreviewMask');
        var cv = el('imgPreviewCanvas');
        if (!mask || !cv) return;
        var ctx = cv.getContext('2d');
        var img = new Image();
        img.onload = function () {
            var maxW = Math.min(window.innerWidth * 0.8, 800);
            var maxH = Math.min(window.innerHeight * 0.7, 600);
            var s = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
            cv.width = Math.max(1, Math.round(img.naturalWidth * s));
            cv.height = Math.max(1, Math.round(img.naturalHeight * s));
            ctx.clearRect(0, 0, cv.width, cv.height);
            ctx.drawImage(img, 0, 0, cv.width, cv.height);
            if (el('imgPreviewTitle')) el('imgPreviewTitle').textContent = title;
            mask.classList.add('is_open');
        };
        img.onerror = function () {
            setMsg('这张图无法解析（数据可能不是图片）', 'err');
        };
        img.src = src;
    }

    function closePreview() {
        var mask = el('imgPreviewMask');
        if (mask) mask.classList.remove('is_open');
    }

    function bindPreview() {
        if (el('imgPreviewClose')) {
            el('imgPreviewClose').addEventListener('click', closePreview, false);
        }
        var mask = el('imgPreviewMask');
        if (mask) {
            mask.addEventListener('click', function (e) {
                if (e.target === mask) closePreview();      // 点遮罩空白处关闭
            }, false);
        }
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closePreview();
        }, false);
    }

    /* ================= 9. 初始化 ================= */

    function init() {
        var qs = qsAll();

        var asmx = qsPick(qs, ['asmx', 'ASMX', 'asmxBase']);
        if (asmx) ASMX = asmx;

        /* 图片列写库形态：?imgMode=base64|hex|none|auto（不写就用默认的 auto） */
        var imgMode = toText(qsPick(qs, ['imgMode', 'img_mode'])).toLowerCase();
        if (imgMode === 'base64' || imgMode === 'hex' || imgMode === 'none' || imgMode === 'auto') {
            IMG_WRITE_MODE = imgMode;
        }

        /* 原页 BindMs 用的是 Request.QueryString["line_cd"] —— URL 的值优先 */
        QueryLineCd = toText(qsPick(qs, ['line_cd', 'lineCd']));

        var arr = resolveMainParam();
        if (arr) applyMainParam(arr, 'URL / sessionStorage / opener');
        else fillBanner();

        if (!QueryLineCd) QueryLineCd = G_line_cd;
        fillBanner();

        bindSeal();
        bindButtons();
        bindPreview();
        ensureSheet();
        listenMainParamMessage();

        window.addEventListener('resize', function () {
            if (canvasSheet) canvasSheet.resize();
        }, false);

        console.log('[GKL_LINE] 启动：ASMX=' + ASMX + '，DbKey=' + DbKey
            + '，line_cd=' + QueryLineCd + '，user=' + G_user_id
            + '，imgMode=' + IMG_WRITE_MODE
            + '；postMessage 已监听（type=' + MSG_TYPE + '，同时兼容 { data: ... } 老协议）');

        loadAndRender();
    }

    /* 启动代码统一放在文件末尾：
     *   后面的 callAsmx / qsAll / resolveMainParam 等虽然也是函数声明（会提升），
     *   但 ASMX / DbKey 这些 【var 赋值】是按顺序执行的，
     *   所以 init() 必须等到所有赋值都跑完再调用。 */






    /* ================= 3. 后端调用（WebService_MsSqlserver.asmx） =================
     *   注：本节与第 4 节（参数解析）的代码在文件里排在 init() 之后 ——
     *   都是函数声明（会提升），而 ASMX / DbKey 这些 var 赋值在文件顶部早已执行完，
     *   启动入口统一放在整个文件的最末尾，所以调用顺序没问题。 */

    /* POST <asmx>/<method>，Content-Type: application/json（与 Cmsdn_Sheet.js 的 WebMethod 同款）
     * 返回 {"d": ...}；d 是 JSON 字符串时自动再 parse 一次。 */
    function callAsmx(method, payload) {
        return fetch(ASMX + '/' + method, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify(payload || {}),
            cache: 'no-store'
        }).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + (res.statusText || ''));
            return res.text();
        }).then(function (txt) {
            var obj;
            try { obj = JSON.parse(txt); }
            catch (e) { throw new Error('服务端返回的不是 JSON：' + String(txt).slice(0, 200)); }
            if (obj && typeof obj === 'object' && obj.d !== undefined) obj = obj.d;
            if (typeof obj === 'string') {
                var s = obj.replace(/^\s+|\s+$/g, '');
                if (s.charAt(0) === '{' || s.charAt(0) === '[') {
                    try { obj = JSON.parse(s); } catch (e2) { }
                }
            }
            return obj;
        });
    }

    /* ================= 4. 参数解析（优先级见文件头） ================= */

    function qsAll() {
        try { return new URLSearchParams(window.location.search); } catch (e) { return null; }
    }

    function qsPick(qs, names) {
        if (!qs) return '';
        for (var i = 0; i < names.length; i++) {
            var v = qs.get(names[i]);
            if (v != null && v !== '') return v;
        }
        return '';
    }

    /* 与 CanvasSheetForTable.js / GKL_LINE_Canvas 测试页保持一致的 base64 解码 */
    function b64ToUtf8(s) {
        var bin = window.atob(s);
        var esc = '';
        for (var i = 0; i < bin.length; i++) {
            esc += '%' + ('00' + bin.charCodeAt(i).toString(16)).slice(-2);
        }
        return decodeURIComponent(esc);
    }

    /* 参数 JSON：原文 / URL 编码 / base64 三种都试；数组和单对象都接受（单对象自动包一层数组） */
    function tryParseParamJson(raw) {
        if (!raw) return null;
        var s = String(raw).replace(/^\s+|\s+$/g, '');
        var cands = [s];
        try { cands.push(decodeURIComponent(s)); } catch (e1) { }
        try { cands.push(b64ToUtf8(s)); } catch (e2) { }
        for (var i = 0; i < cands.length; i++) {
            var t = String(cands[i] || '').replace(/^\s+|\s+$/g, '');
            if (t.charAt(0) !== '{' && t.charAt(0) !== '[') continue;
            try {
                var obj = JSON.parse(t);
                if (Array.isArray(obj)) return obj.length ? obj : null;
                if (obj && typeof obj === 'object') return [obj];
            } catch (e3) { }
        }
        return null;
    }

    function getQueryGuid() {
        return qsPick(qsAll(), ['guid']);
    }

    function readMainParamFromSession(guid) {
        if (!guid) return null;
        var raw = null;
        try { raw = sessionStorage.getItem(guid); } catch (e) { return null; }
        if (!raw || raw === 'undefined' || raw === 'null') return null;
        var arr = tryParseParamJson(raw);
        if (!arr) {
            console.warn('[GKL_LINE] sessionStorage[' + guid + '] 不是合法 JSON，已清除');
            try { sessionStorage.removeItem(guid); } catch (e2) { }
            return null;
        }
        return arr;
    }

    function writeMainParamToSession(guid, arr) {
        if (!guid || !Array.isArray(arr) || !arr.length) return;
        try { sessionStorage.setItem(guid, JSON.stringify(arr)); } catch (e) { }
    }

    /* 逐字段 URL（跨域最直观）：?DbKey=GKL_CHK_114&line_cd=M111&G_user_id=999999 */
    function parseMainParamFromUrl() {
        var qs = qsAll();
        if (!qs) return null;

        var arr = tryParseParamJson(qsPick(qs, ['p', 'param', 'mainParam', 'MainParam']));
        if (arr) return arr;

        var dbKey = qsPick(qs, ['DbKey', 'dbKey', 'dbkey']);
        var lineCd = qsPick(qs, ['line_cd', 'lineCd', 'G_line_cd']);
        var user = qsPick(qs, ['G_user_id', 'userId']);
        if (!dbKey && !lineCd && !user) return null;

        return [{
            DbKey: dbKey,
            G_user_id: user,
            G_line_cd: lineCd,
            G_DB_TABLE_NAME: TABLE
        }];
    }

    function resolveMainParam() {
        var guid = getQueryGuid();

        var fromUrl = parseMainParamFromUrl();
        if (fromUrl) {
            writeMainParamToSession(guid, fromUrl);
            return fromUrl;
        }

        var cached = readMainParamFromSession(guid);
        if (cached) return cached;

        /* 跨域时读 opener 会抛 SecurityError，必须包住（否则整个初始化中断 → 白屏） */
        try {
            var fromOpener = window.opener ? window.opener.ParentMenuMainParam : null;
            if (Array.isArray(fromOpener) && fromOpener.length) {
                writeMainParamToSession(guid, fromOpener);
                return fromOpener;
            }
        } catch (e) {
            console.warn('[GKL_LINE] 跨域读 window.opener 被浏览器拒绝（正常现象，改用 ?p= 或 postMessage 传参）');
        }
        return null;
    }

    /* ================= 10. 启动（文件末尾：所有变量赋值都已执行完） ================= */

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, false);
    } else {
        init();
    }

})();



