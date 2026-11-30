/* runner.js - 测试台执行引擎（原生 JS，不依赖 jQuery） */
(function () {
    'use strict';

    var CASES = window.SHEET_TEST_CASES || [];
    var results = Object.create(null);
    var state = {};
    var ctx = null;
    var running = false;

    function $(id) { return document.getElementById(id); }

    function now() {
        return (window.performance && window.performance.now) ? window.performance.now() : Date.now();
    }

    function nextTick() {
        return new Promise(function (resolve) { setTimeout(resolve, 0); });
    }

    function escHtml(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /* ------------------------------------------------------------------
     * 读取配置区
     * ---------------------------------------------------------------- */
    function readCfg() {
        return {
            asmxBase: $('asmxBase').value.trim(),
            dbKey: $('dbKey').value.trim(),
            tableName: $('tableName').value.trim(),
            includeWrite: $('includeWrite').checked
        };
    }

    /* ------------------------------------------------------------------
     * 调用 WebService_MsSqlserver.asmx
     *   契约与 Cmsdn_Sheet.js 的 WebMethod 完全一致：
     *     POST {asmx}/{method}   Content-Type: application/json;charset=utf-8
     *     响应：{ "d": "<json 字符串 或 普通字符串>" }
     *   区别：这里用 fetch + async/await，异步不锁 UI，且不弹 alert，
     *        把 HTTP 状态码 / 原始响应文本都交给用例自己判定。
     * ---------------------------------------------------------------- */
    function buildUrl(cfg, method) {
        var base = (cfg.asmxBase || '').replace(/\s+/g, '');
        if (!/\.asmx$/i.test(base)) {
            base = base.replace(/\.asmx.*$/i, '') + '.asmx';
        }
        return base + '/' + method;
    }

    function parseAsmxPayload(text) {
        if (!text) return { data: null, error: '响应正文为空' };
        var outer;
        try {
            outer = JSON.parse(text);
        } catch (e) {
            return { data: null, error: '响应不是 JSON（多半是 ASP.NET 错误页）：' + text.replace(/\s+/g, ' ').slice(0, 300) };
        }
        var d = (outer && typeof outer === 'object' && Object.prototype.hasOwnProperty.call(outer, 'd')) ? outer.d : outer;
        if (typeof d === 'string') {
            try { return { data: JSON.parse(d) }; } catch (e2) { return { data: d }; }
        }
        return { data: d };
    }

    async function apiCall(cfg, method, payload) {
        var url = buildUrl(cfg, method);
        var ctrl = window.AbortController ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 60000) : null;
        var t0 = now();
        try {
            var res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
                body: JSON.stringify(payload || {}),
                cache: 'no-store',
                signal: ctrl ? ctrl.signal : undefined
            });
            var text = await res.text();
            if (timer) clearTimeout(timer);
            var parsed = parseAsmxPayload(text);
            return {
                ok: res.ok,
                status: res.status,
                text: text,
                data: parsed.data,
                parseError: parsed.error,
                ms: Math.round(now() - t0),
                url: url
            };
        } catch (e) {
            if (timer) clearTimeout(timer);
            var msg = (e && e.name === 'AbortError')
                ? '请求超时（60s）'
                : ((e && e.message) ? e.message : String(e));
            return { ok: false, status: 0, text: '', data: null, netError: msg, ms: Math.round(now() - t0), url: url };
        }
    }

    async function fetchText(relPath) {
        var res = await fetch(relPath, { cache: 'no-store' });
        if (!res.ok) throw new Error('读取 ' + relPath + ' 失败：HTTP ' + res.status + '（本页需放在站点子目录 _test/ 下）');
        return await res.text();
    }

    /* ------------------------------------------------------------------
     * 一览表渲染
     * ---------------------------------------------------------------- */
    function buildRows() {
        var tb = $('caseRows');
        var html = '';
        CASES.forEach(function (c) {
            html += '<tr data-id="' + escHtml(c.id) + '">'
                + '<td class="no">' + escHtml(c.id) + '</td>'
                + '<td class="grp">' + escHtml(c.group) + '</td>'
                + '<td class="name">' + escHtml(c.name) + '</td>'
                + '<td class="expect">' + escHtml(c.expect) + '</td>'
                + '<td class="state"><span class="pill">未运行</span></td>'
                + '<td class="ms"></td>'
                + '<td class="detail"></td>'
                + '</tr>';
        });
        tb.innerHTML = html;
        $('cTotal').textContent = CASES.length;
        refreshSummary(CASES);
    }

    function rowOf(id) {
        return $('caseRows').querySelector('tr[data-id="' + id + '"]');
    }

    function paint(id) {
        var tr = rowOf(id);
        if (!tr) return;
        var r = results[id] || { status: 'idle', detail: '', ms: 0 };
        tr.className = r.status === 'idle' ? '' : ('s-' + r.status);
        var pill = tr.querySelector('.state .pill');
        var label = { idle: '未运行', running: '运行中', pass: 'PASS', fail: 'FAIL', skip: 'SKIP' }[r.status] || r.status;
        pill.textContent = label;
        pill.className = 'pill' + (r.status === 'idle' ? '' : ' ' + r.status);
        tr.querySelector('.ms').textContent = r.ms ? (r.ms + ' ms') : '';
        var d = tr.querySelector('.detail');
        d.textContent = r.detail || '';
        d.title = r.detail || '';
    }

    function refreshSummary(list) {
        var pass = 0, fail = 0, skip = 0, done = 0;
        list.forEach(function (c) {
            var st = (results[c.id] || {}).status;
            if (st === 'pass') { pass++; done++; }
            else if (st === 'fail') { fail++; done++; }
            else if (st === 'skip') { skip++; done++; }
        });
        $('cPass').textContent = pass;
        $('cFail').textContent = fail;
        $('cSkip').textContent = skip;

        var lamp = $('lamp');
        var verdict = $('verdict');
        lamp.className = 'lamp';
        verdict.className = 'verdict';
        if (done === 0) {
            verdict.textContent = '尚未运行';
        } else if (fail === 0) {
            lamp.classList.add('pass');
            verdict.classList.add('pass');
            verdict.textContent = '全部通过 ' + pass + ' / ' + list.length + (skip ? '（跳过 ' + skip + '）' : '');
        } else {
            lamp.classList.add('fail');
            verdict.classList.add('fail');
            verdict.textContent = fail + ' 个用例未通过（共 ' + list.length + '）';
        }
        $('progressBar').style.width = (list.length ? Math.round(done * 100 / list.length) : 0) + '%';
    }

    /* ------------------------------------------------------------------
     * 跳过规则
     * ---------------------------------------------------------------- */
    function preSkip(c, cfg) {
        if (c.kind === 'static' && window.location.protocol === 'file:') {
            return 'file:// 下浏览器禁止 fetch 读取本地文件，请用 http://站点/_test/TestCaseRunner.html 访问';
        }
        if (c.kind === 'write' && !cfg.includeWrite) {
            return '未勾选「包含写库用例」，已跳过（默认不改动数据库）';
        }
        if ((c.kind === 'api' || c.kind === 'write') && state.backendOk === false) {
            return '接口不可达，跳过（原因见 A01）';
        }
        return null;
    }

    function setButtons(enabled) {
        $('btnRunAll').disabled = !enabled;
        $('btnRunStatic').disabled = !enabled;
        $('btnReset').disabled = !enabled;
    }

    /* ------------------------------------------------------------------
     * 执行
     * ---------------------------------------------------------------- */
    async function run(filter) {
        if (running) return;
        running = true;
        setButtons(false);

        var cfg = readCfg();
        state = { backendOk: null, startedAt: new Date().toISOString() };
        ctx = {
            cfg: cfg,
            state: state,
            api: function (method, payload) { return apiCall(cfg, method, payload); },
            fetchText: fetchText
        };

        var list = CASES.filter(filter || function () { return true; });
        list.forEach(function (c) { results[c.id] = { status: 'idle', detail: '', ms: 0 }; paint(c.id); });
        refreshSummary(list);
        await nextTick();

        for (var i = 0; i < list.length; i++) {
            var c = list[i];
            var skipReason = preSkip(c, cfg);
            if (skipReason) {
                results[c.id] = { status: 'skip', detail: skipReason, ms: 0 };
                paint(c.id); refreshSummary(list); await nextTick();
                continue;
            }

            results[c.id] = { status: 'running', detail: '执行中…', ms: 0 };
            paint(c.id); refreshSummary(list); await nextTick();

            var t0 = now();
            var out;
            try {
                out = await c.run(ctx);
            } catch (e) {
                out = { pass: false, detail: '用例抛出异常：' + ((e && e.message) ? e.message : String(e)) };
            }
            var ms = Math.round(now() - t0);
            if (!out) out = { pass: false, detail: '用例没有返回结果对象' };

            if (out.skip) results[c.id] = { status: 'skip', detail: out.skip, ms: ms };
            else results[c.id] = { status: out.pass ? 'pass' : 'fail', detail: out.detail || '', ms: ms };

            paint(c.id); refreshSummary(list); await nextTick();
        }

        running = false;
        setButtons(true);
        refreshSummary(list);
        state.finishedAt = new Date().toISOString();
        state.list = list;
    }

    /* ------------------------------------------------------------------
     * 复制结果 JSON
     * ---------------------------------------------------------------- */
    function buildReport() {
        var list = state.list && state.list.length ? state.list : CASES;
        var rows = list.map(function (c) {
            var r = results[c.id] || { status: 'idle', detail: '', ms: 0 };
            return {
                id: c.id,
                group: c.group,
                name: c.name,
                expect: c.expect,
                status: r.status,
                ms: r.ms,
                detail: r.detail
            };
        });
        var pass = rows.filter(function (r) { return r.status === 'pass'; }).length;
        var fail = rows.filter(function (r) { return r.status === 'fail'; }).length;
        var skip = rows.filter(function (r) { return r.status === 'skip'; }).length;
        return {
            runner: 'TestCaseRunner',
            target: 'SheetDemoForTable / ' + $('dbKey').value.trim() + ' / ' + $('tableName').value.trim(),
            startedAt: state.startedAt || null,
            finishedAt: state.finishedAt || null,
            summary: { total: rows.length, pass: pass, fail: fail, skip: skip, verdict: fail === 0 ? 'GREEN' : 'RED' },
            cases: rows
        };
    }

    async function copyReport() {
        var json = JSON.stringify(buildReport(), null, 2);
        var btn = $('btnCopy');
        var old = btn.textContent;
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(json);
            } else {
                var ta = document.createElement('textarea');
                ta.value = json;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            btn.textContent = '已复制 ✔';
        } catch (e) {
            window.console.log(json);
            btn.textContent = '复制失败，已输出到控制台';
        }
        setTimeout(function () { btn.textContent = old; }, 1600);
    }

    function resetAll() {
        Object.keys(results).forEach(function (k) { delete results[k]; });
        CASES.forEach(function (c) { paint(c.id); });
        state = {};
        $('verdict').textContent = '尚未运行';
        $('verdict').className = 'verdict';
        $('lamp').className = 'lamp';
        $('progressBar').style.width = '0';
        refreshSummary(CASES);
    }

    /* ------------------------------------------------------------------
     * 初始化
     * ---------------------------------------------------------------- */
    function init() {
        if (!CASES.length) {
            $('bannerErr').style.display = 'block';
            $('bannerErr').textContent = '未加载到用例定义（test-cases.js 读取失败或 SHEET_TEST_CASES 为空）。';
            return;
        }
        buildRows();

        if (window.location.protocol === 'file:') {
            $('bannerErr').style.display = 'block';
            $('bannerErr').textContent = '当前用 file:// 打开，浏览器会拦截 fetch：静态用例将跳过、接口用例也可能失败。'
                + '请改用 IIS / Visual Studio 站点地址访问本页，例如 http://localhost/_test/TestCaseRunner.html';
        }

        $('btnRunAll').addEventListener('click', function () { run(null); });
        $('btnRunStatic').addEventListener('click', function () {
            run(function (c) { return c.kind === 'static'; });
        });
        $('btnCopy').addEventListener('click', copyReport);
        $('btnReset').addEventListener('click', resetAll);

        $('tableName').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') run(null);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
