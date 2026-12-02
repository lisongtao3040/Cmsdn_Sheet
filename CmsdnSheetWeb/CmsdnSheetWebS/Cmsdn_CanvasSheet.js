/* ==================================================================
 * Cmsdn_CanvasSheet.js —— Canvas 版表格引擎（Google Sheets 风格）
 *
 *   与原来的 Cmsdn_Sheet.js 彻底无关：不引用、不被引用，两套可以并存。
 *
 *   设计要点：
 *     ① 数据与画面分离。rows / columns 只是普通对象数组，画面 100% 由 canvas
 *        像素绘制；DOM 里只有 1 个 <canvas> + 1 个“就地编辑”浮层 textarea
 *        （浮层只为拿到光标和输入法，不参与表格渲染 —— Google Sheets 也是这样）。
 *     ② 虚拟化。只画视口内的行 / 列（上下各多画 2 行做过扫），10 万行也不掉帧。
 *     ③ 自绘滚动条。不靠 DOM 撑高度（浏览器对元素高度有上限，约 3300 万 px），
 *        所以“总行数”可以任意大；滚动条长度就是 视口/总行数 的真实比例，
 *        “滚到底触发加载下一批”不再需要占位行去凑高度。
 *     ④ 冻结区。表头行 + 筛选行 + 行号列不随滚动移动，和 Google Sheets 一致。
 *     ⑤ 交互。单击 / 拖选 / Shift 扩选 / 方向键 / PageUp·Down / Ctrl+A /
 *        Ctrl+C / Ctrl+V / Ctrl+Z（撤销）/ Ctrl+Y（重做）/ Delete / F2 / 双击编辑 /
 *        列宽拖拽 / 表头点击排序（升序 → 降序 → 不排序）。筛选行（表头下面那行）里
 *        % 是通配符、''（两个单引号）表示空值；Enter 提交后从第一行重查。
 *
 *   对外 API（页面只认这些）：
 *     setColumns(cols) / setRows(rows) / appendRows(rows) / appendBlankRows(n)
 *     setTotalRows(n) / getTotalRows() / getRowCount() / getAllRows() / getRowData(r)
 *     getCellValue(r,c) / getCellOldValue(r,c) / setCellValue(r,c,v)
 *     getChanges() / clearChanges() / hasChanges()
 *     undo() / redo() / canUndo() / canRedo() / clearHistory()
 *     beginUndoGroup(label) / endUndoGroup()   把一串改动合成“一步撤销”
 *     getFilters() / setFilter(key,val) / clearFilters()
 *     setSortState(key,dir) / getSortState()
 *     getSelection() / setSelection(r1,c1,r2,c2) / selectAll() / getSelectedRows()
 *     getColumnIndexByKey(key) / setColumnWidth(c,w) / resetColumnWidths()
 *     autoFitColumns(opt)                       按内容自适应列宽（标题 + 已加载行）
 *     getRowHeight(r) / setRowHeightAt(r,h) / resetRowHeights(h)
 *     autoFitRowHeight(r) / autoFitAllRows() / setAutoRowHeight(v) / setWrapText(v)
 *     scrollToRow(r) / needsMoreRows() / getVisibleRowRange()
 *     pasteText(text, growMode)                 粘 TSV；行不够默认补空白行，growMode='none' 时严格不补
 *     setLoading(v) / setEmptyText(s) / resize() / refresh() / focus() / destroy()
 *
 *   回调（options 里传，全部可选）：
 *     onCellChange(row, col, value, oldValue)
 *     onFilterChange(colKey, value)
 *     onSort(colKey, dir)                 dir: 'ASC' | 'DESC' | ''
 *     onScroll(sheet)                     滚轮 / 拖滚动条 / 键盘滚动之后
 *     onSelectionChange(range)
 *     onColumnResize(colKey, width)
 *     onRowResize(row, height)
 *     onEditStart(row, col)
 *     onPaste(n)                          粘贴成功写了 n 个格子
 *     onPasteNeedRows(needRows, text)     粘贴行数超过“已加载行”了：页面自己补行后再调
 *                                         pasteText(text,'none')（不接这个回调就自动补空白行）
 *     onUndo(label) / onRedo(label)       Ctrl+Z / Ctrl+Y 之后（label 是那一步的名字）
 *
 *   图片列（1.03 新增，只有显式声明 type:'image' 的列才会生效，老页面零影响）：
 *     列上：{ key:'qian', type:'image', width:56, readonly:true, sortable:false }
 *     行上：row.img = { qian: 'data:image/jpeg;base64,...' }   ← 图片地址单独放，
 *           row.data.qian 只存短文本（'[图]' / ''），换行计算与复制导出都不会碰 base64
 *     绘制：等比缩放居中（options.imageFit = 'contain'(默认) / 'cover'），
 *           Image 按 url 缓存（options.imageCacheMax 默认 200 条，超了整体清空）
 *     交互：双击图片列不进入文字编辑，改调 options.onImageDblClick(row, col, colDef)；
 *           F2 / 直接打字也不会进编辑区（图片没有“文字”可改）
 *
 *   主题 / 表头：
 *     · theme: { headerBg, headerText, headerBorder, gridColor, ... } —— 只传要改的，
 *       其余走 DEFAULT_THEME（例：#82a5ca 底 + 深色字 = 老式业务表头）
 *     · headerHeight（默认 34）/ headerFontSize（默认 0 = 跟随 fontSize，传 16 即大标题字）
 *     · 表头和数据行共用同一套列偏移 _colOffsets，所以“标题列宽”和“数据列宽”天然一致；
 *       页面若还有 HTML 做的标题行，就会和它错位 —— 统一交给表头画即可
 *
 *   行高 / 列宽：
 *     · 列宽：拖表头右边界；双击表头右边界或 autoFitColumns() = 按内容自适应
 *     · 行高：拖数据区的行分隔线（行号列里也能拖）；双击行分隔线 =
 *             该行按内容自适应；autoFitAllRows() = 全部行自适应
 *     · autoRowHeight=true（默认）时，内容比列宽长就自动换行并把行撑高
 *       （上限 maxRowHeight，默认 160）；关掉后行高恒为 rowHeight
 * ================================================================== */
(function (global) {
    'use strict';

    var DEFAULT_THEME = {
        bodyBg: '#ffffff',
        pendingBg: '#fbfbfc',
        gridColor: '#e3e5e8',
        headerBg: '#f8f9fa',
        headerText: '#3c4043',
        headerActiveBg: '#e8f0fe',
        headerActiveText: '#1a73e8',
        headerBorder: '#d7dade',
        filterBg: '#f1f3f4',
        filterText: '#202124',
        filterPlaceholder: '#9aa0a6',
        indexBg: '#f8f9fa',
        indexText: '#5f6368',
        indexActiveBg: '#e8f0fe',
        text: '#202124',
        readonlyBg: '#f5f5f5',
        readonlyText: '#80868b',
        newRowBg: '#fef7e0',
        dirtyMark: '#f9ab00',
        selFill: 'rgba(26,115,232,0.10)',
        selBorder: '#1a73e8',
        scrollTrack: 'rgba(0,0,0,0.04)',
        scrollThumb: 'rgba(0,0,0,0.26)',
        loadingBg: 'rgba(32,33,36,0.82)',
        loadingText: '#ffffff',
        emptyText: '#80868b'
    };

    /* 筛选行（表头下面那行）空格子里的提示文字：从长到短，按列宽自动挑一个放得下的。
     * 语义与服务端 / 老页面（Cmsdn_Sheet.js 的 placeholder）保持一致：
     *   %    通配符 —— 'ABC%' 前缀、'%ABC%' 包含、'%ABC' 后缀
     *   ''   两个单引号 —— 取“空值”
     * 列很窄时一路降级，最后只剩一个 %，至少还能提醒“这格能用通配符”。 */
    var FILTER_HINTS = [
        "筛选：% 通配，'' 为空",
        '筛选：% 通配',
        '% 为通配符',
        '% 通配',
        '%'
    ];

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    /* 单元格里不允许出现换行/制表符，否则 fillText 出来的位置会跑偏 */
    function toText(v) {
        return v == null ? '' : String(v).replace(/[\r\n\t]/g, ' ');
    }

    /* 按像素宽度截断并加省略号 */
    function fitText(ctx, text, maxWidth) {
        var s = toText(text);
        if (!s || maxWidth <= 6) return '';
        if (ctx.measureText(s).width <= maxWidth) return s;
        var dot = '…';
        var lo = 0, hi = s.length;
        while (lo < hi) {
            var mid = (lo + hi + 1) >> 1;
            if (ctx.measureText(s.slice(0, mid) + dot).width <= maxWidth) lo = mid;
            else hi = mid - 1;
        }
        return lo <= 0 ? dot : s.slice(0, lo) + dot;
    }

    /* 按像素宽度把文字折成多行（超出 maxLines 的行用省略号收尾）
     * 绝大多数单元格一次 measureText 就能判定“放得下”，只有真超宽的才逐字切 */
    function wrapText(ctx, text, maxWidth, maxLines) {
        var s = toText(text);
        if (!s) return [];
        if (maxWidth <= 8) return [fitText(ctx, s, maxWidth)];
        if (ctx.measureText(s).width <= maxWidth) return [s];

        var limit = Math.max(1, maxLines || 1);
        var out = [];
        var line = '';
        var i = 0;
        while (i < s.length) {
            var ch = s.charAt(i);
            var test = line + ch;
            if (ctx.measureText(test).width <= maxWidth) {
                line = test;
                i++;
                continue;
            }
            if (!line) { line = ch; i++; }     // 单字就超宽：硬切一个字
            out.push(line);
            line = '';
            if (out.length >= limit) {
                // 余下内容并进最后一行并加省略号
                out[limit - 1] = fitText(ctx, out[limit - 1] + s.slice(i), maxWidth);
                return out;
            }
        }
        if (line) out.push(line);
        return out;
    }

    function fillRoundRect(ctx, x, y, w, h, r) {
        if (w <= 0 || h <= 0) return;
        var rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.arcTo(x + w, y, x + w, y + rr, rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
        ctx.lineTo(x + rr, y + h);
        ctx.arcTo(x, y + h, x, y + h - rr, rr);
        ctx.lineTo(x, y + rr);
        ctx.arcTo(x, y, x + rr, y, rr);
        ctx.closePath();
        ctx.fill();
    }

    /* 行数据统一成 { data:{列:值}, old:{列:值}, isNew:bool }
     *   data = 当前值（用户可能改过）；old = 服务端来的原值（更新时做 key）
     *   img  = {列key: 图片url}，只给 col.type==='image' 的列用（不影响其它列） */
    function normalizeRow(src) {
        if (!src) return { data: {}, old: {}, isNew: false, img: null };
        if (src.data && typeof src.data === 'object' && !Array.isArray(src.data)) {
            return {
                data: src.data,
                old: src.old || Object.assign({}, src.data),
                isNew: !!src.isNew,
                img: src.img || null
            };
        }
        var copy = Object.assign({}, src);
        return { data: copy, old: Object.assign({}, copy), isNew: false, img: src.img || null };
    }

    class CanvasSheet {
        constructor(options) {
            var opt = options || {};
            this.opt = opt;

            this.container = opt.container;
            if (!this.container) throw new Error('CanvasSheet: options.container 必须传入容器元素');

            this.theme = Object.assign({}, DEFAULT_THEME, opt.theme || {});
            this.rowHeight = opt.rowHeight || 28;
            this.minRowHeight = Math.max(12, opt.minRowHeight || 20);
            this.maxRowHeight = Math.max(this.minRowHeight, opt.maxRowHeight || 160);
            /* 内容比列宽长 → 自动换行并把行撑高；关掉后行高恒为 rowHeight */
            this.wrapText = opt.wrapText !== false;
            this.autoRowHeight = opt.autoRowHeight !== false && this.wrapText;
            /* 自动行高只算前 N 行（滚动加载进来的新行照算，超过就不再算，防止大表卡死） */
            this.autoRowHeightMaxRows = Math.max(0, opt.autoRowHeightMaxRows == null ? 5000 : opt.autoRowHeightMaxRows);
            this.headerHeight = opt.headerHeight || 34;
            this.filterHeight = opt.filterHeight == null ? 30 : opt.filterHeight;
            this.indexWidth = opt.indexWidth || 64;
            this.showRowIndex = opt.showRowIndex !== false;
            this.showFilterRow = opt.showFilterRow !== false;
            /* 筛选行空提示文字（可覆盖）：从长到短，按列宽自动挑一个放得下的 */
            this.filterHints = (opt.filterHints && opt.filterHints.length)
                ? opt.filterHints.slice()
                : FILTER_HINTS;
            this.editable = opt.editable !== false;
            this.fontSize = opt.fontSize || 13;
            this.fontFamily = opt.fontFamily || '"Segoe UI", "Meiryo", "Microsoft YaHei", sans-serif';
            /* 表头字号：0 = 跟随 fontSize（默认，和以前完全一样）。
             * 老式业务表头（16px 加粗那种）传 16 即可，只影响 _paintHeader。 */
            this.headerFontSize = opt.headerFontSize || 0;
            this.sbSize = opt.scrollbarSize || 12;
            this.overscan = opt.overscan == null ? 2 : opt.overscan;
            this.emptyText = opt.emptyText || '没有数据';

            this.columns = [];             // [{key,title,width,align,type,readonly,sortable,infoIndex}]
            this.rows = [];                // [{data,old,isNew}]
            this.totalRows = 0;            // 服务端告知的全表行数（滚动条按它画）
            this.filters = {};             // {列key: 筛选文字}
            this.sortState = { key: '', dir: '' };

            this.scrollTop = 0;
            this.scrollLeft = 0;
            this.sel = { r1: 0, c1: 0, r2: 0, c2: 0 };   // (r1,c1)=活动单元格，(r2,c2)=拖动焦点
            this.anchor = { r: 0, c: 0 };
            this._dirty = {};              // "行:列" -> true（列是显示列下标）
            /* ---- 撤销 / 重做（Ctrl+Z / Ctrl+Y）：只记“改格子”和“追加空白行” ---- */
            this._undoStack = [];          // [{label, edits:[{r,c,from,to}], addedFrom, addedCount, totalRowsBefore}]
            this._redoStack = [];
            this._undoGroup = null;        // 正在合并的一组改动（null = 没在合并）
            this._undoMax = 200;           // 最多留多少步
            this._undoCellsMax = 200000;   // 一步最多记多少格（保护内存，超了这一步就不给撤销）
            this._applyingUndo = false;    // 正在撤销 / 重做：此时不再记录新历史
            this._colOffsets = [0];

            /* ---- 行高：稀疏覆盖 + 惰性前缀和 ---- */
            this._rowH = {};               // 行号 -> 该行高度（自动换行撑高 / 用户拖动）
            this._rowHManual = {};         // 行号 -> true（用户亲手拖过，自动行高不再覆盖）
            this._rowHCount = 0;           // _rowH 的条目数（0 时走 r*rowHeight 快路径）
            this._rowOffs = null;          // Float64Array，行顶内容坐标前缀和
            this._rowOffsN = -1;
            this._rowOffsDirty = true;
            this._linesCache = {};         // "行:列" -> 换行结果（绘制 + 行高共用）
            this._linesCount = 0;

            this._editing = null;
            this._drag = null;
            this._raf = 0;
            this._composing = false;
            this.loading = false;

            /* ---- 图片列（col.type / row.type === 'image'）----
             * 只有“显式声明成 image 的列”才会走 drawImage，其它列行为完全不变。
             * 单元格的值仍然是短文本（行对象上另存 row.img[列key] = 图片 url 或 base64），
             * 所以换行计算 / 复制粘贴 / 导出都不会碰到几万字符的 base64。 */
            this.imageCache = {};          // url -> Image
            this.imageCacheMax = Math.max(16, opt.imageCacheMax || 200);
            this.imageFit = opt.imageFit || 'contain';     // contain | cover
            this.onImageDblClick = opt.onImageDblClick || null;

            this._buildDom();
            this._bindEvents();
            this.resize();

            // 构造参数里的列 / 总行数也要吃进去（否则第一次渲染是空表）
            if (opt.columns && opt.columns.length) this.setColumns(opt.columns);
            if (opt.totalRows != null) this.setTotalRows(opt.totalRows);

            this._invalidate();
        }

        /* ---------------- DOM：只有一个 canvas + 两个 textarea ---------------- */

        _buildDom() {
            var c = this.container;
            c.classList.add('cs-container');
            if (!c.style.position) {
                var pos = global.getComputedStyle ? global.getComputedStyle(c).position : '';
                if (!pos || pos === 'static') c.style.position = 'relative';
            }

            var canvas = document.createElement('canvas');
            canvas.className = 'cs-canvas';
            canvas.tabIndex = 0;
            c.appendChild(canvas);
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');

            var ed = document.createElement('textarea');
            ed.className = 'cs-editor';
            ed.spellcheck = false;
            ed.setAttribute('autocomplete', 'off');
            ed.setAttribute('wrap', 'soft');
            c.appendChild(ed);
            this.editor = ed;

            var clip = document.createElement('textarea');
            clip.className = 'cs-clipboard';
            clip.tabIndex = -1;
            c.appendChild(clip);
            this.clipboardHelper = clip;
        }

        /* ---------------- 尺寸 ---------------- */

        resize() {
            var w = this.container.clientWidth || 0;
            var h = this.container.clientHeight || 0;
            this.W = Math.max(120, Math.round(w));
            this.H = Math.max(80, Math.round(h));

            var dpr = global.devicePixelRatio || 1;
            this.dpr = dpr;
            this.canvas.width = Math.round(this.W * dpr);
            this.canvas.height = Math.round(this.H * dpr);
            this.canvas.style.width = this.W + 'px';
            this.canvas.style.height = this.H + 'px';

            this._clampScroll();
            this._syncEditorRect();
            this._invalidate();
        }

        getVisibleRowRange() {
            return { top: this._firstVisibleRow(), bottom: this._lastVisibleRow() };
        }
        /* ---------------- 几何 ---------------- */

        _bodyRect() {
            var x = this.showRowIndex ? this.indexWidth : 0;
            var y = this.headerHeight + (this.showFilterRow ? this.filterHeight : 0);
            return {
                x: x,
                y: y,
                w: Math.max(0, this.W - x - this.sbSize),
                h: Math.max(0, this.H - y - this.sbSize)
            };
        }

        _headerRect() {
            var body = this._bodyRect();
            return { x: body.x, y: 0, w: body.w, h: this.headerHeight };
        }

        _filterRect() {
            var body = this._bodyRect();
            return { x: body.x, y: this.headerHeight, w: body.w, h: this.filterHeight };
        }

        /* 按可用宽度挑一个放得下的筛选提示（调用前 ctx.font 必须已设好）。
         * 连最短的一条都放不下就返回 '' —— 宁可不画，也不让文字溢到隔壁列。 */
        _filterHintText(maxWidth) {
            var list = this.filterHints;
            if (!list || !list.length || maxWidth <= 0) return '';
            var ctx = this.ctx;
            for (var i = 0; i < list.length; i++) {
                if (ctx.measureText(list[i]).width <= maxWidth) return list[i];
            }
            return '';
        }

        _rowTotal() {
            return Math.max(this.rows.length, this.totalRows, 1);
        }

        _contentWidth() {
            return this._colOffsets[this.columns.length] || 0;
        }

        /* ---------------- 行高 / 行坐标 ---------------- */

        /* 单行文字的行距 */
        _lineHeight() {
            return Math.max(14, Math.round(this.fontSize * 1.45));
        }

        /* 某行的实际高度（没有单独设定时就是基础行高） */
        _rowHeightOf(r) {
            var h = this._rowH[r];
            return h > 0 ? h : this.rowHeight;
        }

        /* 重建行顶前缀和：**只算已加载行**，未加载的行按基础行高线性外推。
           以前数组长度是 _rowTotal()（= 全表行数：100 万行就是 8MB），而且每追加一批
           都整块重建，滚动加载到很深处时每帧重建一次百万项 —— 这是“越滚越慢”的前端那一半。 */
        _ensureRowOffsets() {
            var loaded = Math.min(this.rows.length, this._rowTotal());
            if (this._rowOffs && this._rowOffsN === loaded && !this._rowOffsDirty
                && this._rowOffsBase === this.rowHeight) {
                return this._rowOffs;
            }
            var offs = new Float64Array(loaded + 1);
            var acc = 0;
            for (var i = 0; i < loaded; i++) {
                offs[i] = acc;
                acc += this._rowHeightOf(i);
            }
            offs[loaded] = acc;
            this._rowOffs = offs;
            this._rowOffsN = loaded;
            this._rowOffsBase = this.rowHeight;
            this._rowOffsDirty = false;
            return offs;
        }

        /* 追加一批行：只把新行接在前缀和尾部（摊还 O(新增行数)）。
           以前 appendRows() 一律把 _rowOffsDirty 置 true，下一次 _clampScroll() /
           绘制就会整块重建 —— 滚动加载到 5 万行时，每来一批（几百行）都要重算 5 万项，
           累计是 O(已加载行数²)，越滚越慢、越拖越卡。
           承接不上（换过基础行高 / 尾部状态不连续 / 行高被改过）就返回 false，
           让调用方退回全量重建，正确性不受影响。 */
        _appendRowOffsets(from, to) {
            if (to <= from || from < 0) return true;      // 没有新行：什么都不用做
            var offs = this._rowOffs;
            if (!offs || this._rowOffsDirty || this._rowOffsN !== from
                || this._rowOffsBase !== this.rowHeight) {
                return false;                            // 状态不可信 → 交给 _ensureRowOffsets()
            }
            var need = to + 1;
            if (offs.length < need) {                    // 1.6 倍增长，摊还 O(1)
                var grow = Math.max(need, Math.ceil(offs.length * 1.6) + 64);
                var nxt = new Float64Array(grow);
                nxt.set(offs);
                offs = nxt;
            }
            var acc = offs[from];
            for (var i = from; i < to; i++) {
                offs[i] = acc;
                acc += this._rowHeightOf(i);
            }
            offs[to] = acc;
            this._rowOffs = offs;
            this._rowOffsN = to;
            this._rowOffsBase = this.rowHeight;
            this._rowOffsDirty = false;
            return true;
        }

        /* 内容坐标 Y → 行下标（已加载区二分；未加载区按基础行高直接算） */
        _rowIndexAtOffset(off) {
            var n = this._rowTotal();
            if (!this._rowHCount) {
                var r0 = Math.floor(off / this.rowHeight);
                return clamp(r0, 0, n - 1);
            }
            var offs = this._ensureRowOffsets();
            var loaded = this._rowOffsN;
            if (off <= 0) return 0;
            if (loaded <= 0) return clamp(Math.floor(off / this.rowHeight), 0, n - 1);

            var tailStart = offs[loaded];
            if (off >= tailStart) {                    // 未加载区：基础行高线性推算
                return clamp(loaded + Math.floor((off - tailStart) / this.rowHeight), 0, n - 1);
            }

            var lo = 0, hi = loaded - 1;
            while (lo < hi) {
                var mid = (lo + hi + 1) >> 1;
                if (offs[mid] <= off) lo = mid;
                else hi = mid - 1;
            }
            return lo;
        }

        /* 某行的行顶（内容坐标 Y） */
        _rowOffsetOf(r) {
            var n = this._rowTotal();
            if (r <= 0) return 0;
            if (r >= n) r = n;
            if (!this._rowHCount) return r * this.rowHeight;
            var offs = this._ensureRowOffsets();
            var loaded = this._rowOffsN;
            if (r <= loaded) return offs[r];
            return offs[loaded] + (r - loaded) * this.rowHeight;
        }

        _contentHeight() {
            return this._rowOffsetOf(this._rowTotal());
        }

        _recalcCols() {
            var offs = [0];
            for (var i = 0; i < this.columns.length; i++) {
                offs.push(offs[i] + Math.max(20, Math.round(this.columns[i].width || 120)));
            }
            this._colOffsets = offs;
        }

        _clampScroll() {
            var body = this._bodyRect();
            var maxY = Math.max(0, this._contentHeight() - body.h);
            var maxX = Math.max(0, this._contentWidth() - body.w);
            this.scrollTop = clamp(this.scrollTop, 0, maxY);
            this.scrollLeft = clamp(this.scrollLeft, 0, maxX);
        }

        _setScroll(top, left) {
            var body = this._bodyRect();
            var maxY = Math.max(0, this._contentHeight() - body.h);
            var maxX = Math.max(0, this._contentWidth() - body.w);
            var t = clamp(top, 0, maxY);
            var l = clamp(left, 0, maxX);
            if (t === this.scrollTop && l === this.scrollLeft) return;
            this.scrollTop = t;
            this.scrollLeft = l;
            this._syncEditorRect();
            this._invalidate();
            this._emit('onScroll', this);
        }

        scrollTo(top, left) {
            this._setScroll(top, left);
        }

        scrollToRow(r, align) {
            var body = this._bodyRect();
            var row = clamp(Number(r) || 0, 0, this._rowTotal() - 1);
            var top = this._rowOffsetOf(row);
            var rh = this._rowHeightOf(row);
            var target;
            if (align === 'center') target = top - body.h / 2 + rh / 2;
            else if (align === 'bottom') target = top + rh - body.h;
            else target = top;
            this._setScroll(target, this.scrollLeft);
        }

        _scrollIntoView(r, c) {
            var body = this._bodyRect();
            var top = this._rowOffsetOf(r);
            var bottom = top + this._rowHeightOf(r);
            var x0 = this._colOffsets[c] || 0;
            var x1 = x0 + (this.columns[c] ? this.columns[c].width : 0);
            var st = this.scrollTop, sl = this.scrollLeft;
            if (top < st) st = top;
            else if (bottom > st + body.h) st = bottom - body.h;
            if (x0 < sl) sl = x0;
            else if (x1 > sl + body.w) sl = x1 - body.w;
            this._setScroll(st, sl);
        }
        /* 像素 X（画布坐标） → 显示列下标；不在表格区 / 超出最后一列返回 -1 */
        _colAtX(x) {
            var body = this._bodyRect();
            if (x < body.x || x > body.x + body.w) return -1;
            var localX = this.scrollLeft + (x - body.x);
            if (localX > this._contentWidth()) return -1;
            return this._colIndexAtOffset(localX);
        }

        _colIndexAtOffset(off) {
            var n = this.columns.length;
            if (!n) return -1;
            var offs = this._colOffsets;
            if (off < 0) return 0;
            if (off >= offs[n]) return n - 1;
            var lo = 0, hi = n - 1;
            while (lo < hi) {
                var mid = (lo + hi + 1) >> 1;
                if (offs[mid] <= off) lo = mid;
                else hi = mid - 1;
            }
            return lo;
        }

        _rowAtY(y) {
            var body = this._bodyRect();
            if (y < body.y) return -1;
            var localY = this.scrollTop + (y - body.y);
            return this._rowIndexAtOffset(localY);
        }

        /* 表头右边界 ±4px 内 → 可以拖拽改列宽 */
        _resizeColAtX(x) {
            var body = this._bodyRect();
            if (x < body.x) return -1;
            var localX = this.scrollLeft + (x - body.x);
            for (var c = 0; c < this.columns.length; c++) {
                if (Math.abs(localX - this._colOffsets[c + 1]) <= 4) return c;
            }
            return -1;
        }

        /* 行分隔线 ±3px 内 → 可以拖拽改行高（返回线上方那一行） */
        _resizeRowAtY(y) {
            var body = this._bodyRect();
            if (y < body.y + 1 || y > body.y + body.h) return -1;
            var localY = this.scrollTop + (y - body.y);
            var r = this._rowIndexAtOffset(localY);
            if (r < 0) return -1;
            var top = this._rowOffsetOf(r);
            var bottom = this._rowOffsetOf(r + 1);
            if (Math.abs(localY - bottom) <= 3) return r;
            if (r > 0 && Math.abs(localY - top) <= 3) return r - 1;
            return -1;
        }

        _firstVisibleRow() {
            var r = this._rowIndexAtOffset(this.scrollTop);
            return Math.max(0, r - this.overscan);
        }

        _lastVisibleRow() {
            var body = this._bodyRect();
            var r = this._rowIndexAtOffset(this.scrollTop + body.h);
            return Math.min(this._rowTotal() - 1, Math.max(0, r + this.overscan));
        }

        _firstVisibleCol() {
            if (!this.columns.length) return 0;
            return Math.max(0, this._colIndexAtOffset(this.scrollLeft) - 1);
        }

        _lastVisibleCol() {
            if (!this.columns.length) return 0;
            var body = this._bodyRect();
            var c = this._colIndexAtOffset(this.scrollLeft + body.w);
            return Math.min(this.columns.length - 1, Math.max(0, c + 1));
        }

        /* 滚动条几何：竖条贴右边、横条贴底边，右下角留空不重叠 */
        _scrollbarGeom() {
            var body = this._bodyRect();
            var sb = this.sbSize;
            var vTrack = { x: this.W - sb, y: 0, w: sb, h: Math.max(0, this.H - sb) };
            var hTrack = { x: body.x, y: this.H - sb, w: Math.max(0, this.W - body.x - sb), h: sb };

            var contentH = this._contentHeight();
            var contentW = this._contentWidth();

            var vRatio = contentH > 0 ? clamp(body.h / contentH, 0, 1) : 1;
            var vThumbH = Math.max(28, Math.round(vTrack.h * vRatio));
            var vMax = Math.max(0, contentH - body.h);
            var vPos = vMax > 0 ? this.scrollTop / vMax : 0;
            var vThumb = {
                x: vTrack.x + 2,
                y: vTrack.y + Math.round((vTrack.h - vThumbH) * vPos),
                w: Math.max(4, sb - 4),
                h: vThumbH
            };

            var hRatio = contentW > 0 ? clamp(body.w / contentW, 0, 1) : 1;
            var hThumbW = Math.max(28, Math.round(hTrack.w * hRatio));
            var hMax = Math.max(0, contentW - body.w);
            var hPos = hMax > 0 ? this.scrollLeft / hMax : 0;
            var hThumb = {
                x: hTrack.x + Math.round((hTrack.w - hThumbW) * hPos),
                y: hTrack.y + 2,
                w: hThumbW,
                h: Math.max(4, sb - 4)
            };

            return {
                vTrack: vTrack, vThumb: vThumb,
                hTrack: hTrack, hThumb: hThumb,
                vEnabled: contentH > body.h + 0.5,
                hEnabled: contentW > body.w + 0.5
            };
        }

        _inRect(x, y, r) {
            return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
        }

        _localPoint(e) {
            var rect = this.canvas.getBoundingClientRect();
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }

        _hitTest(x, y) {
            var body = this._bodyRect();
            var idxW = this.showRowIndex ? this.indexWidth : 0;
            var filterH = this.showFilterRow ? this.filterHeight : 0;

            var g = this._scrollbarGeom();
            if (this._inRect(x, y, g.vThumb)) return { area: 'vthumb', geom: g };
            if (this._inRect(x, y, g.hThumb)) return { area: 'hthumb', geom: g };
            if (this._inRect(x, y, g.vTrack)) return { area: 'vtrack', geom: g };
            if (this._inRect(x, y, g.hTrack)) return { area: 'htrack', geom: g };

            if (y < this.headerHeight) {
                if (x < idxW) return { area: 'corner' };
                return { area: 'header', col: this._colAtX(x), resizeCol: this._resizeColAtX(x) };
            }
            if (filterH > 0 && y < this.headerHeight + filterH) {
                if (x < idxW) return { area: 'corner' };
                return { area: 'filter', col: this._colAtX(x) };
            }
            if (x < idxW) {
                var rzGutter = this._resizeRowAtY(y);
                if (rzGutter >= 0) return { area: 'rowedge', row: rzGutter };
                return { area: 'gutter', row: this._rowAtY(y) };
            }
            if (x > body.x + body.w || y > body.y + body.h) return { area: 'none' };
            var rz = this._resizeRowAtY(y);
            if (rz >= 0) return { area: 'rowedge', row: rz };
            return { area: 'body', row: this._rowAtY(y), col: this._colAtX(x) };
        }
        /* 画一个单元格图片（等比缩放；contain 不放大、cover 裁切填满）——
         * Image 按 url 缓存，加载完成后 _invalidate() 再画一遍；缓存超上限就整体清空。 */
        _drawCellImage(ctx, url, x, y, w, h) {
            if (!url || w <= 0 || h <= 0) return;
            var img = this.imageCache[url];
            if (!img) {
                var self = this;
                img = new Image();
                img.onload = function () {
                    if (!self.ctx) return;          // 已 destroy
                    self._invalidate();
                };
                img.onerror = function () {
                    img.__failed = true;
                    if (!self.ctx) return;
                    self._invalidate();
                };
                img.src = url;
                if (Object.keys(this.imageCache).length >= this.imageCacheMax) this.imageCache = {};
                this.imageCache[url] = img;
                return;
            }
            if (img.__failed || !img.complete || !img.naturalWidth || !img.naturalHeight) return;
            var sw = img.naturalWidth, sh = img.naturalHeight;
            var scale = this.imageFit === 'cover'
                ? Math.max(w / sw, h / sh)
                : Math.min(w / sw, h / sh, 1);
            var dw = sw * scale, dh = sh * scale;
            var dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
            if (this.imageFit === 'cover') {
                ctx.save();
                ctx.beginPath();
                ctx.rect(x, y, w, h);
                ctx.clip();
                ctx.drawImage(img, dx, dy, dw, dh);
                ctx.restore();
            } else {
                ctx.drawImage(img, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
            }
        }

        /* ---------------- 列 / 行 数据 ---------------- */

        setColumns(cols) {
            var ctx = this.ctx;
            ctx.font = (this.fontSize) + 'px ' + this.fontFamily;
            var out = [];
            for (var i = 0; i < (cols || []).length; i++) {
                var src = cols[i] || {};
                var width = src.width == null ? 120 : Number(src.width);
                if (!isFinite(width) || width <= 0) width = 120;
                // 标题至少要放得下，否则表头会出现“…”（但用户/配置明确指定的宽度不抬，
                // 否则把列拖窄之后一翻页就被弹回去了）
                var minW = Math.ceil(ctx.measureText(toText(src.title || src.key || '')).width) + 46;
                var colW = src.fixedWidth ? Math.max(40, width) : Math.max(width, minW);
                out.push({
                    key: src.key,
                    title: src.title == null ? src.key : src.title,
                    width: colW,
                    defaultWidth: colW,
                    align: src.align || 'left',
                    type: src.type || '',
                    readonly: !!src.readonly,
                    /* fixedWidth：页面明确指定了宽度（G_o_columns / 用户拖过）→ 自适应列宽跳过该列 */
                    fixedWidth: !!src.fixedWidth,
                    /* wrap === false：这一列不参与自动换行（也不会把行撑高） */
                    wrap: src.wrap !== false,
                    sortable: src.sortable !== false,
                    infoIndex: src.infoIndex,
                    isPrimaryKey: !!src.isPrimaryKey
                });
            }
            this.columns = out;
            this._recalcCols();
            this.clearHistory();           // 列下标变了：撤销栈里记的列号不再对应
            this.scrollLeft = 0;
            this.scrollTop = 0;
            this.sel = { r1: 0, c1: 0, r2: 0, c2: 0 };
            this.anchor = { r: 0, c: 0 };
            this._clampScroll();
            /* 列变了 → 换行结果作废。这里只清缓存，不当场重算行高：
             * 页面流程是 setColumns() → setRows()，行高会在 setRows() 里一次算好，
             * 免得 2000 行 × 20 列算两遍。 */
            this._linesCache = {};
            this._linesCount = 0;
            this._rowOffsDirty = true;
            this._rowHCount = Object.keys(this._rowH).length;
            this._invalidate();
        }

        getColumns() {
            return this.columns.slice();
        }

        getColumnIndexByKey(key) {
            for (var i = 0; i < this.columns.length; i++) {
                if (this.columns[i].key === key) return i;
            }
            return -1;
        }

        setColumnWidth(c, w) {
            var col = this.columns[c];
            if (!col) return;
            col.width = Math.max(40, Math.round(w));
            this._recalcCols();
            this._clampScroll();
            this._syncEditorRect();
            this._scheduleRowMetaRecalc();   // 列宽变了 → 换行结果变（拖动时防抖，别每移动 1px 全表重算）
            this._invalidate();
            this._emit('onColumnResize', col.key, col.width);
        }

        resetColumnWidths() {
            for (var i = 0; i < this.columns.length; i++) {
                this.columns[i].width = this.columns[i].defaultWidth || 120;
            }
            this._recalcCols();
            this._clampScroll();
            this._invalidateRowMeta();
            this._invalidate();
        }

        /* 按内容自适应列宽
         *   opt.skipKeys  不要动的列（key 数组）
         *   opt.maxRows   每列最多看多少行（默认 2000，滚动加载的表够用）
         *   opt.minWidth / opt.maxWidth
         * 被标了 fixedWidth 的列（页面用 G_o_columns / 用户拖过指定的宽度）默认跳过，
         * 传 opt.force = true 可以连它们一起算。 */
        autoFitColumns(opt) {
            var o = opt || {};
            var ctx = this.ctx;
            if (!ctx || !this.columns.length) return 0;
            var maxRows = Math.max(1, o.maxRows == null ? 2000 : (Number(o.maxRows) || 2000));
            var minW = o.minWidth == null ? 60 : Number(o.minWidth);
            var maxW = o.maxWidth == null ? 720 : Number(o.maxWidth);
            var pad = 20;
            var skipKeys = o.skipKeys || [];
            var last = Math.min(this.rows.length, maxRows);
            var changed = 0;

            ctx.font = this.fontSize + 'px ' + this.fontFamily;
            for (var c = 0; c < this.columns.length; c++) {
                var col = this.columns[c];
                if (!col) continue;
                if (!o.force && col.fixedWidth) continue;
                if (skipKeys.indexOf(col.key) >= 0) continue;

                var w = ctx.measureText(toText(col.title)).width + 46;   // 标题 + 排序箭头
                for (var r = 0; r < last; r++) {
                    var v = this.getCellValue(r, c);
                    if (v == null || v === '') continue;
                    var tw = ctx.measureText(toText(v)).width + pad;
                    if (tw > w) w = tw;
                }
                w = clamp(Math.ceil(w), minW, maxW);
                if (Math.abs(w - col.width) > 0.5) {
                    col.width = w;
                    col.defaultWidth = w;        // 【复位列宽】就回到这个自适应宽度
                    changed++;
                }
            }
            if (changed) {
                this._recalcCols();
                this._clampScroll();
                this._syncEditorRect();
                this._invalidateRowMeta();
                this._invalidate();
            }
            return changed;
        }

        /* ---------------- 行高：设置 / 自适应 ---------------- */

        getRowHeight(r) {
            return this._rowHeightOf(clamp(Number(r) || 0, 0, this._rowTotal() - 1));
        }

        /* 用户拖动 / 代码指定某行行高；之后自动行高不再覆盖它 */
        setRowHeightAt(r, h, manual) {
            var row = Math.floor(Number(r));
            if (!isFinite(row) || row < 0 || row >= this._rowTotal()) return false;
            var v = clamp(Math.round(Number(h) || 0), this.minRowHeight, this.maxRowHeight);
            var changed = Math.abs(this._rowHeightOf(row) - v) > 0.5;
            this._rowH[row] = v;
            if (manual !== false) this._rowHManual[row] = true;
            this._rowHCount = Object.keys(this._rowH).length;
            if (!changed) return false;
            this._rowOffsDirty = true;
            this._clampScroll();
            this._syncEditorRect();
            this._invalidate();
            this._emit('onRowResize', row, v);
            return true;
        }

        /* 全部行回到基础行高（手动拖过的也一起清掉） */
        resetRowHeights(h) {
            if (h != null) {
                this.rowHeight = clamp(Math.round(Number(h) || 0), this.minRowHeight, this.maxRowHeight);
            }
            this._rowH = {};
            this._rowHManual = {};
            this._rowHCount = 0;
            this._rowOffsDirty = true;
            this._invalidateRowMeta();
            this._clampScroll();
            this._invalidate();
        }

        /* 单行按内容自适应（双击行分隔线走这里） */
        autoFitRowHeight(r) {
            var row = Math.floor(Number(r));
            if (!isFinite(row) || row < 0) return false;
            delete this._rowHManual[row];
            this._clearLinesOfRow(row);
            var h = this._autoRowHeightOf(row);
            var had = this._rowH[row] > 0;
            if (h > 0) this._rowH[row] = h;
            else delete this._rowH[row];
            if (had !== (this._rowH[row] > 0)) this._rowHCount = Object.keys(this._rowH).length;
            this._rowOffsDirty = true;
            this._clampScroll();
            this._syncEditorRect();
            this._invalidate();
            this._emit('onRowResize', row, this._rowHeightOf(row));
            return true;
        }

        /* 全部行按内容自适应（工具条【行高自适应】） */
        autoFitAllRows() {
            this._rowH = {};
            this._rowHManual = {};
            this._rowHCount = 0;
            this._linesCache = {};
            this._linesCount = 0;
            this.autoRowHeight = this.wrapText;
            this._recomputeAutoRowHeights();
            this._rowOffsDirty = true;
            this._clampScroll();
            this._invalidate();
            return this._rowHCount;
        }

        /* 开关「内容超宽就换行并撑高行」 */
        setWrapText(v) {
            this.wrapText = !!v;
            this.autoRowHeight = this.wrapText;
            this._rowH = {};
            this._rowHManual = {};
            this._rowHCount = 0;
            this._rowOffsDirty = true;
            this._invalidateRowMeta();
            this._clampScroll();
            this._syncEditorRect();
            this._invalidate();
        }

        setAutoRowHeight(v) {
            this.autoRowHeight = !!v && this.wrapText;
            this._invalidateRowMeta();
            this._clampScroll();
            this._syncEditorRect();
            this._invalidate();
        }

        /* 某行按内容需要多高（返回 0 = 用基础行高即可，不必进 _rowH，快路径才有效） */
        _autoRowHeightOf(r) {
            if (!this.autoRowHeight || r < 0 || r >= this.rows.length) return 0;
            var base = this.rowHeight;
            var lineH = this._lineHeight();
            var maxLines = Math.max(1, Math.floor((this.maxRowHeight - 8) / lineH));
            var need = 1;
            for (var c = 0; c < this.columns.length; c++) {
                var col = this.columns[c];
                if (!col || col.wrap === false) continue;
                var lines = this._cellLines(r, c, maxLines);
                if (lines.length > need) need = lines.length;
                if (need >= maxLines) break;
            }
            if (need <= 1) return 0;
            var h = Math.min(this.maxRowHeight, need * lineH + 8);
            return h > base + 0.5 ? h : 0;
        }

        /* 某格换行结果（缓存；绘制和行高计算共用同一份） */
        _cellLines(r, c, maxLines) {
            var key = r + ':' + c;
            var hit = this._linesCache[key];
            if (hit) return hit;

            var ctx = this.ctx;
            var col = this.columns[c];
            var v = this.getCellValue(r, c);
            var lines;
            if (!ctx || !col || v == null || v === '') {
                lines = [];
            } else {
                ctx.font = this.fontSize + 'px ' + this.fontFamily;
                var ml = Math.max(1, maxLines || 1);
                lines = this.wrapText
                    ? wrapText(ctx, v, col.width - 16, ml)
                    : [fitText(ctx, v, col.width - 16)];
            }

            if (this._linesCount > 20000) {          // 浏览很多行后清一次，防止无限涨
                this._linesCache = {};
                this._linesCount = 0;
            }
            this._linesCache[key] = lines;
            this._linesCount++;
            return lines;
        }

        _clearLinesOfRow(r) {
            var prefix = r + ':';
            var removed = 0;
            for (var k in this._linesCache) {
                if (k.indexOf(prefix) === 0) { delete this._linesCache[k]; removed++; }
            }
            this._linesCount = Math.max(0, this._linesCount - removed);
        }

        /* 已加载行全部重算行高（自动换行撑高；用户拖过的行保持不动） */
        _recomputeAutoRowHeights() {
            if (!this.autoRowHeight) return;
            var last = this.rows.length;
            if (this.autoRowHeightMaxRows > 0 && last > this.autoRowHeightMaxRows) last = this.autoRowHeightMaxRows;

            for (var r = 0; r < last; r++) {
                if (this._rowHManual[r]) continue;
                var h = this._autoRowHeightOf(r);
                if (h > 0) this._rowH[r] = h;
                else delete this._rowH[r];
            }
            // 超出自动计算范围的行：清掉自动值（手动值保留）
            for (var k in this._rowH) {
                if (this._rowHManual[k]) continue;
                if (Number(k) >= last) delete this._rowH[k];
            }
            this._rowHCount = Object.keys(this._rowH).length;
            this._rowOffsDirty = true;
        }

        /* 立即全量重算（换数据 / 换列 / 开关换行时用） */
        _invalidateRowMeta() {
            this._linesCache = {};
            this._linesCount = 0;
            this._rowOffsDirty = true;
            if (this.autoRowHeight) this._recomputeAutoRowHeights();
            else this._rowHCount = Object.keys(this._rowH).length;
        }

        /* 防抖重算（拖动列宽时用：停下来 60ms 后算一次） */
        _scheduleRowMetaRecalc() {
            this._linesCache = {};
            this._linesCount = 0;
            this._rowOffsDirty = true;
            if (!this.autoRowHeight) return;
            var self = this;
            if (this._rowMetaTimer) return;
            this._rowMetaTimer = setTimeout(function () {
                self._rowMetaTimer = 0;
                if (!self.ctx) return;
                self._recomputeAutoRowHeights();
                self._clampScroll();
                self._invalidate();
            }, 60);
        }

        setRows(rows) {
            var out = [];
            for (var i = 0; i < (rows || []).length; i++) out.push(normalizeRow(rows[i]));
            this.rows = out;
            this._dirty = {};
            this.clearHistory();           // 换了一批数据：撤销栈里的行号全部失效
            this.scrollTop = 0;
            this.scrollLeft = 0;
            this.sel = { r1: 0, c1: 0, r2: 0, c2: 0 };
            this.anchor = { r: 0, c: 0 };
            this._cancelEdit();
            // 换一批数据 = 换了一批行：旧的自动行高 / 手动行高全部作废
            this._rowH = {};
            this._rowHManual = {};
            this._rowHCount = 0;
            this._rowOffsDirty = true;
            this._invalidateRowMeta();
            this._clampScroll();
            this._invalidate();
        }

        appendRows(rows) {
            var n = 0;
            for (var i = 0; i < (rows || []).length; i++) {
                this.rows.push(normalizeRow(rows[i]));
                n++;
            }
            if (this.rows.length > this.totalRows) this.totalRows = this.rows.length;
            // 追加数据：只算新进来的这些行（别每批都把已加载的几千行重算一遍）
            if (n > 0 && this.autoRowHeight) {
                var startRow = this.rows.length - n;
                var lastRow = this.rows.length;
                if (this.autoRowHeightMaxRows > 0 && lastRow > this.autoRowHeightMaxRows) {
                    lastRow = this.autoRowHeightMaxRows;
                }
                var hDelta = 0;                       // 只记增量，别再 Object.keys() 全扫一遍
                for (var k = Math.max(0, startRow); k < lastRow; k++) {
                    if (this._rowHManual[k]) continue;
                    var hadH = this._rowH[k] > 0;
                    var nh = this._autoRowHeightOf(k);
                    if (nh > 0) this._rowH[k] = nh;
                    else delete this._rowH[k];
                    var hasH = this._rowH[k] > 0;
                    if (hasH !== hadH) hDelta += hasH ? 1 : -1;
                }
                this._rowHCount = Math.max(0, this._rowHCount + hDelta);
            }
            // 行坐标前缀和只接新行（以前整块重建，滚动加载越深越慢）
            if (!this._appendRowOffsets(this.rows.length - n, this.rows.length)) {
                this._rowOffsDirty = true;
            }
            this._clampScroll();
            this._invalidate();
            return n;
        }

        /* 「追加 100 空白行」用：纯前端空行，isNew 会让引擎画成浅黄底。
         *   保存时页面把 isNew 行收集成「新增行」→ InsRows 插进表里（不再是"保存时跳过"）。 */
        appendBlankRows(n) {
            var cnt = Math.max(1, Number(n) || 1);
            var from = this.rows.length;
            var totalBefore = this.totalRows;
            for (var i = 0; i < cnt; i++) this.rows.push({ data: {}, old: {}, isNew: true });
            if (this.rows.length > this.totalRows) this.totalRows = this.rows.length;
            this._recordRowsAdded(from, cnt, totalBefore);      // Ctrl+Z 能把这批空行收回去
            // 空白行行高 = 基础行高，直接接在末尾即可
            if (!this._appendRowOffsets(from, this.rows.length)) this._rowOffsDirty = true;
            this._clampScroll();
            this._invalidate();
            return cnt;
        }

        setTotalRows(n) {
            var v = Number(n);
            this.totalRows = isFinite(v) && v > 0 ? Math.floor(v) : 0;
            if (this.totalRows < this.rows.length) this.totalRows = this.rows.length;
            this._rowOffsDirty = true;
            this._clampScroll();
            this._invalidate();
        }

        getTotalRows() { return this.totalRows; }

        getRowCount() { return this.rows.length; }

        getRowData(r) {
            var row = this.rows[r];
            return row ? row.data : null;
        }

        /* 服务端原值（做 UpdRows 的 key / 判断“是否新增行”都用它） */
        getRowOldData(r) {
            var row = this.rows[r];
            return row ? row.old : null;
        }

        isNewRow(r) {
            var row = this.rows[r];
            return !!(row && row.isNew);
        }

        getAllRows() {
            var out = [];
            for (var i = 0; i < this.rows.length; i++) out.push(this.rows[i].data);
            return out;
        }
        /* ---------------- 单元格取值 / 赋值 / 变更追踪 ---------------- */

        _cellKeyOf(c) {
            var col = this.columns[c];
            return col ? col.key : null;
        }

        getCellValue(r, c) {
            var row = this.rows[r];
            if (!row) return '';
            var v = row.data[this._cellKeyOf(c)];
            return v == null ? '' : v;
        }

        getCellOldValue(r, c) {
            var row = this.rows[r];
            if (!row) return '';
            var v = row.old[this._cellKeyOf(c)];
            return v == null ? '' : v;
        }

        setCellValue(r, c, value, silent) {
            var row = this.rows[r];
            var col = this.columns[c];
            if (!row || !col) return false;
            if (col.readonly) return false;
            var v = value == null ? '' : value;
            var key = col.key;
            var cur = row.data[key] == null ? '' : row.data[key];
            if (String(cur) === String(v)) return false;

            row.data[key] = v;
            var oldRaw = row.old[key] == null ? '' : row.old[key];
            var slot = r + ':' + c;
            if (String(oldRaw) === String(v)) delete this._dirty[slot];
            else this._dirty[slot] = true;

            this._recordEdit(r, c, cur, v);          // 记进撤销栈（Ctrl+Z 能退回去）

            this._recalcRowHeightAfterEdit(r);
            this._invalidate();
            if (!silent) this._emit('onCellChange', r, c, v, row.old[key]);
            return true;
        }

        /* 改了一个格子：只需要重算这一行的行高（别整表重算） */
        _recalcRowHeightAfterEdit(r) {
            this._clearLinesOfRow(r);
            if (!this.autoRowHeight || this._rowHManual[r] || r >= this.rows.length) return;
            var h = this._autoRowHeightOf(r);
            var had = this._rowH[r] > 0;
            if (h > 0) this._rowH[r] = h;
            else delete this._rowH[r];
            if (had !== (this._rowH[r] > 0)) this._rowHCount = Object.keys(this._rowH).length;
            this._rowOffsDirty = true;
        }

        /* 改过的格子：[{row, col, key, infoIndex, oldValue, value}] */
        getChanges() {
            var out = [];
            for (var slot in this._dirty) {
                if (!Object.prototype.hasOwnProperty.call(this._dirty, slot)) continue;
                var p = slot.split(':');
                var r = Number(p[0]), c = Number(p[1]);
                var row = this.rows[r], col = this.columns[c];
                if (!row || !col) continue;
                out.push({
                    row: r, col: c, key: col.key,
                    infoIndex: col.infoIndex,
                    oldValue: row.old[col.key],
                    value: row.data[col.key]
                });
            }
            out.sort(function (a, b) { return a.row - b.row || a.col - b.col; });
            return out;
        }

        hasChanges() {
            return this.getChanges().length > 0;
        }

        /* 更新成功后调用：把当前值当成新的“原值” */
        clearChanges() {
            for (var slot in this._dirty) {
                if (!Object.prototype.hasOwnProperty.call(this._dirty, slot)) continue;
                var p = slot.split(':');
                var row = this.rows[Number(p[0])];
                var col = this.columns[Number(p[1])];
                if (row && col) row.old[col.key] = row.data[col.key];
            }
            this._dirty = {};
            this._invalidate();
        }

        /* ---------------- 撤销 / 重做（Ctrl+Z / Ctrl+Y） ----------------
         *   记两类操作：① 改格子（单个编辑 / 整块粘贴 / Delete 清空都算）
         *             ② 追加空白行（撤销 = 把尾部这些行收回去）
         *   一步 = 一次动作：粘贴 1000 行是“一步”，Delete 清一片也是“一步”。
         *   不碰服务端：撤销只是把画面上的值改回去，脏标记 / 行高跟着重算。
         *   列或整批数据换了（setColumns / setRows）就整栈作废，免得退到别的行上。
         * ------------------------------------------------------------------ */

        canUndo() { return this._undoStack.length > 0; }
        canRedo() { return this._redoStack.length > 0; }

        clearHistory() {
            this._undoStack = [];
            this._redoStack = [];
            this._undoGroup = null;
        }

        /* 把接下来的一串 setCellValue / appendBlankRows 合成“一步” */
        beginUndoGroup(label) {
            if (this._undoGroup) return false;                  // 已经在合并里，不嵌套
            this._undoGroup = {
                label: label || '操作', edits: [], addedFrom: -1, addedCount: 0,
                totalRowsBefore: 0, overflow: false
            };
            return true;
        }

        endUndoGroup() {
            var g = this._undoGroup;
            if (!g) return false;
            this._undoGroup = null;
            if (!g.edits.length && !g.addedCount) return false;
            // 格子太多记不全：整步不给撤销（只留半截会造成“撤了一半”的错状态），改动本身仍然生效
            if (g.overflow) return false;
            this._pushUndo(g);
            return true;
        }

        _pushUndo(rec) {
            if (this._applyingUndo) return;
            this._undoStack.push(rec);
            while (this._undoStack.length > this._undoMax) this._undoStack.shift();
            this._redoStack = [];
        }

        /* setCellValue 里调：记进当前组；没有组就单独成一步 */
        _recordEdit(r, c, from, to) {
            if (this._applyingUndo) return;
            var g = this._undoGroup;
            if (g) {
                if (g.edits.length >= this._undoCellsMax) { g.overflow = true; return; }
                g.edits.push({ r: r, c: c, from: from, to: to });
                return;
            }
            this._pushUndo({ label: '编辑', edits: [{ r: r, c: c, from: from, to: to }], addedFrom: -1, addedCount: 0 });
        }

        /* appendBlankRows 里调：记“尾部追加了多少空行” */
        _recordRowsAdded(from, count, totalRowsBefore) {
            if (this._applyingUndo || count <= 0) return;
            var g = this._undoGroup;
            if (g) {
                if (g.addedFrom < 0) {
                    g.addedFrom = from;
                    g.totalRowsBefore = totalRowsBefore;
                }
                g.addedCount += count;
                return;
            }
            this._pushUndo({
                label: '追加 ' + count + ' 空白行',
                edits: [], addedFrom: from, addedCount: count, totalRowsBefore: totalRowsBefore
            });
        }

        /* 撤销一步；返回被撤掉的那步名字（没有可撤的返回 ''） */
        undo() {
            var rec = this._undoStack.pop();
            if (!rec) return '';
            this._applyingUndo = true;
            var ok = this._revertRec(rec);
            this._applyingUndo = false;
            if (!ok) {                       // 行 / 列的对应关系已经变了：这一步作废
                this._redoStack = [];
                this._emit('onUndoSkip', rec.label);
                return '';
            }
            this._redoStack.push(rec);
            this._afterHistoryApply();
            this._emit('onUndo', rec.label);
            return rec.label;
        }

        /* 重做一步；返回那步名字 */
        redo() {
            var rec = this._redoStack.pop();
            if (!rec) return '';
            this._applyingUndo = true;
            var ok = this._applyRec(rec);
            this._applyingUndo = false;
            if (!ok) {
                this._emit('onUndoSkip', rec.label);
                return '';
            }
            this._undoStack.push(rec);
            this._afterHistoryApply();
            this._emit('onRedo', rec.label);
            return rec.label;
        }

        /* 撤销 / 重做之后统一收尾：选区收进范围、行高条目数、滚动范围、重画 */
        _afterHistoryApply() {
            var maxRow = Math.max(0, this._rowTotal() - 1);
            var maxCol = Math.max(0, this.columns.length - 1);
            this.sel = {
                r1: clamp(this.sel.r1, 0, maxRow), c1: clamp(this.sel.c1, 0, maxCol),
                r2: clamp(this.sel.r2, 0, maxRow), c2: clamp(this.sel.c2, 0, maxCol)
            };
            this.anchor = {
                r: clamp(this.anchor.r, 0, maxRow), c: clamp(this.anchor.c, 0, maxCol)
            };
            this._rowHCount = Object.keys(this._rowH).length;
            this._rowOffsDirty = true;
            this._clampScroll();
            this._invalidate();
        }

        /* 反向应用一步：先把“追加进来的行”收回去，再把格子改回 from */
        _revertRec(rec) {
            if (rec.addedCount > 0) {
                var tail = rec.addedFrom + rec.addedCount;
                // 只有在“这些行还在尾部”时才能收（之后又滚动了加载 / 换了数据就得放弃）
                if (rec.addedFrom < 0 || tail !== this.rows.length) return false;
                for (var i = rec.addedFrom; i < tail; i++) {
                    for (var c = 0; c < this.columns.length; c++) delete this._dirty[i + ':' + c];
                    delete this._rowH[i];
                    delete this._rowHManual[i];
                    this._clearLinesOfRow(i);
                }
                this.rows.length = rec.addedFrom;
                var before = Number(rec.totalRowsBefore);
                this.totalRows = Math.max(this.rows.length, isFinite(before) ? before : 0);
            }
            for (var k = rec.edits.length - 1; k >= 0; k--) {
                var e = rec.edits[k];
                this._applyCellRaw(e.r, e.c, e.from);
            }
            return true;
        }

        /* 正向应用一步（重做） */
        _applyRec(rec) {
            if (rec.addedCount > 0) {
                if (rec.addedFrom !== this.rows.length) return false;
                for (var i = 0; i < rec.addedCount; i++) this.rows.push({ data: {}, old: {}, isNew: true });
                var before = Number(rec.totalRowsBefore);
                var total = Math.max(this.rows.length, isFinite(before) ? before : 0);
                if (total > this.totalRows) this.totalRows = total;
            }
            for (var k = 0; k < rec.edits.length; k++) {
                var e = rec.edits[k];
                this._applyCellRaw(e.r, e.c, e.to);
            }
            return true;
        }

        /* 撤销 / 重做内部用：直接写值，不记历史（脏标记和行高照常更新） */
        _applyCellRaw(r, c, v) {
            var row = this.rows[r];
            var col = this.columns[c];
            if (!row || !col) return false;
            if (col.readonly) return false;
            var key = col.key;
            var val = v == null ? '' : v;
            row.data[key] = val;
            var oldRaw = row.old[key] == null ? '' : row.old[key];
            var slot = r + ':' + c;
            if (String(oldRaw) === String(val)) delete this._dirty[slot];
            else this._dirty[slot] = true;
            this._clearLinesOfRow(r);
            if (this.autoRowHeight && !this._rowHManual[r]) {
                var hadH = this._rowH[r] > 0;
                var h = this._autoRowHeightOf(r);
                if (h > 0) this._rowH[r] = h;
                else delete this._rowH[r];
                var hasH = this._rowH[r] > 0;
                if (hasH !== hadH) this._rowHCount = Math.max(0, this._rowHCount + (hasH ? 1 : -1));
            }
            this._rowOffsDirty = true;      // 行高可能变了：行顶前缀和必须重算
            return true;
        }

        /* ---------------- 筛选条件 / 排序状态 ---------------- */

        getFilters() {
            return Object.assign({}, this.filters);
        }

        setFilter(key, value) {
            if (value == null || value === '') delete this.filters[key];
            else this.filters[key] = value;
            this._invalidate();
        }

        clearFilters() {
            this.filters = {};
            this._invalidate();
        }

        getSortState() {
            return { key: this.sortState.key, dir: this.sortState.dir };
        }

        setSortState(key, dir) {
            var d = String(dir || '').toUpperCase();
            this.sortState = { key: key || '', dir: (d === 'ASC' || d === 'DESC') ? d : '' };
            if (!this.sortState.key) this.sortState.dir = '';
            this._invalidate();
        }

        _toggleSortByColumn(c) {
            var col = this.columns[c];
            if (!col || !col.sortable) return;
            var key = col.key;
            var dir;
            if (this.sortState.key !== key || !this.sortState.dir) dir = 'ASC';
            else if (this.sortState.dir === 'ASC') dir = 'DESC';
            else dir = '';
            this.setSortState(key, dir);
            this._emit('onSort', key, dir);
        }
        /* ---------------- 选区 ---------------- */

        _selBounds() {
            var s = this.sel;
            return {
                top: Math.min(s.r1, s.r2),
                bottom: Math.max(s.r1, s.r2),
                left: Math.min(s.c1, s.c2),
                right: Math.max(s.c1, s.c2)
            };
        }

        getSelection() {
            var b = this._selBounds();
            return {
                top: b.top, bottom: b.bottom, left: b.left, right: b.right,
                activeRow: this.sel.r1, activeCol: this.sel.c1
            };
        }

        setSelection(r1, c1, r2, c2) {
            var maxR = this._rowTotal() - 1;
            var maxC = Math.max(0, this.columns.length - 1);
            this.sel = {
                r1: clamp(Number(r1) || 0, 0, maxR),
                c1: clamp(Number(c1) || 0, 0, maxC),
                r2: clamp(Number(r2 == null ? r1 : r2) || 0, 0, maxR),
                c2: clamp(Number(c2 == null ? c1 : c2) || 0, 0, maxC)
            };
            this._scrollIntoView(this.sel.r2, this.sel.c2);
            this._invalidate();
            this._emit('onSelectionChange', this.getSelection());
        }

        selectAll() {
            this.anchor = { r: 0, c: 0 };
            var lastRow = Math.max(0, this.rows.length - 1);
            this.setSelection(0, 0, lastRow, Math.max(0, this.columns.length - 1));
        }

        /* 选中的行下标（只包含已加载的行） */
        getSelectedRows() {
            var b = this._selBounds();
            var out = [];
            var last = Math.min(b.bottom, this.rows.length - 1);
            for (var r = b.top; r <= last; r++) out.push(r);
            return out;
        }

        getSelectionMatrix() {
            var b = this._selBounds();
            var out = [];
            var last = Math.min(b.bottom, this.rows.length - 1);
            for (var r = b.top; r <= last; r++) {
                var line = [];
                for (var c = b.left; c <= b.right; c++) line.push(this.getCellValue(r, c));
                out.push(line);
            }
            return out;
        }

        _moveTo(r, c, extend) {
            r = clamp(r, 0, this._rowTotal() - 1);
            c = clamp(c, 0, Math.max(0, this.columns.length - 1));
            if (extend) {
                this.setSelection(this.anchor.r, this.anchor.c, r, c);
            } else {
                this.anchor = { r: r, c: c };
                this.setSelection(r, c, r, c);
            }
        }

        _moveActive(dr, dc, extend) {
            this._moveTo(this.sel.r1 + dr, this.sel.c1 + dc, extend);
        }

        /* Delete / Backspace：清空选区内已加载的格子 */
        clearSelectionValues() {
            var b = this._selBounds();
            var ownGroup = this.beginUndoGroup('清空 ' + (b.bottom - b.top + 1) + ' 行 × '
                + (b.right - b.left + 1) + ' 列');
            var n = 0;
            for (var r = b.top; r <= b.bottom && r < this.rows.length; r++) {
                for (var c = b.left; c <= b.right; c++) {
                    if (this.setCellValue(r, c, '', true)) n++;
                }
            }
            if (ownGroup) this.endUndoGroup();
            this._invalidate();
            if (n > 0) this._emit('onCellChange', b.top, b.left, '', null);
            return n;
        }

        /* ---------------- 复制 / 粘贴 ---------------- */

        copySelection() {
            var m = this.getSelectionMatrix();
            if (!m.length) return '';
            var text = m.map(function (line) { return line.join('\t'); }).join('\r\n') + '\r\n';
            this._writeClipboard(text);
            return text;
        }

        _writeClipboard(text) {
            // 先走同步的 execCommand：它发生在 keydown（用户手势）里，最稳；
            // 失败再退到异步 Clipboard API（需要 https / localhost）。
            if (this._legacyCopy(text)) return;
            var self = this;
            if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).catch(function () {
                    console.warn('[CanvasSheet] 复制到剪贴板被浏览器拒绝（非安全上下文？）');
                });
            }
        }

        _legacyCopy(text) {
            var ta = this.clipboardHelper;
            if (!ta) return false;
            var ok = false;
            ta.value = text;
            ta.focus();
            ta.select();
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            ta.value = '';
            if (this.canvas) this.canvas.focus();
            return ok;
        }

        /* 粘贴文本按行拆开（去掉末尾空行），供 pasteText / 行数预估共用 */
        _pasteLines(text) {
            var lines = String(text == null ? '' : text)
                .replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
            while (lines.length && lines[lines.length - 1] === '') lines.pop();
            return lines;
        }

        /* 粘一行 / 多行文本（TSV）。
         *   growMode: 'none' 时严格按现有行数写；默认行不够会自动补空白行（不丢数据）。
         *   页面若想先取真实数据再粘，用 opt.onPasteNeedRows 拦下来自己处理（见 _onPasteEvent）。 */
        pasteText(text, growMode) {
            if (!this.columns.length) return 0;
            var lines = this._pasteLines(text);
            if (!lines.length) return 0;

            var r0 = this.sel.r1;
            var c0 = this.sel.c1;

            // 整次粘贴算一步：Ctrl+Z 一次退掉整块（连自动补出来的空白行一起退）
            var ownGroup = this.beginUndoGroup('粘贴 ' + lines.length + ' 行');

            // 行不够：默认补空白行（isNew：数据先落住，保存时页面会按 InsRows 插进表里）
            var need = r0 + lines.length;
            if (need > this.rows.length && growMode !== 'none') {
                this.appendBlankRows(need - this.rows.length);
            }

            var lastR = r0, lastC = c0, n = 0;
            for (var i = 0; i < lines.length; i++) {
                var r = r0 + i;
                if (r >= this.rows.length) break;
                var cells = lines[i].split('\t');
                for (var j = 0; j < cells.length; j++) {
                    var c = c0 + j;
                    if (c >= this.columns.length) break;
                    if (this.setCellValue(r, c, cells[j])) n++;
                    if (c > lastC) lastC = c;
                }
                if (r > lastR) lastR = r;
            }
            this.setSelection(r0, c0, lastR, lastC);
            if (ownGroup) this.endUndoGroup();
            return n;
        }

        getSelectionText() {
            var m = this.getSelectionMatrix();
            return m.map(function (line) { return line.join('\t'); }).join('\n');
        }
        /* ---------------- 就地编辑（浮层 textarea） ---------------- */

        isEditing() {
            return !!this._editing;
        }

        _beginEdit(r, c, initialText, mode) {
            if (!this.columns.length) return false;
            var isFilter = mode === 'filter';
            if (isFilter) {
                if (!this.showFilterRow) return false;
            } else {
                if (!this.editable) return false;
                if (r < 0 || r >= this.rows.length) return false;      // 还没加载的行不能改
                var col = this.columns[c];
                if (!col || col.readonly) return false;
                /* 图片列没有“文字”可编辑：双击走 onImageDblClick 回调，F2 / 直接打字也不能进来 */
                if (col.type === 'image') return false;
            }
            this._commitEdit();
            this._editing = {
                row: r, col: c, mode: isFilter ? 'filter' : 'cell',
                original: isFilter ? (this.filters[this.columns[c].key] || '') : this.getCellValue(r, c)
            };
            var ed = this.editor;
            /* 浮层里再提示一次（只在没内容时可见）：% 通配，'' 表示空值 */
            ed.placeholder = isFilter ? "% 通配，'' 为空" : '';
            ed.value = initialText != null ? String(initialText) : String(this._editing.original);
            ed.style.display = 'block';
            this._syncEditorRect();
            ed.focus();
            if (initialText != null) {
                try { ed.setSelectionRange(ed.value.length, ed.value.length); } catch (e) { }
            } else {
                try { ed.select(); } catch (e) { }
            }
            this._invalidate();
            if (!isFilter) this._emit('onEditStart', r, c);
            return true;
        }

        _syncEditorRect() {
            if (!this._editing) return;
            var st = this._editing;
            var col = this.columns[st.col];
            if (!col) return;
            var body = this._bodyRect();
            var h, y;
            if (st.mode === 'filter') {
                h = this.filterHeight;
                y = this.headerHeight;
            } else {
                h = this._rowHeightOf(st.row);
                y = body.y + this._rowOffsetOf(st.row) - this.scrollTop;
            }
            var x = body.x + (this._colOffsets[st.col] || 0) - this.scrollLeft;
            var w = col.width;

            var visible = (x + w > body.x) && (x < body.x + body.w)
                && (y + h > body.y - (st.mode === 'filter' ? this.filterHeight : 0))
                && (y < body.y + body.h);

            var ed = this.editor;
            ed.style.display = visible ? 'block' : 'none';
            ed.style.left = Math.round(x) + 'px';
            ed.style.top = Math.round(y) + 'px';
            ed.style.width = Math.round(w) + 'px';
            ed.style.height = Math.round(h) + 'px';
            ed.style.fontSize = this.fontSize + 'px';
            ed.style.fontFamily = this.fontFamily;
            /* 行高与 canvas 绘制一致：多行内容在编辑框里也按同样的行距排，
             * padding-top 补偿“单行自动居中”的那点偏移（与 _paintBody 的基线算法对齐） */
            var lineH = (st.mode === 'filter' ? Math.max(14, h - 6) : this._lineHeight());
            ed.style.lineHeight = lineH + 'px';
            ed.style.paddingTop = Math.max(0, Math.round((h - lineH) / 2) - 2) + 'px';
            ed.style.textAlign = col.align || 'left';
        }

        _commitEdit(move) {
            if (!this._editing || !this.editor) return false;
            var st = this._editing;
            var val = this.editor.value;
            this._editing = null;
            this.editor.value = '';
            this.editor.style.display = 'none';

            if (st.mode === 'filter') {
                var col = this.columns[st.col];
                if (col) {
                    var oldVal = this.filters[col.key] || '';
                    if (String(oldVal) !== String(val)) {
                        this.setFilter(col.key, val);
                        this._emit('onFilterChange', col.key, val);
                    }
                }
            } else {
                this.setCellValue(st.row, st.col, val);
            }
            this._invalidate();

            if (move === 'down') this._moveTo(st.row + 1, st.col, false);
            else if (move === 'up') this._moveTo(st.row - 1, st.col, false);
            else if (move === 'right') this._moveTo(st.row, st.col + 1, false);
            else if (move === 'left') this._moveTo(st.row, st.col - 1, false);
            return true;
        }

        _cancelEdit() {
            if (!this._editing || !this.editor) { this._editing = null; return false; }
            this._editing = null;
            this.editor.value = '';
            this.editor.style.display = 'none';
            this._invalidate();
            return true;
        }

        _onEditorKeyDown(e) {
            var self = this;
            if (e.isComposing || this._composing) {
                if (e.key !== 'Escape') return;      // 输入法组字过程中的回车/方向键交给输入法
            }
            if (e.key === 'Escape') {
                e.preventDefault(); e.stopPropagation();
                self._cancelEdit();
                self.canvas.focus();
            } else if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault(); e.stopPropagation();
                self._commitEdit('down');
                self.canvas.focus();
            } else if (e.key === 'Tab') {
                e.preventDefault(); e.stopPropagation();
                self._commitEdit(e.shiftKey ? 'left' : 'right');
                self.canvas.focus();
            } else {
                e.stopPropagation();
            }
        }
        /* ---------------- 鼠标 ---------------- */

        _onMouseDown(e) {
            if (e.button !== 0) return;
            var pt = this._localPoint(e);
            var hit = this._hitTest(pt.x, pt.y);
            this.canvas.focus();

            if (hit.area === 'vthumb' || hit.area === 'hthumb' || hit.area === 'vtrack' || hit.area === 'htrack') {
                this._commitEdit();
                this._onScrollbarDown(hit, pt);
                e.preventDefault();
                return;
            }
            if (hit.area === 'header') {
                this._commitEdit();
                if (hit.resizeCol >= 0) {
                    var col = this.columns[hit.resizeCol];
                    this._drag = { kind: 'colresize', col: hit.resizeCol, startX: pt.x, startW: col.width };
                } else if (hit.col >= 0) {
                    this._toggleSortByColumn(hit.col);
                }
                e.preventDefault();
                return;
            }
            if (hit.area === 'filter') {
                if (hit.col >= 0) {
                    this._beginEdit(0, hit.col, this.filters[this.columns[hit.col].key] || '', 'filter');
                }
                e.preventDefault();
                return;
            }
            if (hit.area === 'corner') {
                this._commitEdit();
                this.selectAll();
                e.preventDefault();
                return;
            }
            if (hit.area === 'gutter') {
                this._commitEdit();
                var gr = clamp(hit.row, 0, this._rowTotal() - 1);
                this.anchor = { r: gr, c: 0 };
                this.setSelection(gr, 0, gr, Math.max(0, this.columns.length - 1));
                this._drag = { kind: 'rowselect' };
                e.preventDefault();
                return;
            }
            if (hit.area === 'rowedge') {
                this._commitEdit();
                var rr = clamp(hit.row, 0, this._rowTotal() - 1);
                this._drag = {
                    kind: 'rowresize', row: rr,
                    startY: pt.y, startH: this._rowHeightOf(rr)
                };
                e.preventDefault();
                return;
            }
            if (hit.area !== 'body') return;

            this._commitEdit();
            var row = clamp(hit.row, 0, this._rowTotal() - 1);
            var c = clamp(hit.col, 0, Math.max(0, this.columns.length - 1));
            if (e.shiftKey) {
                this.setSelection(this.anchor.r, this.anchor.c, row, c);
            } else {
                this.anchor = { r: row, c: c };
                this.setSelection(row, c, row, c);
            }
            this._drag = { kind: 'select' };
            e.preventDefault();
        }

        _onScrollbarDown(hit, pt) {
            var g = hit.geom || this._scrollbarGeom();
            var body = this._bodyRect();
            if (hit.area === 'vtrack') {
                var page = body.h * 0.9;
                this._setScroll(this.scrollTop + (pt.y < g.vThumb.y ? -page : page), this.scrollLeft);
            } else if (hit.area === 'htrack') {
                var hpage = body.w * 0.9;
                this._setScroll(this.scrollTop, this.scrollLeft + (pt.x < g.hThumb.x ? -hpage : hpage));
            } else if (hit.area === 'vthumb') {
                this._drag = { kind: 'vthumb', startY: pt.y, startTop: this.scrollTop, geom: g };
            } else if (hit.area === 'hthumb') {
                this._drag = { kind: 'hthumb', startX: pt.x, startLeft: this.scrollLeft, geom: g };
            }
        }
        _onMouseMove(e) {
            var pt = this._localPoint(e);

            if (this._drag) {
                var d = this._drag;
                if (d.kind === 'colresize') {
                    this.setColumnWidth(d.col, d.startW + (pt.x - d.startX));
                    return;
                }
                if (d.kind === 'rowresize') {
                    this.setRowHeightAt(d.row, d.startH + (pt.y - d.startY));
                    return;
                }
                if (d.kind === 'vthumb') {
                    var g = d.geom || this._scrollbarGeom();
                    var body = this._bodyRect();
                    var travel = g.vTrack.h - g.vThumb.h;
                    if (travel > 0) {
                        var maxScroll = Math.max(0, this._contentHeight() - body.h);
                        this._setScroll(d.startTop + ((pt.y - d.startY) / travel) * maxScroll, this.scrollLeft);
                    }
                    return;
                }
                if (d.kind === 'hthumb') {
                    var gh = d.geom || this._scrollbarGeom();
                    var bh = this._bodyRect();
                    var travelH = gh.hTrack.w - gh.hThumb.w;
                    if (travelH > 0) {
                        var maxScrollH = Math.max(0, this._contentWidth() - bh.w);
                        this._setScroll(this.scrollTop, d.startLeft + ((pt.x - d.startX) / travelH) * maxScrollH);
                    }
                    return;
                }
                if (d.kind === 'select' || d.kind === 'rowselect') {
                    this._autoScrollOnDrag(pt);
                    var row = clamp(this._rowAtY(pt.y), 0, this._rowTotal() - 1);
                    var colHit = this._colAtX(pt.x);
                    var c = colHit >= 0 ? colHit : this.sel.c2;
                    c = clamp(c, 0, Math.max(0, this.columns.length - 1));
                    if (d.kind === 'rowselect') {
                        this.setSelection(this.anchor.r, 0, row, Math.max(0, this.columns.length - 1));
                    } else {
                        this.setSelection(this.anchor.r, this.anchor.c, row, c);
                    }
                    return;
                }
                return;
            }

            var hit = this._hitTest(pt.x, pt.y);
            var cur = 'default';
            if (hit.area === 'body') cur = 'cell';
            else if (hit.area === 'rowedge') cur = 'row-resize';
            else if (hit.area === 'header') cur = hit.resizeCol >= 0 ? 'col-resize' : 'pointer';
            else if (hit.area === 'filter') cur = 'text';
            else if (hit.area === 'gutter' || hit.area === 'corner') cur = 'pointer';
            else if (hit.area === 'vthumb') cur = 'ns-resize';
            else if (hit.area === 'hthumb') cur = 'ew-resize';
            if (this.canvas.style.cursor !== cur) this.canvas.style.cursor = cur;
        }

        _onMouseUp() {
            this._drag = null;
        }

        _autoScrollOnDrag(pt) {
            var body = this._bodyRect();
            var step = 0;
            if (pt.y > body.y + body.h - 18) step = 14;
            else if (pt.y < body.y + 18) step = -14;
            if (step !== 0) this._setScroll(this.scrollTop + step, this.scrollLeft);

            var hstep = 0;
            if (pt.x > body.x + body.w - 18) hstep = 14;
            else if (pt.x < body.x + 18) hstep = -14;
            if (hstep !== 0) this._setScroll(this.scrollTop, this.scrollLeft + hstep);
        }

        _onDblClick(e) {
            var pt = this._localPoint(e);
            var hit = this._hitTest(pt.x, pt.y);
            if (hit.area === 'body' && hit.col >= 0) {
                var dcol = this.columns[hit.col];
                /* 图片列：不编辑文字，交给页面回调（选图 / 预览） */
                if (dcol && dcol.type === 'image') {
                    if (this.onImageDblClick) this.onImageDblClick(hit.row, hit.col, dcol);
                    e.preventDefault();
                    return;
                }
                this._beginEdit(hit.row, hit.col);
                e.preventDefault();
            } else if (hit.area === 'filter' && hit.col >= 0) {
                this._beginEdit(0, hit.col, this.filters[this.columns[hit.col].key] || '', 'filter');
                e.preventDefault();
            } else if (hit.area === 'header' && hit.resizeCol >= 0) {
                this._autoFitColumn(hit.resizeCol);       // 双击列边界 = 按内容自适应列宽
                e.preventDefault();
            } else if (hit.area === 'rowedge' && hit.row >= 0) {
                this.autoFitRowHeight(hit.row);           // 双击行边界 = 该行按内容自适应
                e.preventDefault();
            }
        }

        _autoFitColumn(c) {
            var col = this.columns[c];
            if (!col || !this.ctx) return;
            this.ctx.font = (this.fontSize) + 'px ' + this.fontFamily;
            var maxW = this.ctx.measureText(toText(col.title)).width + 46;
            var last = Math.min(this.rows.length - 1, this._lastVisibleRow() + 400);
            for (var r = Math.max(0, this._firstVisibleRow()); r <= last; r++) {
                var w = this.ctx.measureText(toText(this.getCellValue(r, c))).width + 26;
                if (w > maxW) maxW = w;
            }
            var width = Math.min(720, Math.max(60, Math.ceil(maxW)));
            col.defaultWidth = width;                    // 【复位列宽】回到双击后的宽度
            this.setColumnWidth(c, width);
        }

        _onWheel(e) {
            if (e.ctrlKey) return;                 // Ctrl+滚轮 = 浏览器缩放，不拦
            e.preventDefault();
            var body = this._bodyRect();
            var unit = e.deltaMode === 1 ? this.rowHeight : (e.deltaMode === 2 ? body.h : 1);
            var dy = e.deltaY * unit;
            var dx = e.deltaX * unit;
            if (e.shiftKey && !dx) { dx = dy; dy = 0; }
            this._setScroll(this.scrollTop + dy, this.scrollLeft + dx);
        }
        /* ---------------- 键盘 / 剪贴板 ---------------- */

        _onKeyDown(e) {
            if (this._editing) return;                   // 编辑器自己处理
            var meta = e.ctrlKey || e.metaKey;
            var k = e.key;
            var maxC = Math.max(0, this.columns.length - 1);

            if (meta && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) this.redo(); else this.undo(); return; }
            if (meta && (k === 'y' || k === 'Y')) { e.preventDefault(); this.redo(); return; }
            if (meta && (k === 'c' || k === 'C')) { e.preventDefault(); this.copySelection(); return; }
            if (meta && (k === 'a' || k === 'A')) { e.preventDefault(); this.selectAll(); return; }
            if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this.clearSelectionValues(); return; }
            if (k === 'F2' || k === 'Enter') { e.preventDefault(); this._beginEdit(this.sel.r1, this.sel.c1); return; }
            if (k === 'Tab') {
                e.preventDefault();
                this._moveActive(0, e.shiftKey ? -1 : 1, false);
                return;
            }
            if (k === 'Escape') {
                this.setSelection(this.sel.r1, this.sel.c1, this.sel.r1, this.sel.c1);
                return;
            }

            var pageRows = Math.max(1, this._lastVisibleRow() - this._firstVisibleRow() - this.overscan * 2);
            var dr = 0, dc = 0;
            switch (k) {
                case 'ArrowUp': dr = -1; break;
                case 'ArrowDown': dr = 1; break;
                case 'ArrowLeft': dc = -1; break;
                case 'ArrowRight': dc = 1; break;
                case 'PageUp': dr = -pageRows; break;
                case 'PageDown': dr = pageRows; break;
                case 'Home':
                    e.preventDefault();
                    this._moveTo(meta ? 0 : this.sel.r1, 0, e.shiftKey);
                    return;
                case 'End':
                    e.preventDefault();
                    this._moveTo(meta ? this._rowTotal() - 1 : this.sel.r1, maxC, e.shiftKey);
                    return;
                default:
                    // 直接敲字 = 以该字符开始编辑（Google Sheets 的行为）
                    if (k && k.length === 1 && !meta && !e.altKey && this.editable) {
                        e.preventDefault();
                        this._beginEdit(this.sel.r1, this.sel.c1, k);
                    }
                    return;
            }
            e.preventDefault();
            this._moveActive(dr, dc, e.shiftKey);
        }

        _onCopyEvent(e) {
            if (this._editing) return;
            var text = this.getSelectionText();
            if (!text) return;
            e.preventDefault();
            if (e.clipboardData) e.clipboardData.setData('text/plain', text);
            this._emit('onCopy', text);
        }

        _onPasteEvent(e) {
            if (this._editing) return;
            var text = '';
            if (e.clipboardData) text = e.clipboardData.getData('text/plain');
            else if (global.clipboardData) text = global.clipboardData.getData('Text');
            if (!text) return;
            e.preventDefault();

            // 要粘贴的行超过了“已加载行”：交给页面先补行（一般是异步取真实数据，取不够才追加空白行），
            // 页面补好后自己调 pasteText()。页面没接这个钩子时退回 pasteText 的默认补空白行。
            var needRows = this.sel.r1 + this._pasteLines(text).length;
            if (needRows > this.rows.length && typeof this.opt.onPasteNeedRows === 'function') {
                this._emit('onPasteNeedRows', needRows, text);
                return;
            }

            var n = this.pasteText(text);
            if (n > 0) this._emit('onPaste', n);
        }
        /* ---------------- 事件绑定 / 重绘 / 生命周期 ---------------- */

        _bindEvents() {
            var self = this;

            this.canvas.addEventListener('mousedown', function (e) { self._onMouseDown(e); });
            this.canvas.addEventListener('dblclick', function (e) { self._onDblClick(e); });
            this.canvas.addEventListener('wheel', function (e) { self._onWheel(e); }, { passive: false });
            this.canvas.addEventListener('keydown', function (e) { self._onKeyDown(e); });
            this.canvas.addEventListener('copy', function (e) { self._onCopyEvent(e); });
            this.canvas.addEventListener('paste', function (e) { self._onPasteEvent(e); });

            this.editor.addEventListener('keydown', function (e) { self._onEditorKeyDown(e); });
            this.editor.addEventListener('blur', function () { self._commitEdit(); });
            this.editor.addEventListener('compositionstart', function () { self._composing = true; });
            this.editor.addEventListener('compositionend', function () { self._composing = false; });

            this._onWindowMouseMove = function (e) { self._onMouseMove(e); };
            this._onWindowMouseUp = function () { self._onMouseUp(); };
            this._onWindowResize = function () { self.resize(); };
            global.addEventListener('mousemove', this._onWindowMouseMove);
            global.addEventListener('mouseup', this._onWindowMouseUp);
            global.addEventListener('resize', this._onWindowResize);

            if (typeof ResizeObserver !== 'undefined') {
                this._ro = new ResizeObserver(function () { self.resize(); });
                this._ro.observe(this.container);
            }
        }

        _invalidate() {
            var self = this;
            if (this._raf) return;
            this._raf = global.requestAnimationFrame(function () {
                self._raf = 0;
                self._paint();
            });
        }

        refresh() {
            this._invalidate();
        }

        focus() {
            if (this.canvas) this.canvas.focus();
        }

        setLoading(v) {
            var b = !!v;
            if (this.loading === b) return;
            this.loading = b;
            this._invalidate();
        }

        setEmptyText(s) {
            this.emptyText = s == null ? '' : String(s);
            this._invalidate();
        }

        /* 滚到底附近了？页面据此决定要不要去取下一批 */
        needsMoreRows(threshold) {
            if (this.rows.length >= this.totalRows) return false;
            var t = threshold == null ? 5 : threshold;
            var body = this._bodyRect();
            var bottomVisible = this._rowIndexAtOffset(this.scrollTop + body.h);
            return bottomVisible >= this.rows.length - t;
        }

        _emit(name) {
            var fn = this.opt[name];
            if (typeof fn !== 'function') return;
            var args = Array.prototype.slice.call(arguments, 1);
            try { fn.apply(this, args); }
            catch (err) { console.error('[CanvasSheet] 回调 ' + name + ' 异常', err); }
        }

        destroy() {
            if (this._raf) { global.cancelAnimationFrame(this._raf); this._raf = 0; }
            if (this._rowMetaTimer) { clearTimeout(this._rowMetaTimer); this._rowMetaTimer = 0; }
            if (this._ro) { try { this._ro.disconnect(); } catch (e) { } this._ro = null; }
            global.removeEventListener('mousemove', this._onWindowMouseMove);
            global.removeEventListener('mouseup', this._onWindowMouseUp);
            global.removeEventListener('resize', this._onWindowResize);
            if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
            if (this.editor && this.editor.parentNode) this.editor.parentNode.removeChild(this.editor);
            if (this.clipboardHelper && this.clipboardHelper.parentNode) {
                this.clipboardHelper.parentNode.removeChild(this.clipboardHelper);
            }
            this.canvas = null; this.editor = null; this.ctx = null;
        }
        /* ---------------- 绘制 ---------------- */

        _paint() {
            this._raf = 0;
            var ctx = this.ctx;
            if (!ctx) return;
            var th = this.theme, W = this.W, H = this.H;

            this._font = this.fontSize + 'px ' + this.fontFamily;
            this._fontBold = 'bold ' + this.fontSize + 'px ' + this.fontFamily;

            ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            ctx.fillStyle = th.bodyBg;
            ctx.fillRect(0, 0, W, H);
            ctx.textBaseline = 'middle';

            if (!this.columns.length) {
                this._paintEmpty();
                this._paintScrollbars();
                return;
            }

            var body = this._bodyRect();

            // 数据区（裁剪到视口，坐标系平移成“内容坐标”）
            ctx.save();
            ctx.beginPath();
            ctx.rect(body.x, body.y, body.w, body.h);
            ctx.clip();
            ctx.translate(body.x - this.scrollLeft, body.y - this.scrollTop);
            this._paintBody();
            ctx.restore();

            if (!this.rows.length) this._paintEmptyBody(body);

            if (this.showRowIndex) this._paintGutter(body);
            this._paintHeader(body);
            if (this.showFilterRow) this._paintFilterRow(body);
            this._paintCorner(body);
            this._paintScrollbars();
            this._paintLoading(body);
        }
        _paintBody() {
            var ctx = this.ctx, th = this.theme, offs = this._colOffsets;
            var r0 = this._firstVisibleRow(), r1 = this._lastVisibleRow();
            var c0 = this._firstVisibleCol(), c1 = this._lastVisibleCol();
            var loaded = this.rows.length;
            var left = offs[c0] || 0;
            var right = offs[c1 + 1] || left;
            var yTop = this._rowOffsetOf(r0), yBot = this._rowOffsetOf(r1 + 1);
            var i, r, c, col, v, txt;

            // ① 还没加载进来的行（滚动条已经把它们算进去了）：淡底
            if (r1 >= loaded) {
                var pTop = this._rowOffsetOf(Math.max(loaded, r0));
                if (yBot > pTop) {
                    ctx.fillStyle = th.pendingBg;
                    ctx.fillRect(left, pTop, Math.max(0, right - left), yBot - pTop);
                }
            }

            // ② 前端追加的空白行
            for (r = r0; r <= Math.min(r1, loaded - 1); r++) {
                if (!this.rows[r] || !this.rows[r].isNew) continue;
                ctx.fillStyle = th.newRowBg;
                ctx.fillRect(left, this._rowOffsetOf(r), Math.max(0, right - left), this._rowHeightOf(r));
            }

            // ③ 只读列：整列淡底
            for (c = c0; c <= c1; c++) {
                col = this.columns[c];
                if (!col || !col.readonly) continue;
                ctx.fillStyle = th.readonlyBg;
                ctx.fillRect(offs[c], yTop, Math.max(0, col.width), Math.max(0, yBot - yTop));
            }

            // ④ 选区底色
            var b = this._selBounds();
            var sx0 = offs[b.left] || 0;
            var sx1 = offs[b.right + 1] || sx0;
            var sy0 = this._rowOffsetOf(b.top);
            var sy1 = this._rowOffsetOf(b.bottom + 1);
            if (sx1 > sx0 && sy1 > sy0) {
                ctx.fillStyle = th.selFill;
                ctx.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
            }

            // ⑤ 网格线（一次 path 画完，别一格一格 stroke）
            ctx.strokeStyle = th.gridColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (c = c0; c <= c1 + 1; c++) {
                var vx = Math.round(offs[c]) + 0.5;
                ctx.moveTo(vx, yTop);
                ctx.lineTo(vx, yBot);
            }
            for (r = r0; r <= r1 + 1; r++) {
                var vy = Math.round(this._rowOffsetOf(r)) + 0.5;
                ctx.moveTo(left, vy);
                ctx.lineTo(right, vy);
            }
            ctx.stroke();

            /* ⑤-2 图片列（col.type === 'image'）：缩略图画在网格线之后，免得被线压住。
             *   值不放在 row.data[列key] 里（那里只留短文本），图片地址在 row.img[列key]。 */
            for (var ir = r0; ir <= Math.min(r1, loaded - 1); ir++) {
                var irow = this.rows[ir];
                if (!irow || !irow.img) continue;
                var iy = this._rowOffsetOf(ir);
                var ihh = this._rowHeightOf(ir);
                for (var ic = c0; ic <= c1; ic++) {
                    var icol = this.columns[ic];
                    if (!icol || icol.type !== 'image') continue;
                    var iu = irow.img[icol.key];
                    if (!iu) continue;
                    this._drawCellImage(ctx, iu, offs[ic] + 1, iy + 1,
                        Math.max(0, icol.width - 3), Math.max(0, ihh - 3));
                }
            }

            // ⑥ 文字（自动换行时一行一格可能占多行）
            ctx.font = this._font;
            var pad = 8;
            var lineH = this._lineHeight();
            for (r = r0; r <= Math.min(r1, loaded - 1); r++) {
                var row = this.rows[r];
                if (!row) continue;
                var ry = this._rowOffsetOf(r);
                var rh = this._rowHeightOf(r);
                for (c = c0; c <= c1; c++) {
                    col = this.columns[c];
                    if (!col) continue;
                    v = row.data[col.key];
                    if (v == null || v === '') continue;
                    var lines = this._cellLines(r, c, Math.max(1, Math.floor((this.maxRowHeight - 8) / lineH)));
                    var ln = lines.length;
                    if (!ln) continue;
                    ctx.fillStyle = col.readonly ? th.readonlyText : th.text;
                    ctx.textAlign = col.align || 'left';
                    var totalH = ln * lineH;
                    var baseY = ry + Math.max(0, rh - totalH) / 2 + lineH / 2;
                    for (i = 0; i < ln; i++) {
                        txt = fitText(ctx, lines[i], col.width - pad * 2);
                        if (!txt) continue;
                        var ty = baseY + i * lineH;
                        if (ctx.textAlign === 'right') ctx.fillText(txt, offs[c] + col.width - pad, ty);
                        else if (ctx.textAlign === 'center') ctx.fillText(txt, offs[c] + col.width / 2, ty);
                        else ctx.fillText(txt, offs[c] + pad, ty);
                    }
                }
            }
            // ⑦ 改过还没保存的格子：右下角小三角
            for (r = r0; r <= Math.min(r1, loaded - 1); r++) {
                for (c = c0; c <= c1; c++) {
                    if (!this._dirty[r + ':' + c]) continue;
                    col = this.columns[c];
                    if (!col) continue;
                    var mx = offs[c] + col.width;
                    var my = this._rowOffsetOf(r + 1);
                    ctx.fillStyle = th.dirtyMark;
                    ctx.beginPath();
                    ctx.moveTo(mx - 9, my - 1);
                    ctx.lineTo(mx - 1, my - 1);
                    ctx.lineTo(mx - 1, my - 9);
                    ctx.closePath();
                    ctx.fill();
                }
            }

            // ⑧ 选区边框 + 活动单元格（2px 蓝框）
            if (sx1 > sx0 && sy1 > sy0) {
                ctx.strokeStyle = th.selBorder;
                ctx.lineWidth = 1;
                ctx.strokeRect(sx0 + 0.5, sy0 + 0.5, Math.max(0, sx1 - sx0 - 1), Math.max(0, sy1 - sy0 - 1));
            }
            var ac = this.columns[this.sel.c1];
            if (ac) {
                var ax = offs[this.sel.c1] || 0;
                var ay = this._rowOffsetOf(this.sel.r1);
                var ah = this._rowHeightOf(this.sel.r1);
                ctx.strokeStyle = th.selBorder;
                ctx.lineWidth = 2;
                ctx.strokeRect(ax + 1, ay + 1, Math.max(0, ac.width - 2), Math.max(0, ah - 2));
            }
        }
        _paintHeader(body) {
            var ctx = this.ctx, th = this.theme, offs = this._colOffsets;
            var h = this.headerHeight;

            ctx.save();
            ctx.beginPath();
            ctx.rect(body.x, 0, body.w, h);
            ctx.clip();
            ctx.fillStyle = th.headerBg;
            ctx.fillRect(body.x, 0, body.w, h);
            ctx.translate(body.x - this.scrollLeft, 0);

            var c0 = this._firstVisibleCol(), c1 = this._lastVisibleCol();
            var sortedKey = this.sortState.key, dir = this.sortState.dir;
            /* 表头字体：headerFontSize 有值时单独放大（不传 = 与以前完全一致） */
            var hFont = this.headerFontSize
                ? 'bold ' + this.headerFontSize + 'px ' + this.fontFamily
                : this._fontBold;

            for (var c = c0; c <= c1; c++) {
                var col = this.columns[c];
                if (!col) continue;
                var x = offs[c], w = col.width;
                var isSorted = !!dir && sortedKey === col.key;
                if (isSorted) {
                    ctx.fillStyle = th.headerActiveBg;
                    ctx.fillRect(x, 0, w, h);
                }
                var label = toText(col.title);
                if (isSorted) label += (dir === 'ASC' ? ' ▲' : ' ▼');

                ctx.font = hFont;
                ctx.fillStyle = isSorted ? th.headerActiveText : th.headerText;
                ctx.textAlign = 'center';
                ctx.fillText(fitText(ctx, label, w - 22), x + w / 2, h / 2 + 0.5);

                if (this.filters[col.key]) {
                    ctx.fillStyle = th.headerActiveText;
                    ctx.beginPath();
                    ctx.arc(x + w - 9, h / 2, 3, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.strokeStyle = th.gridColor;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(Math.round(x) + 0.5, 5);
                ctx.lineTo(Math.round(x) + 0.5, h - 5);
                ctx.stroke();
            }
            ctx.restore();

            ctx.strokeStyle = th.headerBorder;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(body.x, h - 0.5);
            ctx.lineTo(body.x + body.w, h - 0.5);
            ctx.stroke();
        }

        _paintFilterRow(body) {
            var ctx = this.ctx, th = this.theme, offs = this._colOffsets;
            var fr = this._filterRect();
            if (fr.h <= 0) return;

            ctx.save();
            ctx.beginPath();
            ctx.rect(fr.x, fr.y, fr.w, fr.h);
            ctx.clip();
            ctx.fillStyle = th.filterBg;
            ctx.fillRect(fr.x, fr.y, fr.w, fr.h);
            ctx.translate(fr.x - this.scrollLeft, 0);
            ctx.font = this._font;
            ctx.textAlign = 'left';

            var c0 = this._firstVisibleCol(), c1 = this._lastVisibleCol();
            for (var c = c0; c <= c1; c++) {
                var col = this.columns[c];
                if (!col) continue;
                var x = offs[c], w = col.width;
                var editingThis = this._editing && this._editing.mode === 'filter' && this._editing.col === c;
                var val = this.filters[col.key];

                if (!editingThis) {
                    /* 有值就显示值；空格子显示提示 —— 让人一眼看出 % 是通配符
                     * （提示文字按列宽挑，列窄时自动换成短的一档，见 FILTER_HINTS） */
                    var txt = val ? fitText(ctx, val, w - 16) : this._filterHintText(w - 16);
                    ctx.fillStyle = val ? th.filterText : th.filterPlaceholder;
                    if (txt) ctx.fillText(txt, x + 7, fr.y + fr.h / 2);
                }

                ctx.strokeStyle = th.gridColor;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(Math.round(x) + 0.5, fr.y + 5);
                ctx.lineTo(Math.round(x) + 0.5, fr.y + fr.h - 5);
                ctx.stroke();
            }
            ctx.restore();

            ctx.strokeStyle = th.headerBorder;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(fr.x, fr.y + fr.h - 0.5);
            ctx.lineTo(fr.x + fr.w, fr.y + fr.h - 0.5);
            ctx.stroke();
        }

        _paintGutter(body) {
            var ctx = this.ctx, th = this.theme;
            var w = this.indexWidth;

            ctx.fillStyle = th.indexBg;
            ctx.fillRect(0, body.y, w, body.h);

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, body.y, w, body.h);
            ctx.clip();
            ctx.translate(0, body.y - this.scrollTop);

            var b = this._selBounds();
            var r0 = this._firstVisibleRow(), r1 = this._lastVisibleRow();
            var r;

            for (r = r0; r <= r1; r++) {
                if (r < b.top || r > b.bottom) continue;
                ctx.fillStyle = th.indexActiveBg;
                ctx.fillRect(0, this._rowOffsetOf(r), w, this._rowHeightOf(r));
            }

            ctx.font = this._font;
            ctx.textAlign = 'right';
            for (r = r0; r <= r1; r++) {
                var gy = this._rowOffsetOf(r), gh = this._rowHeightOf(r);
                ctx.fillStyle = r < this.rows.length ? th.indexText : th.filterPlaceholder;
                ctx.fillText(String(r + 1), w - 10, gy + gh / 2);
                ctx.strokeStyle = th.gridColor;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(0, gy + gh + 0.5);
                ctx.lineTo(w, gy + gh + 0.5);
                ctx.stroke();
            }
            ctx.restore();

            ctx.strokeStyle = th.headerBorder;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(w - 0.5, body.y);
            ctx.lineTo(w - 0.5, body.y + body.h);
            ctx.stroke();
        }
        _paintCorner(body) {
            var ctx = this.ctx, th = this.theme;
            var w = this.indexWidth;
            var h = this.headerHeight + (this.showFilterRow ? this.filterHeight : 0);

            ctx.fillStyle = th.headerBg;
            ctx.fillRect(0, 0, w, h);

            ctx.strokeStyle = th.gridColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(w - 0.5, 0);
            ctx.lineTo(w - 0.5, h);
            ctx.moveTo(0, h - 0.5);
            ctx.lineTo(w, h - 0.5);
            if (this.showFilterRow) {
                ctx.moveTo(0, this.headerHeight - 0.5);
                ctx.lineTo(w, this.headerHeight - 0.5);
            }
            ctx.stroke();

            var total = this.totalRows || this.rows.length || 0;
            ctx.font = this._font;
            ctx.fillStyle = th.indexText;
            ctx.textAlign = 'center';
            ctx.fillText(fitText(ctx, total ? ('共 ' + total + ' 行') : '共 0 行', w - 8), w / 2, this.headerHeight / 2);
        }

        _paintScrollbars() {
            var ctx = this.ctx, th = this.theme;
            var g = this._scrollbarGeom();

            ctx.fillStyle = th.scrollTrack;
            ctx.fillRect(g.vTrack.x, g.vTrack.y, g.vTrack.w, g.vTrack.h);
            ctx.fillRect(g.hTrack.x, g.hTrack.y, g.hTrack.w, g.hTrack.h);

            ctx.fillStyle = th.scrollThumb;
            if (g.vEnabled) fillRoundRect(ctx, g.vThumb.x, g.vThumb.y, g.vThumb.w, g.vThumb.h, 4);
            if (g.hEnabled) fillRoundRect(ctx, g.hThumb.x, g.hThumb.y, g.hThumb.w, g.hThumb.h, 4);
        }

        _paintLoading(body) {
            if (!this.loading) return;
            var ctx = this.ctx, th = this.theme;
            var text = '加载中…';
            ctx.font = this._font;
            var tw = ctx.measureText(text).width + 32;
            var x = body.x + (body.w - tw) / 2;
            var y = body.y + body.h - 48;
            if (x < body.x) x = body.x;
            ctx.fillStyle = th.loadingBg;
            fillRoundRect(ctx, x, y, tw, 28, 14);
            ctx.fillStyle = th.loadingText;
            ctx.textAlign = 'center';
            ctx.fillText(text, x + tw / 2, y + 15);
        }

        _paintEmpty() {
            var ctx = this.ctx, th = this.theme;
            ctx.font = this._fontBold || this._font;
            ctx.fillStyle = th.emptyText;
            ctx.textAlign = 'center';
            ctx.fillText(toText(this.emptyText), this.W / 2, this.H / 2);
        }

        /* 有列没行（查询结果 0 件）时，把提示画在数据区中央 */
        _paintEmptyBody(body) {
            var ctx = this.ctx, th = this.theme;
            ctx.font = this._font;
            ctx.fillStyle = th.emptyText;
            ctx.textAlign = 'center';
            ctx.fillText(toText(this.emptyText), body.x + body.w / 2, body.y + body.h / 2);
        }
















    }

    global.CanvasSheet = CanvasSheet;
})(window);
