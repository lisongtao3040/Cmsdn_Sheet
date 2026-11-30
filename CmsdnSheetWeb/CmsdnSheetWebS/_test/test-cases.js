/* test-cases.js - 测试用例定义（与 runner.js 配套）
 *
 * 用例字段：
 *   id     编号（Sxx = 前端静态/行为，Axx = 接口/数据）
 *   group  分组（显示用）
 *   kind   'static' 前端静态检查 | 'api' 接口数据 | 'write' 写库（需勾选才跑）
 *   name   用例名
 *   expect 判定依据（一目了然地写清"什么算通过"）
 *   run    async (ctx) => ({ pass: true/false, detail: '说明' }) 或 ({ skip: '原因' })
 *
 * ctx 提供：
 *   ctx.cfg          { asmxBase, dbKey, tableName, includeWrite }
 *   ctx.state        用例之间共享的缓存（例如第一次查询结果）
 *   ctx.api(method, payload)  调 WebService_MsSqlserver.asmx，返回 {ok,status,data,text,ms,url,netError,parseError}
 *   ctx.fetchText(path)       读取工程内的静态文件文本（相对于本页 _test/）
 */
(function (global) {
    'use strict';

    /* SheetDemoForTable.js validateValue 实际处理的类型（A2 修复后的清单）。
       清单外的类型走 default 分支"放行"，不再抛异常，所以 A06 改成"不抛异常"口径。 */
    var TYPE_CHAR = ['char', 'nchar', 'varchar', 'nvarchar', 'text', 'ntext', 'xml'];
    var TYPE_HANDLED = TYPE_CHAR.concat([
        'tinyint', 'smallint', 'int', 'bigint',
        'decimal', 'numeric', 'money', 'smallmoney', 'float', 'real', 'bit',
        'date', 'datetime', 'datetime2', 'smalldatetime', 'datetimeoffset', 'time',
        'uniqueidentifier', 'binary', 'varbinary', 'image', 'timestamp', 'rowversion'
    ]);
    /* 后台通常自行维护、前端只读的列（幂等写用例不回比这些列） */
    var AUDIT_COLS = ['ins_user', 'ins_date', 'upd_user', 'upd_date', 'chk_date'];

    /* 被测文件（本页位于站点 /_test/ 下） */
    var F = {
        html: '../SheetDemoForTable.html',
        css: '../SheetDemoForTable.css',
        js: '../SheetDemoForTable.js',
        sheetJs: '../Cmsdn_Sheet.js',
        tableInfo: '../TableInfo.js'
    };

    /* ---------------- 通用小工具 ---------------- */

    function count(text, re) {
        if (!text) return 0;
        var flags = 'g' + (re.ignoreCase ? 'i' : '') + (re.multiline ? 'm' : '');
        var m = text.match(new RegExp(re.source, flags));
        return m ? m.length : 0;
    }

    function lineNo(text, idx) {
        return idx < 0 ? 0 : text.slice(0, idx).split('\n').length;
    }

    function squeeze(s, n) {
        return String(s == null ? '' : s).replace(/\s+/g, ' ').slice(0, n || 300);
    }

    /* 从开括号 '{' 起按大括号配对截取完整代码块（跳过字符串/模板串/注释） */
    function matchBlock(text, openIdx) {
        var depth = 0, quote = null, tpl = false, i;
        for (i = openIdx; i < text.length; i++) {
            var ch = text[i];
            if (quote) {
                if (ch === '\\') { i++; continue; }
                if (ch === quote) quote = null;
                continue;
            }
            if (tpl) {
                if (ch === '\\') { i++; continue; }
                if (ch === '`') tpl = false;
                continue;
            }
            if (ch === '/' && text[i + 1] === '/') {
                var nl = text.indexOf('\n', i);
                if (nl < 0) break;
                i = nl;
                continue;
            }
            if (ch === '/' && text[i + 1] === '*') {
                var ec = text.indexOf('*/', i + 2);
                if (ec < 0) break;
                i = ec + 1;
                continue;
            }
            if (ch === '"' || ch === "'") { quote = ch; continue; }
            if (ch === '`') { tpl = true; continue; }
            if (ch === '{') depth++;
            else if (ch === '}') {
                depth--;
                if (depth === 0) return text.slice(openIdx, i + 1);
            }
        }
        return null;
    }

    /* 从源码里抽出 function 声明（例如 function validateValue(...) { … }）的完整源码 */
    function extractFunction(text, name) {
        var re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{', 'm');
        var m = re.exec(text);
        if (!m) return null;
        var open = text.indexOf('{', m.index);
        if (open < 0) return null;
        var block = matchBlock(text, open);
        return block == null ? null : text.slice(m.index, open) + block;
    }

    /* 从源码里抽出类方法（例如 renderHeader() { … }）的完整源码 */
    function extractMethod(text, name) {
        var re = new RegExp('(?:^|[\\s}])' + name + '\\s*\\(\\s*\\)\\s*\\{', 'm');
        var m = re.exec(text);
        if (!m) return null;
        var start = m.index + m[0].indexOf(name);
        var open = text.indexOf('{', start);
        if (open < 0) return null;
        var block = matchBlock(text, open);
        return block == null ? null : text.slice(start, open) + block;
    }

    /* 抽类方法，但允许带参数（例如 RenderRow(r, isBlankRow) { … }）。
       extractMethod 只匹配空括号 ()，A15 这几个带参方法用这个。 */
    function extractMember(text, name) {
        var re = new RegExp('(?:^|[\\s}])' + name + '\\s*\\([^)]*\\)\\s*\\{', 'm');
        var m = re.exec(text);
        if (!m) return null;
        var start = m.index + m[0].indexOf(name);
        var open = text.indexOf('{', start);
        if (open < 0) return null;
        var block = matchBlock(text, open);
        return block == null ? null : text.slice(start, open) + block;
    }

    /* 把源码里的 validateValue 变成可调用的函数（测的是真实实现，不是复制品） */
    function loadValidateValue(jsText) {
        var src = extractFunction(jsText, 'validateValue');
        if (!src) throw new Error('SheetDemoForTable.js 里找不到 function validateValue（可能被重命名或移走）');
        /* eslint-disable no-new-func */
        return { src: src, fn: new Function(src + '\nreturn validateValue;')() };
    }

    function tryCall(fn, type, value) {
        try {
            return { ok: true, value: fn(type, value) };
        } catch (e) {
            return { ok: false, name: (e && e.name) || 'Error', error: (e && e.message) ? e.message : String(e) };
        }
    }

    /* 后端可能把 IsPrimaryKey 返回成 true / 1 / "1" / "true" */
    function isPk(col) {
        var v = col && col.IsPrimaryKey;
        return v === true || v === 1 || String(v).toLowerCase() === 'true' || String(v) === '1';
    }

    /* ---------------- 接口调用封装 ---------------- */

    async function fetchPage(ctx, opts) {
        var o = opts || {};
        return await ctx.api('GetTableInfoAndData', {
            DbKey: ctx.cfg.dbKey,
            tableName: ctx.cfg.tableName,
            pageNumber: o.pageNumber == null ? 1 : o.pageNumber,
            pageSize: o.pageSize == null ? 30 : o.pageSize,
            whereObjs: o.whereObjs || [],
            sortStr: o.sortStr == null ? '' : o.sortStr
        });
    }

    /* 把 {Table0,Table1,Table2} 拆成好用的结构 */
    function extract(r) {
        var d = r && r.data;
        if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
        return {
            cols: Array.isArray(d.Table0) ? d.Table0 : null,
            rows: Array.isArray(d.Table1) ? d.Table1 : null,
            cnt: (Array.isArray(d.Table2) && d.Table2.length) ? d.Table2[0] : null,
            raw: d
        };
    }

    function colNames(cols) {
        return (cols || []).map(function (c) { return c.ColumnName; });
    }

    var CASES = [];

    /* ==================================================================
     * 一、前端静态检查：页面结构
     * ================================================================ */

    CASES.push({
        id: 'S01',
        group: '静态-页面',
        kind: 'static',
        name: 'HTML 必需 id 全部存在',
        expect: 'SheetDemoForTable.html 中 25 个被 JS 直接取用的 id 一个都不少',
        run: async function (ctx) {
            var html = await ctx.fetchText(F.html);
            var ids = ['loading', 'loadingSign', 'tableName', 'page_number', 'selpageSize', 'allPages', 'lblCount',
                'btnPrePage', 'btnNextPage', 'btnClearJouken', 'btnAddEmptyRow', 'btnDelRow', 'btnDelAllRowsThisPage',
                'btnDelAllData', 'btnUpd', 'btnExcel', 'btnMakeKariPlan', 'btnKariPlanToRealPlan', 'btnIkkatuToRealPlan',
                'hidSort', 'aUser', 'paste', 'sheetTable', 'debugDiv', 'tblExcel'];
            var missing = ids.filter(function (id) {
                return html.indexOf('id="' + id + '"') < 0 && html.indexOf("id='" + id + "'") < 0;
            });
            if (missing.length) {
                return { pass: false, detail: '缺少 id：' + missing.join(', ') + '　→ JS 里 $("#' + missing[0] + '") 取到空集合，后续 .val()/.text() 直接报错' };
            }
            return { pass: true, detail: ids.length + ' 个必需 id 全部存在' };
        }
    });

    CASES.push({
        id: 'S02',
        group: '静态-页面',
        kind: 'static',
        name: '#loading 遮罩默认应为隐藏',
        expect: 'SheetDemoForTable.css 的 #loading 规则里 display:none 没有被注释掉',
        run: async function (ctx) {
            var css = await ctx.fetchText(F.css);
            var i = css.indexOf('#loading {');
            if (i < 0) return { pass: false, detail: 'SheetDemoForTable.css 里找不到 #loading 规则' };
            var chunk = css.substr(i, 420);
            var commented = /\/\*\s*display\s*:\s*none/.test(chunk);
            var minH = /min-height\s*:\s*1000px/.test(chunk);
            var sign = css.indexOf('#loadingSign {');
            var signCommented = sign >= 0 && /\/\*\s*display\s*:\s*none/.test(css.substr(sign, 420));
            if (commented || signCommented) {
                return {
                    pass: false,
                    detail: '#loading(' + lineNo(css, i) + ' 行)' + (commented ? ' 与 #loadingSign' : '') + ' 的 display:none 都被注释掉了：页面一打开遮罩就盖住内容，只能靠 JS 的 HideLoading() 关掉；一旦中途抛异常就永久挡住页面'
                        + (minH ? '；另有 min-height:1000px 把高度撑到 1000px' : '') + '（优化点 E3）'
                };
            }
            return { pass: true, detail: '#loading 初始隐藏已生效' + (minH ? '；仍建议去掉 min-height:1000px' : '') };
        }
    });

    CASES.push({
        id: 'S03',
        group: '静态-页面',
        kind: 'static',
        name: 'HTML 基本语义：lang / viewport / 无内联 onclick',
        expect: '<html lang=…> 存在、有 viewport meta、没有内联 onclick',
        run: async function (ctx) {
            var html = await ctx.fetchText(F.html);
            var bad = [];
            if (!/<html[^>]*\blang\s*=/i.test(html)) bad.push('缺少 <html lang="ja">（无障碍/读屏不可用）');
            if (!/name\s*=\s*["']viewport["']/i.test(html)) bad.push('缺少 <meta name="viewport">（页面内部又写死 min-width:1000px，窄屏必然横向滚动）');
            var inline = count(html, /onclick\s*=/i);
            if (inline) bad.push('有 ' + inline + ' 处内联 onclick（例如按钮上的 window.close()），事件绑定分散、无法统一拦截');
            if (bad.length) return { pass: false, detail: bad.join('；') + '（优化点 E1 / E8）' };
            return { pass: true, detail: 'lang / viewport / 内联事件 均符合要求' };
        }
    });

    CASES.push({
        id: 'S04',
        group: '静态-页面',
        kind: 'static',
        name: '#debugDiv 不应残留占位文字',
        expect: '#debugDiv 存在且内容为空（logToScreen 只在 isDebug 时写入）',
        run: async function (ctx) {
            var html = await ctx.fetchText(F.html);
            var i = html.indexOf('id="debugDiv"');
            if (i < 0) return { pass: false, detail: 'HTML 里已没有 #debugDiv，但 Common.js 的 logToScreen() 仍会取它 → 打开 isDebug 就会报 null 异常' };
            var chunk = html.substr(i, 200);
            var junk = /a{8,}/i.test(chunk);
            if (junk) return { pass: false, detail: '#debugDiv 里还留着占位文字（fffaaaa…），灰色底条会顶在表格下面；应清空内容并默认 display:none（优化点 E6）' };
            return { pass: true, detail: '#debugDiv 已清空' };
        }
    });

    /* ==================================================================
     * 二、前端静态检查：validateValue 真实行为
     *   直接把 SheetDemoForTable.js 里的 validateValue 源码抽出来实例化再调用，
     *   测的是页面真正跑的那份逻辑，不是复制品。
     * ================================================================ */

    async function ensureValidateValue(ctx) {
        if (ctx.state.validateValue) return ctx.state.validateValue;
        var js = await ctx.fetchText(F.js);
        var loaded = loadValidateValue(js);
        ctx.state.validateValue = loaded.fn;
        ctx.state.validateValueSrc = loaded.src;
        return loaded.fn;
    }

    CASES.push({
        id: 'S05',
        group: '静态-脚本',
        kind: 'static',
        name: 'validateValue 能从源码抽出并实例化',
        expect: 'SheetDemoForTable.js 中仍存在 function validateValue(dataType, value) 且可独立执行',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);
            var src = extractFunction(js, 'validateValue');
            if (!src) return { pass: false, detail: '找不到 function validateValue（可能被重命名/移出本文件），S06~S09 会一并失败' };
            var fn = await ensureValidateValue(ctx);
            if (typeof fn !== 'function') return { pass: false, detail: '抽出源码后实例化失败' };
            return { pass: true, detail: '已抽出 ' + src.split('\n').length + ' 行源码并实例化，S06~S09 直接调用真实实现' };
        }
    });

    CASES.push({
        id: 'S06',
        group: '静态-脚本',
        kind: 'static',
        name: 'validateValue 对白名单类型的合法值应返回 true',
        expect: 'int/decimal/numeric/varchar/nvarchar/datetime/bit 的常规值全部 true',
        run: async function (ctx) {
            var fn = await ensureValidateValue(ctx);
            var samples = [
                ['int', '123'], ['int', ''], ['decimal', '1.5'], ['numeric', '0'],
                ['varchar', 'abc'], ['nvarchar', '中文'], ['datetime', '2024-05-01 10:00:00'],
                ['bit', '1'], ['bit', '0'], ['bit', 'true']
            ];
            var bad = [];
            samples.forEach(function (p) {
                var r = tryCall(fn, p[0], p[1]);
                if (!r.ok || r.value !== true) {
                    bad.push(p[0] + '(' + JSON.stringify(p[1]) + ') → ' + (r.ok ? ('return ' + r.value) : ('throw ' + r.error)));
                }
            });
            if (bad.length) return { pass: false, detail: '这些合法取值被判为非法：' + bad.join('；') };
            return { pass: true, detail: samples.length + ' 个合法样本全部返回 true' };
        }
    });

    CASES.push({
        id: 'S07',
        group: '静态-脚本',
        kind: 'static',
        name: 'validateValue 遇到未支持的类型不应 throw',
        expect: 'bigint/smallint/date/datetime2/money/uniqueidentifier 等应"放行或返回 false"，而不是抛异常',
        run: async function (ctx) {
            var fn = await ensureValidateValue(ctx);
            var types = ['bigint', 'smallint', 'tinyint', 'real', 'money', 'smallmoney',
                'date', 'datetime2', 'smalldatetime', 'time', 'uniqueidentifier', 'varbinary', 'text', 'ntext', 'xml'];
            var thrown = [], falsy = [];
            types.forEach(function (t) {
                var r = tryCall(fn, t, '1');
                if (!r.ok) thrown.push(t); else if (r.value === false) falsy.push(t);
            });
            if (thrown.length) {
                return {
                    pass: false,
                    detail: '这些类型一编辑就 throw：' + thrown.join(', ')
                        + '　→ UpdateData() 的循环里是直接调用 validateValue（没有 try/catch），一点【更新】整段就中断、遮罩也不会关，用户感觉是"点了没反应/卡死"（优化点 A2）'
                };
            }
            return { pass: true, detail: '未支持类型不会抛异常' + (falsy.length ? '（其中 ' + falsy.join(', ') + ' 返回 false，会被当作输入错误拦下）' : '') };
        }
    });

    CASES.push({
        id: 'S08',
        group: '静态-脚本',
        kind: 'static',
        name: 'validateValue 对 bit 的非字符串值不应 TypeError',
        expect: 'validateValue("bit", true) / ("bit", 1) 不抛异常（后端常把 bit 解析成 true/false/1/0）',
        run: async function (ctx) {
            var fn = await ensureValidateValue(ctx);
            var samples = [['bit', true], ['bit', false], ['bit', 1], ['bit', 0]];
            var bad = [];
            samples.forEach(function (p) {
                var r = tryCall(fn, p[0], p[1]);
                if (!r.ok) bad.push('validateValue("bit", ' + String(p[1]) + ') → ' + r.name + ': ' + r.error);
            });
            if (bad.length) {
                return { pass: false, detail: bad.join('；') + '　→ bit 分支里对 value 调了 toLowerCase()，非字符串直接抛 TypeError；只要该表有 bit 列且后端返回布尔值，编辑任意单元格都会被这颗雷拦下' };
            }
            return { pass: true, detail: 'bit 的布尔/数字取值都不会抛异常' };
        }
    });

    CASES.push({
        id: 'S09',
        group: '静态-脚本',
        kind: 'static',
        name: 'validateValue 对 char/nchar 强制"长度必须是 1"',
        expect: 'char(10) 之类定长列即使填入合法长度也会被判非法（应改成按 DataLength 判上限）',
        run: async function (ctx) {
            var fn = await ensureValidateValue(ctx);
            var one = tryCall(fn, 'char', 'A');
            var two = tryCall(fn, 'char', 'AB');
            if (!one.ok || one.value !== true) {
                return { pass: false, detail: 'validateValue("char", "A") 不是 true，实现已变化，请人工确认' };
            }
            if (two.ok && two.value === false) {
                return {
                    pass: false,
                    detail: 'validateValue("char", "AB") 返回 false：因为 case \'char\' 里写死 value.length === 1。表里若是 char(5)/nchar(20) 这类列，用户永远填不进去'
                };
            }
            return { pass: true, detail: 'char/nchar 已不再限制长度为 1' };
        }
    });

    CASES.push({
        id: 'S10',
        group: '静态-脚本',
        kind: 'static',
        name: 'document.keydown 只绑一次，转发给当前实例（A5）',
        expect: 'Cmsdn_Sheet.js 里不存在 $(document).keydown(this.CellKeySousa)；有且只有 1 处 $(document).on("keydown.__sheet", ...)；构造函数里登记 Sheet._active = this',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);

            /* 1) 旧的"每实例绑一次"必须消失 */
            var nOld = count(js, /\$\(document\)\.keydown\(\s*this\.CellKeySousa\s*\)/);
            if (nOld) {
                var idx = js.indexOf('$(document).keydown(this.CellKeySousa)');
                return {
                    pass: false,
                    detail: 'Cmsdn_Sheet.js:' + lineNo(js, idx) + ' 仍在 Sheet 的初始化流程里绑 document.keydown'
                        + '　→ 每 new Sheet 一次（翻页、筛选、每次更新后都会 new）就多叠一层监听，'
                        + 'Delete/Ctrl+C 被执行多次，旧实例的 cells 也被闭包攥住无法回收（优化点 A5）'
                };
            }

            /* 2) 新版"全局只绑一次"必须存在，且只有一处 */
            var nNs = count(js, /\.on\(\s*['"]keydown\.__sheet['"]/);
            if (nNs !== 1) {
                return {
                    pass: false,
                    detail: '期望有且只有 1 处 $(document).on("keydown.__sheet", ...)（在静态方法里绑一次），实际找到 ' + nNs + ' 处'
                        + '　→ 绑定次数不确定，A5 的"只绑一次"没有保证'
                };
            }

            /* 3) 构造函数里必须把当前实例登记为活动实例，否则绑一次也不会转发给新实例 */
            if (!/Sheet\._active\s*=\s*this\s*;/.test(js)) {
                return {
                    pass: false,
                    detail: '找不到 "Sheet._active = this;"：document.keydown 改成只绑一次后，必须把当前实例登记为活动实例，'
                        + '否则键盘事件会一直转发给旧实例（Delete/Ctrl+C 直接失效）'
                };
            }

            return { pass: true, detail: 'document 级 keydown 只在静态方法里绑一次（keydown.__sheet），构造函数只登记 Sheet._active = this（A5 已修）' };
        }
    });

    CASES.push({
        id: 'S11',
        group: '静态-脚本',
        kind: 'static',
        name: '不应到处用 alert / confirm',
        expect: 'SheetDemoForTable.js 中 alert( 与 confirm( 的出现次数为 0（统一提示组件）',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);
            var a = count(js, /(^|[^.\w])alert\s*\(/);
            var c = count(js, /(^|[^.\w])confirm\s*\(/);
            if (a + c === 0) return { pass: true, detail: '已无 alert/confirm 调用' };
            return { pass: false, detail: 'SheetDemoForTable.js 里 alert 出现 ' + a + ' 次、confirm 出现 ' + c + ' 次：提示文案、样式、可测试性都无法统一，且会阻塞脚本（优化点 E4）' };
        }
    });

    CASES.push({
        id: 'S12',
        group: '静态-脚本',
        kind: 'static',
        name: 'MainParam 初始化不应写在文件顶层（A1）',
        expect: '文件顶层只剩声明与 $(document).ready(…) 注册（没有 sessionStorage 读写、没有 MainParamInit()/SheetInit() 直接调用）；并有 #sheetTable 入口守卫 + JSON.parse 容错 + 只写非空数组',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);

            /* 1) 把函数体 / 块语句掏空后，顶层不允许出现参数读写与初始化调用 */
            var bare = topLevelCode(js).replace(/function\s+\w+\s*\([^)]*\)/g, 'function');
            var bad = [];
            if (/sessionStorage/.test(bare)) bad.push('sessionStorage 读写');
            if (/\bMainParamInit\s*\(/.test(bare)) bad.push('MainParamInit()');
            if (/\bSheetInit\s*\(/.test(bare)) bad.push('SheetInit()');
            if (bad.length) {
                return {
                    pass: false,
                    detail: '文件顶层仍在直接执行 ' + bad.join(' / ')
                        + '　→ 本文件也被 AutoMackJava*.html、AutoMakeJavaCodeMenu.html 等页面顺带引用，'
                        + '一加载就跑参数初始化，没有 guid/opener 时抛 TypeError，把引用方的后续脚本一起打断，'
                        + '还会把 undefined 序列化成字符串 "undefined" 写进 sessionStorage（优化点 A1）'
                };
            }

            /* 2) 必须有入口守卫：只在本页面（#sheetTable 存在）才初始化 */
            if (!/getElementById\(\s*['"]sheetTable['"]\s*\)/.test(js)) {
                return {
                    pass: false,
                    detail: '找不到 #sheetTable 入口守卫（document.getElementById("sheetTable")）：'
                        + '脚本被别的页面引用时仍会继续初始化 DOM/接口（优化点 A1）'
                };
            }

            /* 3) 读 sessionStorage 的 JSON.parse 必须容错（缓存里是脏数据时不能抛） */
            var iParse = js.search(/JSON\.parse\s*\(\s*raw\b|JSON\.parse\s*\(\s*sessionStorage/);
            if (iParse < 0) {
                return { pass: false, detail: '找不到读 sessionStorage 参数的 JSON.parse，A1 需人工复核' };
            }
            if (!/\btry\s*\{/.test(js.slice(Math.max(0, iParse - 800), iParse))) {
                return {
                    pass: false,
                    detail: '读 sessionStorage 的 JSON.parse 没有包在 try 里：只要该 key 下是脏数据'
                        + '（例如字符串 "undefined"，正是旧版本写进去的），一进页面就抛 SyntaxError 白屏（优化点 A1）'
                };
            }

            /* 4) 写缓存前要判"非空数组"，否则又会写出 "undefined" */
            var iSet = js.indexOf('sessionStorage.setItem');
            if (iSet >= 0 && !/Array\.isArray/.test(js.slice(js.lastIndexOf('function', iSet), iSet))) {
                return {
                    pass: false,
                    detail: '写 sessionStorage 之前没有校验"非空数组"：参数取不到时会把 undefined 序列化成字符串 "undefined" 存起来，'
                        + '下次进页面 JSON.parse 直接报错，脏数据会一直留着（优化点 A1）'
                };
            }

            return { pass: true, detail: '顶层只剩声明 + ready 注册；入口守卫（#sheetTable）、JSON.parse 容错、只写非空数组 均已就位（A1 已修）' };
        }
    });

    CASES.push({
        id: 'S13',
        group: '静态-资源',
        kind: 'static',
        name: '静态资源引用应带版本号',
        expect: '<script src> / <link href> 都带 ?ver=… （否则改了 JS 用户仍吃旧缓存）',
        run: async function (ctx) {
            var html = await ctx.fetchText(F.html);
            var re = /<(script|link)\b[^>]*?(?:src|href)\s*=\s*["']([^"']+)["']/gi;
            var m, noVer = [];
            while ((m = re.exec(html)) !== null) {
                var u = m[2];
                if (/^(https?:)?\/\//i.test(u) || /^data:/i.test(u) || u === '') continue;
                if (u.indexOf('?') < 0) noVer.push(u);
            }
            if (!noVer.length) return { pass: true, detail: '所有本工程静态资源都带了版本号' };
            return { pass: false, detail: noVer.length + ' 个引用没有版本号：' + noVer.join('、') + '　→ 发布后浏览器/中间缓存会继续用旧文件（优化点 B10）' };
        }
    });

    CASES.push({
        id: 'S14',
        group: '静态-资源',
        kind: 'static',
        name: 'jQuery UI 是否真的被用到',
        expect: '如果引入了 jquery-ui.js / jquery-ui.css，自有代码里应有 UI 组件调用，否则属于白打包',
        run: async function (ctx) {
            var html = await ctx.fetchText(F.html);
            if (!/jquery-ui(\.min)?\.(js|css)/i.test(html)) return { pass: true, detail: 'HTML 已不再引入 jQuery UI' };
            var js = (await ctx.fetchText(F.js)) + '\n' + (await ctx.fetchText(F.sheetJs));
            var ui = count(js, /\.(dialog|tabs|datepicker|draggable|droppable|sortable|resizable|selectable|accordion|autocomplete|slider|tooltip|progressbar|spinner|menu)\s*\(/);
            if (ui > 0) return { pass: true, detail: '自有代码里有 ' + ui + ' 处 jQuery UI 组件调用，保留合理' };
            return { pass: false, detail: '页面引入了 jquery-ui.js（未压缩版约 500KB）+ jquery-ui.css，但自有代码 0 处组件调用——只是为了拿 jQuery 本体；应改为单独引 jquery-3.x.min.js（优化点 B7）' };
        }
    });

    CASES.push({
        id: 'S15',
        group: '静态-字典',
        kind: 'static',
        name: 'G_Column_Kanji_Name 没有重复键',
        expect: 'TableInfo.js 的列显示名字典里同一个列名只出现一次（重复项会被静默覆盖）',
        run: async function (ctx) {
            var txt = await ctx.fetchText(F.tableInfo);
            var start = txt.indexOf('G_Column_Kanji_Name = {');
            if (start < 0) return { pass: false, detail: 'TableInfo.js 里找不到 G_Column_Kanji_Name 定义' };
            var end = txt.indexOf('}', start);
            var block = txt.slice(start, end < 0 ? start + 4000 : end);
            var re = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:/gm;
            var m, seen = {}, dup = [];
            while ((m = re.exec(block)) !== null) {
                var k = m[1];
                if (seen[k] && dup.indexOf(k) < 0) dup.push(k);
                seen[k] = 1;
            }
            if (dup.length) return { pass: false, detail: '重复键：' + dup.join('、') + '　→ 后写的值覆盖前面的，表头显示名可能不是你以为的那个（优化点 D5）' };
            return { pass: true, detail: '列显示名字典无重复键（共 ' + Object.keys(seen).length + ' 项）' };
        }
    });

    /* ==================================================================
     * 三、前端静态检查：renderHeader 不再堆积 <colgroup>（优化点 A4）
     *   验收口径与《优化点 A4》一致：renderHeader() 每执行一次都会新建 1 个
     *   <colgroup>，所以必须先把表格里已存在的 colgroup 全部移除；
     *   否则翻页/筛选 N 次后 #sheetTable 下会挂着 N 个（节点数/样式计算/内存持续增长）。
     * ================================================================ */

    CASES.push({
        id: 'S16',
        group: '静态-脚本',
        kind: 'static',
        name: 'renderHeader 会先移除旧的 colgroup（A4）',
        expect: 'Cmsdn_Sheet.js 的 renderHeader() 中，createElement("colgroup") 之前先 querySelectorAll("colgroup") 并逐个 remove',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var src = extractMethod(js, 'renderHeader');
            if (!src) {
                return { pass: false, detail: 'Cmsdn_Sheet.js 里找不到 renderHeader() 方法（可能被重命名），A4 需人工复核' };
            }
            var iNew = src.indexOf("createElement('colgroup')");
            if (iNew < 0) iNew = src.indexOf('createElement("colgroup")');
            if (iNew < 0) return { skip: 'renderHeader() 已不再创建 colgroup，A4 不适用' };

            var before = src.slice(0, iNew);
            var iQuery = before.search(/querySelectorAll\(\s*['"]colgroup['"]\s*\)/);
            var iRemove = -1;
            if (iQuery >= 0) {
                iRemove = before.slice(iQuery).search(/\.remove\(\s*\)|removeChild\(/);
            }
            if (iQuery < 0 || iRemove < 0) {
                return {
                    pass: false,
                    detail: 'renderHeader() 在新建 <colgroup> 之前没有清掉旧的：'
                        + '每翻一页/筛一次就多挂一个 colgroup，翻 50 页后 #sheetTable 下会有 50+ 个'
                        + '（浏览器只认第一个，所以看不出来，但节点数、样式计算、内存都在涨 · 优化点 A4）'
                };
            }
            return { pass: true, detail: '新建 colgroup 前已先 querySelectorAll("colgroup") 并 remove 旧节点（A4 已修）' };
        }
    });

    /* ==================================================================
     * 三之二、前端静态检查：renderMs 的 mouseleave 只绑一份（优化点 A6）
     *   验收口径与《优化点 A6》一致：renderMs() 每调用一次都会执行一遍，
     *   而它绑定的 #sheetTable 是长期存在的元素（只替换 thead/tbody），
     *   所以必须是"先 off 再 on"的幂等绑定，不能再用 $.fn.mouseleave(handler) 追加。
     * ================================================================ */

    /* 去掉"整行"的 // 注释与块注释，避免注释里的示例代码被误判。
     * 只删从行首（允许前导空白）开始的注释，这样绝不会把字符串里的注释起始符当成注释吃掉代码。
     * 先剥掉 UTF-8 BOM：文件第一行若是 /* 形式的注释，BOM 会让 ^[ \t]* 匹配不到，注释就被当成代码。 */
    function stripComments(s) {
        return String(s || '')
            .replace(/^\uFEFF/, '')
            .replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, '')
            .replace(/^[ \t]*\/\/.*$/gm, '');
    }

    /* 抽出"文件顶层真正会执行"的代码：跳过注释/字符串内容，进入 { } 后整段掏空（只留首尾大括号）。
     * 用于判断"脚本一被加载会不会就跑初始化"（优化点 A1）。 */
    function topLevelCode(text) {
        var out = [], depth = 0, quote = null, tpl = false, i, ch, j;
        for (i = 0; i < text.length; i++) {
            ch = text[i];
            if (quote) {
                if (ch === '\\') { i++; continue; }
                if (ch === quote) { quote = null; out.push('""'); }
                continue;
            }
            if (tpl) {
                if (ch === '\\') { i++; continue; }
                if (ch === '`') { tpl = false; out.push('``'); }
                continue;
            }
            if (ch === '/' && text[i + 1] === '/') {
                j = text.indexOf('\n', i);
                if (j < 0) break;
                i = j;
                continue;
            }
            if (ch === '/' && text[i + 1] === '*') {
                j = text.indexOf('*/', i + 2);
                if (j < 0) break;
                i = j + 1;
                continue;
            }
            if (ch === '"' || ch === "'") { quote = ch; out.push('""'); continue; }
            if (ch === '`') { tpl = true; out.push('``'); continue; }
            if (ch === '{') { depth++; out.push('{'); continue; }
            if (ch === '}') { depth--; out.push('}'); continue; }
            if (depth === 0) out.push(ch);
        }
        return out.join('');
    }

    CASES.push({
        id: 'S17',
        group: '静态-脚本',
        kind: 'static',
        name: '#sheetTable 的 mouseleave 只绑一份（A6）',
        expect: 'Cmsdn_Sheet.js 里不存在 $(...).mouseleave(this.tbodyMouseleave) 这种追加式绑定；renderMs() 中对 mouseleave 是 off("mouseleave.__sheet") 在前、on("mouseleave.__sheet", ...) 在后',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);

            /* 1) 追加式绑定整体不该再出现 */
            var reOld = /\$\([^)]*\)\s*\.mouseleave\s*\(\s*(?:this\.)?tbodyMouseleave\s*\)/;
            var mOld = reOld.exec(code);
            if (mOld) {
                return {
                    pass: false,
                    detail: 'Cmsdn_Sheet.js:' + lineNo(code, mOld.index) + ' 仍在用 $(...).mouseleave(handler) 追加绑定：'
                        + '#sheetTable 是长期存在的元素，renderMs() 每调用一次就多挂一个 handler，'
                        + '翻 N 页后一次 mouseleave 会执行 N 次、旧 Sheet 实例也无法回收（优化点 A6）'
                };
            }

            /* 2) renderMs() 里必须是 off → on（同一命名空间），保证重复渲染幂等 */
            var iM = code.search(/\brenderMs\s*\([^)]*\)\s*\{/);
            if (iM < 0) {
                return { pass: false, detail: 'Cmsdn_Sheet.js 里找不到 renderMs() 方法（可能被重命名），A6 需人工复核' };
            }
            var src = matchBlock(code, code.indexOf('{', iM));
            if (!src) {
                return { pass: false, detail: 'renderMs() 方法体截取失败（大括号不配对？），A6 需人工复核' };
            }

            var iOn = src.search(/\.on\s*\(\s*['"]mouseleave\.__sheet['"]/);
            if (iOn < 0) {
                return {
                    pass: false,
                    detail: 'renderMs() 里没有 .on("mouseleave.__sheet", ...)：表格的 mouseleave 处理缺失或换了写法'
                        + '（缺了它 tdIsMouseDown 不会被重置，拖选会"粘"在表格上），A6 需人工复核'
                };
            }
            var iOff = src.search(/\.off\s*\(\s*['"]mouseleave\.__sheet['"]/);
            if (iOff < 0 || iOff > iOn) {
                return {
                    pass: false,
                    detail: 'renderMs() 对 mouseleave 的绑定没有先 off 再 on（' + (iOff < 0 ? '找不到 off' : 'off 写在 on 之后') + '）：'
                        + '每 new 一次 Sheet / 每渲染一次都会再加一个 handler（优化点 A6）'
                };
            }
            return { pass: true, detail: 'mouseleave 已改为 off("mouseleave.__sheet") + on(...) 幂等绑定（A6 已修）' };
        }
    });

    /* ==================================================================
     * 三之三、前端静态检查：【更新】流程的异常保护（优化点 A2）
     *   验收口径与《优化点 A2》一致：validateValue 一旦抛异常（未知类型、bit 非字符串…），
     *   UpdateData() 的循环会整个中断；而旧代码只在成功路径上调 HideLoading()，
     *   于是"更新中"的遮罩永远关不掉。断言：#btnUpd 的处理体里 UpdateData 在 try 内，
     *   HideLoading() 在 finally 内。
     * ================================================================ */

    CASES.push({
        id: 'S18',
        group: '静态-脚本',
        kind: 'static',
        name: '【更新】流程无论成败都要关 loading（A2）',
        expect: '#btnUpd 的 click 处理里 UpdateData(...) 在 try 中、HideLoading() 在 finally 中',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);
            var iBtn = js.indexOf('$("#btnUpd")');
            if (iBtn < 0) iBtn = js.indexOf("$('#btnUpd')");
            if (iBtn < 0) return { pass: false, detail: '找不到 $("#btnUpd") 的绑定，A2 需人工复核' };

            var iClick = js.indexOf('.click(', iBtn);
            var iOpen = iClick < 0 ? -1 : js.indexOf('{', iClick);
            var src = iOpen < 0 ? null : matchBlock(js, iOpen);
            if (!src) return { pass: false, detail: '#btnUpd 的 click 处理体截取失败（大括号不配对？），A2 需人工复核' };

            var iTry = src.search(/\btry\s*\{/);
            var iUpd = src.search(/\bUpdateData\s*\(/);
            var iCatch = src.search(/\bcatch\s*\(/);
            var iFin = src.search(/\bfinally\s*\{/);

            if (iTry < 0 || iUpd < iTry || iCatch < 0) {
                return {
                    pass: false,
                    detail: '【更新】的处理里没有把 UpdateData(...) 包进 try/catch：'
                        + 'validateValue 或 WebMethod 一抛异常就从 setTimeout 回调里冒出去，'
                        + 'HideLoading() 永远不会执行，画面停在"请等待 loading"（优化点 A2）'
                };
            }
            if (iFin < 0 || src.slice(iFin).search(/\bHideLoading\s*\(\s*\)/) < 0) {
                return {
                    pass: false,
                    detail: 'HideLoading() 没有放在 finally 里（或缺失）：成功 / 校验不过 / 抛异常 三条路径未必都能关掉遮罩'
                        + '　→ 用户看到"更新中"再也不消失（优化点 A2）'
                };
            }
            return { pass: true, detail: 'UpdateData(...) 已被 try/catch 包住，HideLoading() 在 finally 里（A2 已修）' };
        }
    });

    /* ==================================================================
     * 三之四、前端静态检查：G_FixWhere 归一化 + 页签切换重设（优化点 A3）
     * ================================================================ */

    CASES.push({
        id: 'S19',
        group: '静态-脚本',
        kind: 'static',
        name: 'G_FixWhere 支持对象/数组两种传参且切页签重设（A3）',
        expect: 'normalizeFixWhere() 同时有 Array.isArray 与 for..in/Object.keys 分支；初始化与页签切换各有一处 G_FixWhere = normalizeFixWhere(...)；BindData() 不再直接按下标取 G_FixWhere[i]',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);

            var srcFn = extractFunction(js, 'normalizeFixWhere');
            if (!srcFn) {
                return {
                    pass: false,
                    detail: '找不到 function normalizeFixWhere：父页按对象形态传 { status: "1" } 时条件会被静默忽略、一行都不过滤（优化点 A3）'
                };
            }
            if (!/Array\.isArray/.test(srcFn)) {
                return { pass: false, detail: 'normalizeFixWhere() 里没有 Array.isArray 分支：现有页面都在用的数组形态会先被当成对象遍历，条件全废（优化点 A3）' };
            }
            if (!/Object\.keys\s*\(|for\s*\(\s*var\s+\w+\s+in\s+/.test(srcFn)) {
                return { pass: false, detail: 'normalizeFixWhere() 里没有对象形态（Object.keys / for..in）的分支：传 { status: "1" } 依旧过滤不了（优化点 A3）' };
            }

            var nCall = count(js, /G_FixWhere\s*=\s*normalizeFixWhere\s*\(/);
            if (nCall < 2) {
                return {
                    pass: false,
                    detail: '只有 ' + nCall + ' 处 G_FixWhere = normalizeFixWhere(...)：初始化（MainParamInit）与页签切换都要重设，'
                        + '否则切到页签 B 还在用页签 A 的固定条件（优化点 A3）'
                };
            }

            var iTab = js.indexOf('$(div).click(');
            var iTabOpen = iTab < 0 ? -1 : js.indexOf('{', iTab);
            var tabSrc = iTabOpen < 0 ? null : matchBlock(js, iTabOpen);
            if (!tabSrc || !/G_FixWhere\s*=\s*normalizeFixWhere\s*\(/.test(tabSrc)) {
                return {
                    pass: false,
                    detail: '页签 click 的处理里没有重设 G_FixWhere：切换页签后固定条件不会跟着换（该带的没带、不该带的还留着 · 优化点 A3）'
                };
            }

            var iBind = js.indexOf('var BindData');
            var iBindOpen = iBind < 0 ? -1 : js.indexOf('{', iBind);
            var bindSrc = iBindOpen < 0 ? null : matchBlock(js, iBindOpen);
            if (bindSrc && /whereObjs\.push\(\s*\[\s*G_FixWhere\[/.test(bindSrc)) {
                return {
                    pass: false,
                    detail: 'BindData() 仍在直接按下标取 G_FixWhere[i].name/value：空项或非法项会被当成条件拼进 SQL（优化点 A3）'
                };
            }

            return { pass: true, detail: 'normalizeFixWhere() 支持数组+对象，初始化 / 页签切换 / BindData 三处都已接上（A3 已修）' };
        }
    });

    /* ==================================================================
     * 三之五、前端静态检查：A7~A9 / A13~A14 的回归闸门
     *   这几条都是"代码看着能跑、实际静默出错"的缺陷，静态断言比接口用例更早发现问题。
     * ================================================================ */

    CASES.push({
        id: 'S20',
        group: '静态-脚本',
        kind: 'static',
        name: 'BindMsData 用 this.title_source 而非全局 arrTableInfo（A7）',
        expect: 'Cmsdn_Sheet.js 的 BindMsData() 方法体里不再出现 arrTableInfo，列名取自 this.title_source',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);
            var src = extractMethod(code, 'BindMsData');
            if (!src) return { pass: false, detail: '找不到 BindMsData() 方法（可能被重命名），A7 需人工复核' };
            if (/arrTableInfo/.test(src)) {
                return {
                    pass: false,
                    detail: 'BindMsData() 仍在读全局 arrTableInfo：一旦"标题来源"与全局不是同一份（缓存复用、'
                        + '按 G_SHOW_COLS 裁剪、多表切换），数据列会静默错位且没人察觉（优化点 A7）'
                };
            }
            if (!/this\.title_source/.test(src)) {
                return { pass: false, detail: 'BindMsData() 没有用 this.title_source：列名必须来自实例，才能和 renderMs() 用同一份列信息（优化点 A7）' };
            }
            return { pass: true, detail: 'BindMsData() 已改为读 this.title_source，且不再引用全局 arrTableInfo（A7 已修）' };
        }
    });

    CASES.push({
        id: 'S21',
        group: '静态-脚本',
        kind: 'static',
        name: '单元格样式回填不再用 eval（A8）',
        expect: 'Cmsdn_Sheet.js 去注释后 eval( 出现 0 次；存在 SHEET_STYLE_WHITELIST 白名单；CreateTdEle() 里用 applySheetStyles(td, ...) 回填',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);

            var mEval = /\beval\s*\(/.exec(code);
            if (mEval) {
                return {
                    pass: false,
                    detail: 'Cmsdn_Sheet.js:' + lineNo(code, mEval.index) + ' 仍有 eval(...)：样式值若来自后端数据就等于开放了代码执行面（优化点 A8 / C2）'
                };
            }
            if (!/SHEET_STYLE_WHITELIST\s*=\s*\[/.test(code)) {
                return { pass: false, detail: '找不到 SHEET_STYLE_WHITELIST 白名单：样式回填必须有明确的属性白名单（优化点 A8）' };
            }
            var iTd = code.indexOf('this.CreateTdEle');
            var iTdOpen = iTd < 0 ? -1 : code.indexOf('{', iTd);
            var tdSrc = iTdOpen < 0 ? null : matchBlock(code, iTdOpen);
            if (!tdSrc) return { pass: false, detail: 'CreateTdEle() 方法体截取失败（大括号不配对？），A8 需人工复核' };
            if (!/applySheetStyles\s*\(\s*td\s*,/.test(tdSrc)) {
                return { pass: false, detail: 'CreateTdEle() 里没有调用 applySheetStyles(td, ...)：单元格样式不会被应用（A8 修复不完整）' };
            }
            return { pass: true, detail: 'eval( 出现 0 次，样式改走白名单 applySheetStyles()（A8 已修）' };
        }
    });

    CASES.push({
        id: 'S22',
        group: '静态-脚本',
        kind: 'static',
        name: 'Ctrl+C 复制提示里的变量先声明后用（A9）',
        expect: 'CellKeySousa 的 Ctrl+C 分支里 writeText(textToCopy) 使用的是调用点之前已声明的变量',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);

            var iWrite = code.search(/\.writeText\s*\(\s*textToCopy\s*\)/);
            if (iWrite < 0) {
                return { pass: false, detail: '找不到 navigator.clipboard.writeText(textToCopy)：复制逻辑被改动或回退（优化点 A9）' };
            }
            var mDecl = /\b(?:const|let|var)\s+textToCopy\s*=/.exec(code);
            if (!mDecl || mDecl.index > iWrite) {
                return {
                    pass: false,
                    detail: 'writeText(textToCopy) 用到的 textToCopy 在调用点之前没有声明：成功的 .then() 里会抛 ReferenceError，'
                        + '异常落进 .catch() → 复制其实成功却提示失败，用户永远看不到"已复制"（优化点 A9）'
                };
            }
            return { pass: true, detail: 'textToCopy 先声明后使用，复制成功/失败各有提示（A9 已修）' };
        }
    });


    CASES.push({
        id: 'S23',
        group: '静态-脚本',
        kind: 'static',
        name: '拖选结束列号写进 endC 而不是覆盖 endR（A13）',
        expect: 'tdMouseUp 处理里有 endR = r 与 endC = c，且不再出现 endR = c',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);
            var iUp = code.indexOf('this.tdMouseUp');
            var iUpOpen = iUp < 0 ? -1 : code.indexOf('{', iUp);
            var src = iUpOpen < 0 ? null : matchBlock(code, iUpOpen);
            if (!src) return { pass: false, detail: 'tdMouseUp 处理体截取失败（大括号不配对？），A13 需人工复核' };
            if (/endR\s*=\s*c\b/.test(src)) {
                return {
                    pass: false,
                    detail: 'tdMouseUp 仍把列号写进 endR（endR = c）：行号被列号覆盖，多格选择的结束位置错乱，'
                        + '复制出的矩阵与屏幕高亮不一致（优化点 A13）'
                };
            }
            if (!/endR\s*=\s*r\b/.test(src) || !/endC\s*=\s*c\b/.test(src)) {
                return { pass: false, detail: 'tdMouseUp 里缺少 endR = r 或 endC = c：拖选结束位置没有被正确记录（优化点 A13）' };
            }
            return { pass: true, detail: 'tdMouseUp 已按 endR = r / endC = c 记录结束位置（A13 已修）' };
        }
    });

    CASES.push({
        id: 'S24',
        group: '静态-脚本',
        kind: 'static',
        name: 'Sheet.SetAttr / SetStyle 写对字段并判空（A14）',
        expect: '两个方法都用 this.Cells(row, col) 取单元格 + if (!cell) 判空，分别写 cell.attrs[name] / cell.styles[name]；不再出现 ["attr"] = { 或 ["style"][name]',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);

            if (/\[\s*["']attr["']\s*\]\s*=\s*\{/.test(code) || /\[\s*["']style["']\s*\]\s*\[/.test(code)) {
                return {
                    pass: false,
                    detail: 'SetAttr / SetStyle 仍是老写法（键名写死成 "attr"/"name"，或往不存在的 style 字段里写）：'
                        + '参数 name 丢失，且 cells[...] 不存在时直接 TypeError（优化点 A14）'
                };
            }

            var iA = code.indexOf('SetAttr(row, col, name, value)');
            var iS = code.indexOf('SetStyle(row, col, name, value)');
            if (iA < 0 || iS < 0) {
                return { pass: false, detail: '找不到 SetAttr(row, col, name, value) / SetStyle(row, col, name, value)（可能被重命名），A14 需人工复核' };
            }
            var aSrc = matchBlock(code, code.indexOf('{', iA));
            var sSrc = matchBlock(code, code.indexOf('{', iS));
            if (!aSrc || !sSrc) return { pass: false, detail: 'SetAttr / SetStyle 方法体截取失败（大括号不配对？），A14 需人工复核' };

            if (!/this\.Cells\s*\(\s*row\s*,\s*col\s*\)/.test(aSrc) || !/if\s*\(\s*!\s*cell\s*\)/.test(aSrc)
                || !/cell\.attrs\s*\[/.test(aSrc)) {
                return { pass: false, detail: 'SetAttr 没有按 Cell 的真实字段写（应为 this.Cells(row, col) + 判空 + cell.attrs[name]）（优化点 A14）' };
            }
            if (!/this\.Cells\s*\(\s*row\s*,\s*col\s*\)/.test(sSrc) || !/if\s*\(\s*!\s*cell\s*\)/.test(sSrc)
                || !/cell\.styles\s*\[/.test(sSrc)) {
                return { pass: false, detail: 'SetStyle 没有按 Cell 的真实字段写（应为 this.Cells(row, col) + 判空 + cell.styles[name]）（优化点 A14）' };
            }
            return { pass: true, detail: 'SetAttr / SetStyle 都已改为 Cell 的真实字段 + 判空（A14 已修）' };
        }
    });

    CASES.push({
        id: 'S25',
        group: '静态-脚本',
        kind: 'static',
        name: '导出：表头与数据行共用列索引，且收尾清空 #tblExcel（A10）',
        expect: 'OutputExcel() 里用 colIdx 列索引数组取数据列（表头/数据行同一份），finally 里把 #tblExcel 清空并 hide()',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);
            var code = stripComments(js);
            var src = extractFunction(code, 'OutputExcel');
            if (!src) return { pass: false, detail: '找不到 function OutputExcel（可能被重命名），A10 需人工复核' };

            if (!/colIdx/.test(src) || !/arrTableInfo\s*\[\s*colIdx\s*\[/.test(src)) {
                return {
                    pass: false,
                    detail: 'OutputExcel() 没有用一份共同的列索引（colIdx）取数据列：设置 G_SHOW_COLS 时表头按可视列裁剪、'
                        + '数据行仍按全列写 → 导出的表头和数据整体错位（优化点 A10）'
                };
            }

            var iFin = src.search(/finally\s*\{/);
            if (iFin < 0) {
                return {
                    pass: false,
                    detail: 'OutputExcel() 没有 try/finally 收尾：导出失败（或 table2excel 抛错）时 #tblExcel 会留着上一次的内容，'
                        + '而且它是常驻 DOM 的表格（优化点 A10）'
                };
            }
            var finSrc = src.slice(iFin);
            if (!/tblExcel/.test(finSrc) || !/\.html\s*\(/.test(finSrc) || !/\.hide\s*\(/.test(finSrc)) {
                return { pass: false, detail: 'finally 里没有清空 + 隐藏 #tblExcel（应为 $("#tblExcel").html("").hide()）（优化点 A10）' };
            }
            return { pass: true, detail: '导出列索引统一（colIdx），finally 里清空并隐藏 #tblExcel（A10 已修）' };
        }
    });

    CASES.push({
        id: 'S26',
        group: '静态-脚本',
        kind: 'static',
        name: '计划按钮跳页签失败时要关 loading（A11）',
        expect: '不再直接用 $("#页签名").click() 跳转；有 jumpToTab()，找不到页签时先 HideLoading() 再提示',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);
            var code = stripComments(js);

            var mDirect = /\$\s*\(\s*["']#m_chk_plan_gnfm_new(?:_kari)?["']\s*\)\s*\.\s*click\s*\(/.exec(code);
            if (mDirect) {
                return {
                    pass: false,
                    detail: 'SheetDemoForTable.js:' + lineNo(code, mDirect.index) + ' 仍在直接 $("#页签名").click()：'
                        + '目标页签不在 MainParam 里时 click() 什么也不做，而 ShowLoading() 已经生效 → 遮罩永久不消失，只能刷新页面（优化点 A11）'
                };
            }

            var src = extractFunction(code, 'jumpToTab');
            if (!src) return { pass: false, detail: '找不到 function jumpToTab(tabName)：页面跳转没有收口，A11 需人工复核' };
            if (!/HideLoading\s*\(\s*\)/.test(src)) {
                return { pass: false, detail: 'jumpToTab() 的"页签不存在"分支里没有 HideLoading()：跳转失败时画面会一直转圈（优化点 A11）' };
            }
            if (!/\.click\s*\(\s*\)/.test(src)) {
                return { pass: false, detail: 'jumpToTab() 里没有触发页签的 click()：跳转不会发生（A11 修复不完整）' };
            }
            return { pass: true, detail: '跳转统一走 jumpToTab()，页签不存在时先关遮罩再提示（A11 已修）' };
        }
    });

    CASES.push({
        id: 'S27',
        group: '静态-脚本',
        kind: 'static',
        name: 'WebMethod 不再改全局 ajaxSetup、错误信息只进控制台（A12）',
        expect: 'Cmsdn_Sheet.js 去注释后 $.ajaxSetup 出现 0 次；WebMethod 的 error 回调里 alert 不再拼接 responseText，且完整信息走 console.error',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);

            var mSetup = /\$\.ajaxSetup\s*\(/.exec(code);
            if (mSetup) {
                return {
                    pass: false,
                    detail: 'Cmsdn_Sheet.js:' + lineNo(code, mSetup.index) + ' 仍有 $.ajaxSetup(...)：每次调用都在改全局 jQuery 默认配置，'
                        + '会牵连同页其他模块的 $.ajax（缓存/内容类型都会被改）'
                };
            }

            var src = extractFunction(code, 'WebMethod');
            if (!src) return { pass: false, detail: '找不到 function WebMethod（可能被重命名），A12 需人工复核' };
            var iErr = src.search(/error\s*:\s*function/);
            if (iErr < 0) return { pass: false, detail: 'WebMethod 里没有 error 回调：接口失败时拿不到任何提示（A12 需人工复核）' };

            var errSrc = src.slice(iErr);
            if (/alert\s*\([^;]*responseText/.test(errSrc)) {
                return {
                    pass: false,
                    detail: 'WebMethod 的 error 回调仍把 xhr.responseText 拼进 alert：服务端堆栈 / SQL 片段 / 连接串会直接弹给用户（优化点 A12 / C3）'
                };
            }
            if (!/console\.error\s*\(/.test(errSrc)) {
                return { pass: false, detail: 'WebMethod 的 error 回调没有 console.error：完整错误信息既不上报也无处可查（优化点 A12）' };
            }
            return { pass: true, detail: 'WebMethod 不再改全局 ajaxSetup；错误只给状态码 + 方法名，完整信息进 console（A12 已修）' };
        }
    });

    /* ==================================================================
     * 三之三、前端静态检查：滚动加载（优化点 A15）
     *   目标：从"点【后页】换一页"改成"滚动到底自动接下一批"，且追加时
     *         ① 不重建表头、不重画已显示的行（否则用户刚改的格子会被冲掉）；
     *         ② 条件/排序与第一次查询完全一致（否则滚出来的行和第 1 页不是同一结果集）；
     *         ③ 有底部占位行撑出滚动条长度（否则"滚到底才知道还有数据"，和 Google 表格的体感不同）。
     * ================================================================ */

    CASES.push({
        id: 'S28',
        group: '静态-脚本',
        kind: 'static',
        name: '滚动加载：Sheet 抽出 RenderRow，并提供 AppendRows / 底部占位行（A15）',
        expect: 'Cmsdn_Sheet.js 里 RenderRow(r,isBlankRow) 用 CreateTrEleAndCell1Obj()+CreateTdEle() 画行并打 isBlankRow；'
            + 'AppendRows(rowsData) 先 push 进 data_source 再调 RenderRow()；'
            + 'renderMs() 只通过 RenderRow() 画行、并调用 SetBottomSpacer() 刷新占位高度（不再 for(...<=this.rowCount...) 画满整页）',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.sheetJs);
            var code = stripComments(js);

            var srcRow = extractMember(code, 'RenderRow');
            if (!srcRow) {
                return { pass: false, detail: 'Cmsdn_Sheet.js 里找不到 RenderRow(r, isBlankRow)：全量重画和滚动追加没法共用一份渲染逻辑（A15）' };
            }
            if (!/CreateTrEleAndCell1Obj\s*\(/.test(srcRow) || !/CreateTdEle\s*\(/.test(srcRow)) {
                return { pass: false, detail: 'RenderRow 没有用 CreateTrEleAndCell1Obj()/CreateTdEle() 建 DOM：追加出来的行会缺事件绑定 / o_columns 属性' };
            }
            if (!/attr\s*\(\s*['"]isBlankRow['"]/.test(srcRow)) {
                return { pass: false, detail: 'RenderRow 没给空白行打 isBlankRow：粘贴与只读列判断（按 isBlankRow 放行）会失效' };
            }
            if (!/this\.blankRowElem\s*=\s*tr/.test(srcRow)) {
                return { pass: false, detail: 'RenderRow 没把空白行记到 blankRowElem：AppendRows() 摘不掉旧空白行，追加后中间会多一行空白、首行还会重复' };
            }



            var srcAppend = extractMember(code, 'AppendRows');
            if (!srcAppend) {
                return { pass: false, detail: '找不到 Sheet.AppendRows(rowsData)：滚动加载缺"只追加、不重画"的入口（A15）' };
            }
            if (!/data_source\s*\.push\s*\(/.test(srcAppend)) {
                return { pass: false, detail: 'AppendRows 没把新行写进 data_source：导出 / 更新看到的数据会和屏幕上不一致' };
            }
            if (!/RenderRow\s*\(/.test(srcAppend)) {
                return { pass: false, detail: 'AppendRows 没调用 RenderRow()：追加的数据不会出现在表格里' };
            }

            var srcSpacer = extractMember(code, 'SetBottomSpacer');
            if (!srcSpacer) {
                return { pass: false, detail: '找不到 Sheet.SetBottomSpacer(restRows)：没有占位行，滚动条只等于"已加载行"，滚到底才知道还有没有数据（A15）' };
            }
            if (!/colSpan/.test(srcSpacer) || !/height/.test(srcSpacer)) {
                return { pass: false, detail: 'SetBottomSpacer 没用 colSpan/height 撑高度：占位行撑不出滚动条长度' };
            }

            var srcRender = extractMember(code, 'renderMs');
            if (!srcRender) return { pass: false, detail: '找不到 renderMs()（可能被重命名），A15 需人工复核' };
            if (!/RenderRow\s*\(/.test(srcRender)) {
                return { pass: false, detail: 'renderMs() 没有复用 RenderRow()：全量重画和追加两份渲染写法迟早漂移' };
            }
            if (!/SetBottomSpacer\s*\(/.test(srcRender)) {
                return { pass: false, detail: 'renderMs() 没调用 SetBottomSpacer()：重画后占位高度不会跟着"已加载行数"更新' };
            }
            if (/<=\s*this\.rowCount\s*;\s*r\+\+/.test(srcRender)) {
                return { pass: false, detail: 'renderMs() 还在按 this.rowCount 画满整页（附赠一堆空白行）：占位行会被这些空行顶到很远的地方' };
            }

            return { pass: true, detail: 'RenderRow / AppendRows / SetBottomSpacer 就位；renderMs() 只画"已加载行 + 1 行空白行"并刷新占位高度（A15 已修）' };
        }
    });

    CASES.push({
        id: 'S29',
        group: '静态-脚本',
        kind: 'static',
        name: '滚动加载：滚到占位区自动追加下一批，条件/排序与首次查询一致（A15）',
        expect: 'SheetDemoForTable.js 有 G_scrollLoad 开关（可被 MainParam[i].G_scrollLoad 关掉）、BindData 快照 whereObjs；'
            + 'loadMoreRows() 用同一套 GetTableInfoAndData 参数（pageSize=G_pageSize、whereObjs=G_lastWhereObjs、sortStr=#hidSort）并调 sheet.AppendRows()；'
            + 'checkScrollLoad() 用 bottomSpacer 判断且只认挂在文档上的占位行；bindScrollLoad() 绑 window 的 scroll.sheetLoad（命名空间，只绑一次）',
        run: async function (ctx) {
            var js = await ctx.fetchText(F.js);
            var code = stripComments(js);

            if (!/var\s+G_scrollLoad\s*=/.test(code)) {
                return { pass: false, detail: '没有 G_scrollLoad 开关：滚动加载没法一键关回"点【后页】才换页"（A15）' };
            }
            if (!/MainParam\[i\]\.G_scrollLoad/.test(code)) {
                return { pass: false, detail: 'G_scrollLoad 没接到 MainParam：各页签无法单独开关滚动加载' };
            }
            if (!/G_lastWhereObjs\s*=\s*whereObjs\.slice\s*\(/.test(code)) {
                return { pass: false, detail: 'BindData 没快照 whereObjs：追加时条件可能和第一页不一致（中途改过筛选框就会串数据）' };
            }

            var srcMore = extractFunction(code, 'loadMoreRows');
            if (!srcMore) return { pass: false, detail: '找不到 function loadMoreRows：滚到底不会自动加载（A15）' };
            var need = ['GetTableInfoAndData', 'AppendRows', 'whereObjs', 'sortStr', 'G_loadMoreRunning'];
            var miss = need.filter(function (k) { return srcMore.indexOf(k) < 0; });
            if (miss.length) {
                return { pass: false, detail: 'loadMoreRows 缺关键点：' + miss.join(', ') + '　→ 追加的参数/防重入和首次查询对不上（A15）' };
            }

            var srcCheck = extractFunction(code, 'checkScrollLoad');
            if (!srcCheck) return { pass: false, detail: '找不到 function checkScrollLoad：滚动事件不会触发加载（A15）' };
            if (srcCheck.indexOf('bottomSpacer') < 0) {
                return { pass: false, detail: 'checkScrollLoad 没按占位行（bottomSpacer）判断位置：追加后滚动条长度变了，触发时机就会漂' };
            }
            if (srcCheck.indexOf('document.body.contains') < 0) {
                return { pass: false, detail: 'checkScrollLoad 没校验占位行是否还在文档里：切页签/重画期间旧 spacer 的 rect 全是 0，会被误判成"滚到底"而白取数据' };
            }

            var srcBind = extractFunction(code, 'bindScrollLoad');
            if (!srcBind) return { pass: false, detail: '找不到 function bindScrollLoad：没有挂滚动监听（A15）' };
            if (!/['"]scroll\.sheetLoad['"]/.test(srcBind)) {
                return { pass: false, detail: '滚动监听没用命名空间 scroll.sheetLoad：脱/重绑只能靠 removeEventListener 原函数引用，容易漏解绑' };
            }

            return { pass: true, detail: 'G_scrollLoad 开关 + 条件快照 + loadMoreRows/checkScrollLoad/bindScrollLoad 就位（A15 已修）' };
        }
    });

    /* ==================================================================
     * 四、接口 / 数据契约（走 WebService_MsSqlserver.asmx，与页面同款参数）
     * ================================================================ */

    async function ensurePage(ctx, size) {
        var key = 'page' + size;
        if (!ctx.state[key]) ctx.state[key] = await fetchPage(ctx, { pageSize: size });
        return ctx.state[key];
    }

    CASES.push({
        id: 'A01',
        group: '接口-连通',
        kind: 'api',
        name: 'asmx 可访问（网络层）',
        expect: 'POST {asmx}/GetTableInfoAndData 能拿到 HTTP 200 且响应是 JSON',
        run: async function (ctx) {
            var r = await fetchPage(ctx, { pageSize: 1 });
            if (r.netError) {
                ctx.state.backendOk = false;
                return {
                    pass: false,
                    detail: '请求失败：' + r.netError + '　URL=' + r.url
                        + '　→ 本页必须和被调服务同站点：确认 ' + ctx.cfg.asmxBase + ' 是否真实存在（虚拟目录/大小写），以及浏览器是否被 CORS 或代理拦截'
                };
            }
            if (!r.ok) {
                ctx.state.backendOk = false;
                return { pass: false, detail: 'HTTP ' + r.status + '　URL=' + r.url + '　响应：' + squeeze(r.text, 300) };
            }
            if (r.parseError) {
                ctx.state.backendOk = false;
                return { pass: false, detail: '响应不是预期的 JSON：' + r.parseError };
            }
            ctx.state.backendOk = true;
            return { pass: true, detail: 'HTTP 200，' + r.ms + ' ms，URL=' + r.url };
        }
    });

    CASES.push({
        id: 'A02',
        group: '接口-连通',
        kind: 'api',
        name: 'GetTableInfoAndData 参数契约被接受',
        expect: 'DbKey/tableName/pageNumber/pageSize/whereObjs/sortStr 六个参数不报错，返回 {Table0,Table1,Table2}',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            if (!r.ok) return { pass: false, detail: 'HTTP ' + r.status + '：' + squeeze(r.text, 300) };
            if (typeof r.data === 'string') {
                return { pass: false, detail: '返回的是纯字符串 "' + squeeze(r.data, 40) + '"（页面里 WebMethod 也只在 error 分支才返回 "NG"）→ 后端吞掉了异常细节，前端只能显示"更新/查询失败"' };
            }
            var d = extract(r);
            if (!d) return { pass: false, detail: '返回结构不是对象：' + squeeze(JSON.stringify(r.data), 300) };
            var lack = ['Table0', 'Table1', 'Table2'].filter(function (k) { return !(k in d.raw); });
            if (lack.length) return { pass: false, detail: '缺少 ' + lack.join('/') + '：页面 BindData() 会直接取 arrTableInfoAndData["' + lack[0] + '"] 后报 undefined' };
            return { pass: true, detail: 'pageSize=10 调用成功（' + r.ms + ' ms），Table0/Table1/Table2 都在' };
        }
    });

    CASES.push({
        id: 'A03',
        group: '接口-数据',
        kind: 'api',
        name: 'Table0 列信息非空',
        expect: 'Table0 是数组且长度 > 0（表存在、当前登录有权限）',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d) return { pass: false, detail: '响应无法解析（见 A02）' };
            if (!d.cols) return { pass: false, detail: 'Table0 不是数组：' + squeeze(JSON.stringify(d.raw.Table0), 200) };
            if (!d.cols.length) {
                return { pass: false, detail: 'Table0 为空数组 → 表 ' + ctx.cfg.tableName + ' 在库 ' + ctx.cfg.dbKey + ' 里不存在，或当前登录没有 SELECT 权限；页面会渲染出一张没有列的空表' };
            }
            return { pass: true, detail: 'Table0 共 ' + d.cols.length + ' 列' };
        }
    });

    CASES.push({
        id: 'A04',
        group: '接口-数据',
        kind: 'api',
        name: '列信息字段齐全（ColumnName/DataType/IsPrimaryKey/DataLength）',
        expect: '每个列对象都有页面用到的字段（DataLength 用于长度校验，缺了会跳过校验）',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d || !d.cols || !d.cols.length) return { skip: 'Table0 为空（见 A03）' };
            var must = ['ColumnName', 'DataType', 'IsPrimaryKey'];
            var opt = ['DataLength'];
            var missMust = [], missOpt = [];
            d.cols.forEach(function (c) {
                must.forEach(function (k) { if (!(k in c)) missMust.push(c.ColumnName + '.' + k); });
                opt.forEach(function (k) { if (!(k in c)) missOpt.push(c.ColumnName + '.' + k); });
            });
            if (missMust.length) {
                return { pass: false, detail: '缺少字段：' + missMust.slice(0, 12).join(', ') + (missMust.length > 12 ? ' …共' + missMust.length + '处' : '') + '　→ 主键判断/类型校验会全部失效' };
            }
            if (missOpt.length) {
                return { pass: false, detail: '缺少 DataLength：' + missOpt.slice(0, 12).join(', ') + (missOpt.length > 12 ? ' …共' + missOpt.length + '处' : '') + '　→ UpdateData() 里 charLimitOf() 的最大长度校验会被静默跳过（超长值直接怼给数据库）' };
            }
            return { pass: true, detail: d.cols.length + ' 列的 4 个关键字段全部存在' };
        }
    });

    CASES.push({
        id: 'A05',
        group: '接口-数据',
        kind: 'api',
        name: '表存在主键',
        expect: 'Table0 中至少有 1 列 IsPrimaryKey = true（UpdRows 靠 key 定位行）',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d || !d.cols || !d.cols.length) return { skip: 'Table0 为空（见 A03）' };
            var pks = d.cols.filter(isPk).map(function (c) { return c.ColumnName; });
            if (!pks.length) {
                return { pass: false, detail: ctx.cfg.tableName + ' 没有主键：UpdRows 的 key 无列可填，更新会变成全表扫描或直接失败；页面上"修改后点更新"不可用（这也是 A16/A17 会跳过的原因）' };
            }
            return { pass: true, detail: '主键列：' + pks.join(', ') };
        }
    });

    CASES.push({
        id: 'A06',
        group: '接口-数据',
        kind: 'api',
        name: '表里出现的每个列类型都不会让 validateValue 抛异常',
        expect: '对 Table0 的每种 DataType 调一次真实 validateValue（值用 "1"），不允许 throw；清单外的类型走 default 放行',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d || !d.cols || !d.cols.length) return { skip: 'Table0 为空（见 A03）' };
            var fn = await ensureValidateValue(ctx);

            var seen = {}, types = [], thrown = [], passthrough = [];
            d.cols.forEach(function (c) {
                var t = String(c.DataType || '').toLowerCase();
                if (seen[t]) return;
                seen[t] = 1;
                types.push(t);
                var res = tryCall(fn, t, '1');
                if (!res.ok) thrown.push(t + ' → ' + res.name + ': ' + res.error);
                else if (TYPE_HANDLED.indexOf(t) < 0) passthrough.push(t);
            });

            if (thrown.length) {
                return {
                    pass: false,
                    detail: '这些类型一调用 validateValue 就抛异常：' + thrown.join('；')
                        + '　→ 页面上改这些列再点【更新】，整次更新会中断、遮罩不关（A2 回归 · S07）'
                };
            }
            return {
                pass: true,
                detail: '类型分布：' + types.join(', ')
                    + (passthrough.length
                        ? '；其中 ' + passthrough.join(', ') + ' 不在已知清单内，validateValue 直接放行（非法值由数据库拒绝，页面不拦）'
                        : '；全部在 validateValue 的已知类型清单内')
            };
        }
    });

    CASES.push({
        id: 'A07',
        group: '接口-数据',
        kind: 'api',
        name: '字符串列都有有效的 DataLength（字符数口径）',
        expect: 'char/varchar/nchar/nvarchar 列的 DataLength 应是数字（服务端已把 n 类型换算成字符数，不含 text/ntext/xml）；0/null 表示不限，超长值会直接怼给数据库',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d || !d.cols || !d.cols.length) return { skip: 'Table0 为空（见 A03）' };
            // text/ntext/xml 的 DataLength 是内部指针长度（常见 16），不代表字符上限，这里不参与判断
            var LOB_CHAR = ['text', 'ntext', 'xml'];
            var chars = d.cols.filter(function (c) {
                var t = String(c.DataType || '').toLowerCase().split('(')[0].trim();
                return TYPE_CHAR.indexOf(t) >= 0 && LOB_CHAR.indexOf(t) < 0;
            });
            if (!chars.length) return { pass: true, detail: '表里没有需要字符长度校验的字符串列，长度校验不适用' };

            var noLen = chars.filter(function (c) {
                var v = c.DataLength;
                return v == null || v === '' || isNaN(Number(v));
            }).map(function (c) { return c.ColumnName + '(' + c.DataType + ')'; });

            if (noLen.length) {
                return {
                    pass: false,
                    detail: '这些字符串列没有可用的 DataLength：' + noLen.join(', ')
                        + '　→ 页面的字符长度校验被静默跳过，超长值会一路怼到数据库（报错信息对用户不友好 · A2-b / A04）'
                };
            }

            var unlimited = chars.filter(function (c) { return !(Number(c.DataLength) > 0); })
                .map(function (c) { return c.ColumnName; });
            return {
                pass: true,
                detail: '字符串列 ' + chars.length + ' 个，DataLength 都是数字'
                    + (unlimited.length ? '；其中 ' + unlimited.join(', ') + ' 为 0（不限长度，页面不做字符数校验）' : '')
            };
        }
    });

    CASES.push({
        id: 'A08',
        group: '接口-数据',
        kind: 'api',
        name: 'Table2[0].cnt 是数字（总行数）',
        expect: '页面用 Math.ceil(arrCount[0]["cnt"]) 算总页数，必须是数字',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d) return { skip: '响应无法解析（见 A02）' };
            if (!d.cnt) return { pass: false, detail: 'Table2 是空数组：页面 arrCount[0]["cnt"] 会抛 TypeError（Cannot read properties of undefined）' };
            var v = d.cnt.cnt;
            if (v == null || isNaN(Number(v))) return { pass: false, detail: 'Table2[0].cnt = ' + JSON.stringify(v) + ' 不是数字；页面算出的总页数会是 NaN，页码栏显示 NaN' };
            var total = Number(v);
            var pages = Math.ceil(total / 10);
            return { pass: true, detail: '总行数 cnt=' + total + '（pageSize=10 → ' + pages + ' 页）' };
        }
    });

    CASES.push({
        id: 'A09',
        group: '接口-数据',
        kind: 'api',
        name: '单页返回行数不超过 pageSize',
        expect: 'pageSize=10 时 Table1.length ≤ 10，且等于 min(10, 总行数)',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d || !d.rows) return { skip: 'Table1 不可用（见 A02）' };
            var total = d.cnt ? Number(d.cnt.cnt) : null;
            var expectRows = total == null ? null : Math.min(10, total);
            if (d.rows.length > 10) {
                return { pass: false, detail: '请求 pageSize=10，却返回了 ' + d.rows.length + ' 行：后端忽略了 pageSize，大表会一次吐回全部数据（前端渲染 + 内存都会被拖死，优化点 B 类性能问题）' };
            }
            if (expectRows != null && d.rows.length !== expectRows) {
                return { pass: false, detail: '期望 ' + expectRows + ' 行（min(10, 总行数 ' + total + ')），实际 ' + d.rows.length + ' 行：分页参数或 COUNT 与数据不一致' };
            }
            return { pass: true, detail: '返回 ' + d.rows.length + ' 行（总 ' + (total == null ? '?' : total) + ' 行）' };
        }
    });

    CASES.push({
        id: 'A10',
        group: '接口-数据',
        kind: 'api',
        name: 'Table1 行的键与 Table0 列名一一对应',
        expect: '每行对象的属性名集合 == Table0 的 ColumnName 集合（页面按下标/列名双向取值）',
        run: async function (ctx) {
            var r = await ensurePage(ctx, 10);
            var d = extract(r);
            if (!d || !d.rows || !d.rows.length) return { skip: '没有数据行（见 A09 / A08）' };
            var names = colNames(d.cols);
            var extra = {}, missing = {};
            d.rows.slice(0, 5).forEach(function (row) {
                Object.keys(row).forEach(function (k) { if (names.indexOf(k) < 0) extra[k] = 1; });
                names.forEach(function (k) { if (!(k in row)) missing[k] = 1; });
            });
            var ex = Object.keys(extra), mi = Object.keys(missing);
            if (ex.length || mi.length) {
                return {
                    pass: false,
                    detail: (mi.length ? '数据行缺少列：' + mi.slice(0, 10).join(', ') + '　' : '')
                        + (ex.length ? '数据行多出列：' + ex.slice(0, 10).join(', ') : '')
                        + '　→ 表头与单元格错位，或 BindMsData() 取值拿到 undefined'
                };
            }
            return { pass: true, detail: '抽查 ' + Math.min(5, d.rows.length) + ' 行，键集合与 ' + names.length + ' 个列名完全一致' };
        }
    });

    CASES.push({
        id: 'A11',
        group: '接口-数据',
        kind: 'api',
        name: '分页不重复：第 1 页与第 2 页没有相同行',
        expect: 'pageSize=5 时两页按主键拼接的键集合无交集（排序稳定）',
        run: async function (ctx) {
            var p5 = await ensurePage(ctx, 5);
            var d1 = extract(p5);
            if (!d1 || !d1.cols) return { skip: '拿不到列信息（见 A03）' };
            var total = d1.cnt ? Number(d1.cnt.cnt) : 0;
            if (total <= 5) return { skip: '总行数 ' + total + ' ≤ 5，没有第 2 页可比' };
            var pks = colNames(d1.cols.filter(isPk));
            var r2 = await fetchPage(ctx, { pageNumber: 2, pageSize: 5 });
            var d2 = extract(r2);
            if (!r2.ok || !d2 || !d2.rows) return { pass: false, detail: '第 2 页取不到数据：' + squeeze(r2.text || r2.netError, 200) };
            if (!d1.rows || !d1.rows.length) return { pass: false, detail: '第 1 页没有数据' };
            var cols = pks.length ? pks : Object.keys(d1.rows[0]);
            function keyOf(row) { return cols.map(function (k) { return String(row[k]); }).join('\u0001'); }
            var set1 = {};
            d1.rows.forEach(function (r) { set1[keyOf(r)] = 1; });
            var dup = d2.rows.filter(function (r) { return set1[keyOf(r)]; });
            if (dup.length) {
                return {
                    pass: false,
                    detail: dup.length + ' 行同时出现在第 1、2 页：ORDER BY 不稳定（没按主键排序）→ 翻页会重复/漏数据；示例：'
                        + cols.map(function (k) { return k + '=' + dup[0][k]; }).join(', ')
                };
            }
            return { pass: true, detail: '按 ' + (pks.length ? '主键' : '全部列') + ' 比较，两页无重复（' + cols.join('+') + '）' };
        }
    });

    CASES.push({
        id: 'A12',
        group: '接口-数据',
        kind: 'api',
        name: '过滤条件（whereObjs）真的生效',
        expect: '用某列的实际值做过滤，返回的每一行该列都包含该值，且行数不超过总数',
        run: async function (ctx) {
            var p5 = await ensurePage(ctx, 5);
            var d = extract(p5);
            if (!d || !d.cols || !d.rows || !d.rows.length) return { skip: '没有数据行可比对' };
            var total = d.cnt ? Number(d.cnt.cnt) : null;
            var row = d.rows[0];
            var target = null;
            var strTypes = ['varchar', 'nvarchar', 'char', 'nchar', 'text', 'ntext'];
            var cands = d.cols.filter(function (c) {
                return !isPk(c) && strTypes.indexOf(String(c.DataType || '').toLowerCase()) >= 0;
            });
            cands.forEach(function (c) {
                if (target) return;
                var v = row[c.ColumnName];
                if (v == null || String(v) === '') return;
                target = { col: c.ColumnName, val: String(v) };
            });
            if (!target) {
                return { skip: '第一行没有可用的非空字符串列，跳过过滤测试（避免数值列 LIKE/等值语义差异造成误判）' };
            }
            var r = await fetchPage(ctx, { pageSize: 5, whereObjs: [[target.col, target.val]] });
            if (!r.ok) return { pass: false, detail: '带过滤条件请求失败：HTTP ' + r.status + ' ' + squeeze(r.text, 200) };
            var df = extract(r);
            if (!df || !df.rows) return { pass: false, detail: '带过滤条件时返回结构异常' };
            if (df.rows.length > 5) return { pass: false, detail: '过滤后仍返回 ' + df.rows.length + ' 行（> pageSize 5），分页被绕过' };
            if (df.rows.length === 0) return { pass: false, detail: '用 ' + target.col + '=' + target.val + ' 过滤后 0 行，而该值明明来自第一行：过滤条件没生效' };
            var off = df.rows.filter(function (x) {
                var v = x[target.col];
                return v == null || String(v).indexOf(target.val) < 0;
            });
            if (off.length) {
                return { pass: false, detail: off.length + '/' + df.rows.length + ' 行不满足 ' + target.col + ' 包含 "' + target.val + '"：条件被忽略，用户过滤后仍看到无关数据' };
            }
            return { pass: true, detail: target.col + ' 含 "' + target.val + '" → ' + df.rows.length + ' 行全部命中' + (total == null ? '' : '（全表 ' + total + ' 行）') };
        }
    });

    CASES.push({
        id: 'A13',
        group: '接口-安全',
        kind: 'api',
        name: '非法过滤参数不应泄露 SQL 异常',
        expect: '列名/值里带引号或 OR 1=1 时，服务应安全地返回空或业务错误，不能把 SqlException 原文抛回前端',
        run: async function (ctx) {
            var p5 = await ensurePage(ctx, 5);
            var d = extract(p5);
            if (!d || !d.cols || !d.cols.length) return { skip: '拿不到列信息（见 A03）' };
            var col = d.cols[0].ColumnName;
            var probes = [
                { name: '列名注入', obs: [['x] OR 1=1--', '1']] },
                { name: '值注入', obs: [[col, "' OR 1=1--"]] }
            ];
            var leaks = [], notes = [];
            for (var i = 0; i < probes.length; i++) {
                var p = probes[i];
                var r = await fetchPage(ctx, { pageSize: 5, whereObjs: p.obs });
                var txt = r.text || '';
                var leak = r.status >= 500
                    || /System\.Data\.SqlClient|SqlException|Incorrect syntax|unclosed quotation|Invalid column name|Syntax error|OLE DB/i.test(txt);
                if (leak) {
                    leaks.push(p.name + ' → HTTP ' + r.status + '：' + squeeze(txt, 180));
                } else {
                    var dd = extract(r);
                    notes.push(p.name + ' → HTTP ' + r.status + '，' + ((dd && dd.rows) ? dd.rows.length + ' 行' : '无数据'));
                }
            }
            if (leaks.length) {
                return {
                    pass: false,
                    detail: leaks.join('　|　')
                        + '　→ 说明后端在拼 SQL 且把异常原文回传：既有注入面，也把库结构/语句暴露出来（A12 修好之后页面只弹"通信失败(状态码)"，但完整原文仍会进浏览器 console，运维日志里也会留）'
                };
            }
            return { pass: true, detail: '两种探测都被安全处理：' + notes.join('；') };
        }
    });

    CASES.push({
        id: 'A14',
        group: '接口-数据',
        kind: 'api',
        name: 'pageSize=0 的语义是"取全部"',
        expect: '页面下拉框第一项就是 0，此时 Table1 行数应等于总行数（总行数 ≤ 500 时才验证）',
        run: async function (ctx) {
            var p10 = await ensurePage(ctx, 10);
            var d = extract(p10);
            if (!d || !d.cnt) return { skip: '拿不到总行数（见 A08）' };
            var total = Number(d.cnt.cnt);
            if (isNaN(total)) return { skip: 'cnt 不是数字（见 A08）' };
            if (total > 500) return { skip: '总行数 ' + total + ' > 500，为避免一次性拉全表，本用例跳过' };
            var r = await fetchPage(ctx, { pageSize: 0 });
            if (!r.ok) return { pass: false, detail: 'pageSize=0 请求失败：HTTP ' + r.status + ' ' + squeeze(r.text, 200) };
            var d0 = extract(r);
            if (!d0 || !d0.rows) return { pass: false, detail: 'pageSize=0 返回结构异常' };
            if (d0.rows.length !== total) {
                return { pass: false, detail: 'pageSize=0 返回 ' + d0.rows.length + ' 行，但 cnt=' + total + '：页面上选"0"时页码算 ceil(cnt/cnt)=1，数据却对不上' };
            }
            return { pass: true, detail: 'pageSize=0 → ' + d0.rows.length + ' 行（与 cnt 一致）' };
        }
    });

    CASES.push({
        id: 'A15',
        group: '接口-数据',
        kind: 'api',
        name: '宽表规模检查（列数 × 行数）',
        expect: '列数 ≤ 40（Cmsdn_Sheet 每格绑 8 个监听，列多行多时翻页会明显卡）',
        run: async function (ctx) {
            var p10 = await ensurePage(ctx, 10);
            var d = extract(p10);
            if (!d || !d.cols) return { skip: '拿不到列信息（见 A03）' };
            var colLen = d.cols.length;
            var cells = colLen * 30;
            if (colLen > 40) {
                return {
                    pass: false,
                    detail: ctx.cfg.tableName + ' 有 ' + colLen + ' 列：按默认每页 30 行算是 ' + cells + ' 个单元格 × 8 个事件监听 ≈ '
                        + (cells * 8) + ' 个监听器，每次翻页重建表格都会卡（优化点 B1）'
                };
            }
            return { pass: true, detail: colLen + ' 列，每页 30 行约 ' + cells + ' 个单元格（约 ' + (cells * 8) + ' 个监听器）' };
        }
    });

    /* ==================================================================
     * 五、写库用例（默认不跑，需在页面上勾选；只做幂等写入，不改变数据）
     * ================================================================ */

    async function pickWriteTarget(ctx) {
        var p5 = await ensurePage(ctx, 5);
        var d = extract(p5);
        if (!d || !d.cols || !d.rows || !d.rows.length) return { skip: '表里没有数据，无法测试 UpdRows' };
        var pks = colNames(d.cols.filter(isPk));
        if (!pks.length) return { skip: '没有主键，UpdRows 无法定位行（见 A05）' };
        var row = d.rows[0];
        var key = {};
        pks.forEach(function (k) { key[k] = row[k]; });
        var value = {};
        d.cols.forEach(function (c) {
            var v = row[c.ColumnName];
            value[c.ColumnName] = (v == null) ? '' : v;
        });
        return { d: d, pks: pks, row: row, key: key, value: value };
    }

    CASES.push({
        id: 'A16',
        group: '写库-幂等',
        kind: 'write',
        name: 'UpdRows 幂等更新（把原值写回原值）',
        expect: '返回不是 "NG"，且回读后该行数据（除 ins_/upd_ 审计列）完全不变',
        run: async function (ctx) {
            var t = await pickWriteTarget(ctx);
            if (t.skip) return { skip: t.skip };
            var r = await ctx.api('UpdRows', {
                user_id: 'test',
                DbKey: ctx.cfg.dbKey,
                tableName: ctx.cfg.tableName,
                updData: [{ key: t.key, value: t.value }]
            });
            if (r.netError) return { pass: false, detail: 'UpdRows 请求失败：' + r.netError };
            if (!r.ok) return { pass: false, detail: 'UpdRows 返回 HTTP ' + r.status + '：' + squeeze(r.text, 300) };
            var rv = r.data;
            if (String(rv).toUpperCase() === 'NG') {
                return { pass: false, detail: 'UpdRows 返回 "NG"：页面 UpdateData() 里这个分支什么也不提示（只有非 NG 才 alert("更新完了")），用户会以为已保存却没落库' };
            }
            var w = t.pks.map(function (k) { return [k, t.row[k]]; });
            var rb = await fetchPage(ctx, { pageSize: 5, whereObjs: w });
            var dr = extract(rb);
            if (!dr || !dr.rows || !dr.rows.length) {
                return { pass: false, detail: '更新后按主键 ' + JSON.stringify(t.key) + ' 回读不到该行：数据被改动或删除' };
            }
            var after = null;
            dr.rows.forEach(function (x) {
                if (after) return;
                var same = t.pks.every(function (k) { return String(x[k]) === String(t.row[k]); });
                if (same) after = x;
            });
            if (!after) return { pass: false, detail: '回读结果里找不到主键匹配的行（过滤条件可能没生效，见 A12）' };
            var diffs = [];
            t.d.cols.forEach(function (c) {
                var n = c.ColumnName;
                if (AUDIT_COLS.indexOf(n) >= 0) return;
                var a = after[n], b = t.row[n];
                if (String(a == null ? '' : a) !== String(b == null ? '' : b)) {
                    diffs.push(n + '：' + JSON.stringify(b) + ' → ' + JSON.stringify(a));
                }
            });
            if (diffs.length) {
                return { pass: false, detail: '幂等写入原值后数据反而变了（' + diffs.length + ' 列）：' + diffs.slice(0, 8).join('；') + '　→ 后端对 value 里没有的列做了 SET NULL，或类型转换丢精度' };
            }
            return { pass: true, detail: 'UpdRows 返回 ' + JSON.stringify(rv) + '，回读该行 ' + t.d.cols.length + ' 列与写入前一致（审计列不比对）' };
        }
    });

    CASES.push({
        id: 'A17',
        group: '写库-幂等',
        kind: 'write',
        name: 'UpdRows 用不存在的主键不应改动数据',
        expect: 'key 指向不存在的行时返回 NG 或影响 0 行，总行数与原有数据都不变',
        run: async function (ctx) {
            var t = await pickWriteTarget(ctx);
            if (t.skip) return { skip: t.skip };
            var before = t.d.cnt ? Number(t.d.cnt.cnt) : null;
            var fakeKey = {};
            t.pks.forEach(function (k) { fakeKey[k] = '__NO_SUCH_KEY_' + Date.now(); });
            var r = await ctx.api('UpdRows', {
                user_id: 'test',
                DbKey: ctx.cfg.dbKey,
                tableName: ctx.cfg.tableName,
                updData: [{ key: fakeKey, value: t.value }]
            });
            var rr = await fetchPage(ctx, { pageSize: 1 });
            var da = extract(rr);
            var cntAfter = (da && da.cnt) ? Number(da.cnt.cnt) : null;
            if (before != null && cntAfter != null && cntAfter !== before) {
                return {
                    pass: false,
                    detail: '用不存在的主键更新后，总行数从 ' + before + ' 变成 ' + cntAfter + '：后端把"定位不到行"当成了新增/无条件更新，这类误操作会直接在正式库产生垃圾数据'
                };
            }
            var note = r.netError ? r.netError : ('HTTP ' + r.status + '，返回 ' + squeeze(JSON.stringify(r.data), 60));
            if (!r.ok) {
                return { pass: true, detail: '数据未被改动（总行数仍为 ' + cntAfter + '）；后端返回 ' + note + '　→ 安全但异常未做友好封装，前端会看到整段服务器错误' };
            }
            return { pass: true, detail: '数据未被改动（总行数仍为 ' + cntAfter + '），后端返回 ' + note };
        }
    });

    global.SHEET_TEST_CASES = CASES;
})(window);
