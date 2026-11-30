var SHEET_STYLE_WHITELIST = ['color', 'background-color', 'font-weight', 'font-style',
    'font-size', 'text-align', 'text-decoration', 'vertical-align', 'white-space'];

function sheetStyleKeyToCamel(key) {
    return String(key).trim().toLowerCase().replace(/-([a-z])/g, function (m, ch) {
        return ch.toUpperCase();
    });
}

/* ------------------------------------------------------------------
 * A8 / A14：单元格样式白名单（禁止 eval）
 *   原来 CreateTdEle() 用 eval("a.style.color = '…'") 回填样式：
 *     ① 变量 a 根本不存在 → 只要 styles 里有值就 ReferenceError；
 *     ② 样式值会被当作 JS 代码执行（值若来自后端数据 = 注入面）。
 *   现在统一走 applySheetStyles()：只认白名单里的 CSS 属性，直接写 td.style；
 *   键名同时接受 "color" 与 "background-color" 两种写法（后者自动转驼峰）。
 * ------------------------------------------------------------------ */
function applySheetStyles(td, styles) {
    if (!td || !td.style || !styles) return;
    for (var key in styles) {
        if (!Object.prototype.hasOwnProperty.call(styles, key)) continue;
        var norm = String(key).trim().toLowerCase();
        if (SHEET_STYLE_WHITELIST.indexOf(norm) < 0) {
            if (typeof logToScreen === 'function') logToScreen('[Sheet] 忽略非白名单样式：' + key);
            continue;
        }
        var val = styles[key];
        if (val == null) continue;
        td.style[sheetStyleKeyToCamel(norm)] = String(val);
    }
}

class Sheet {

    /* ------------------------------------------------------------------
     * A5：document 级的 keydown 只绑一次，之后始终转发给"当前活动实例"。
     *   不要在 constructor 里用 $(document).keydown(...) 绑实例方法：
     *   页面每翻一页 / 筛一次 / 更新一次都会 new Sheet(...)，那样就往 document
     *   上多叠一层监听 —— Delete、Ctrl+C 会被执行多次，而且每层闭包都攥着
     *   旧实例的全部 cells，旧实例永远回收不掉（内存单调增长）。
     * ------------------------------------------------------------------ */
    static _bindDocumentKeydown() {
        if (Sheet._keydownBound) return;
        if (typeof window.jQuery !== 'function') return;   // 没引 jQuery 的页面不绑（也不需要）
        Sheet._keydownBound = true;
        window.jQuery(document).on('keydown.__sheet', function (e) {
            var s = Sheet._active;
            if (s && typeof s.CellKeySousa === 'function') return s.CellKeySousa(e);
        });
    }

    //初始化
    constructor(rowCount, columnCount) {
        this.selectCellBgColor = "#00ffff";
        this.isEditBgColor = "yellow";

        this.ColStyle = document.getElementById('myStyles');;
        //属性样式列
        this.o_columns = {};
        this.columns = [];     // 存储列的数组
        this.ShowColumns = []; // 存储列的数组
        this.arrReadOnlyCols = [];// 对应 画面列 （不对应数据列）
        this.ScreenColumns = [];
        this.data_source = {};
        this.title_source = {};
        this.cells = {};
        this.rowCount = rowCount; // 行数
        this.columnCount = columnCount; // 列数
        this.filter = true; //筛选行
        this.HtmlSheetTable = document.getElementById('sheetTable');
        this.HtmlSheetTbody = document.createElement('tbody');
        this.changedRows = []; // 存储行的数组
        //TD的开始 tabindex  每次++1
        this.tabindex_idx = 100;
        this.filter = {};
        this.tdIsMouseDown = false;
        this.trIsMouseDown = false;
        this.renderStartIdx = 0;

        /* A15：滚动加载（无限滚动）相关状态
         *   totalRowCount —— 全表行数（BindData() 从 Table2 的 cnt 带进来）；
         *   firstRowNumber —— 网格第一行在整个结果集里的行号（第 1 页 = 1）。
         *                     从【后页】进入第 N 页时，前面的行并不在网格里，
         *                     算"还剩多少行"必须把它扣掉，否则占位高度会偏大；
         *   bottomSpacer  —— tbody 末尾的占位行，按"还没加载的行数 × 行高"撑高度；
         *   blankRowElem  —— 末尾那行空白行（可编辑追加），追加数据时要先摘掉再补回来；
         *   _rowHeight    —— 实测行高缓存（0 = 还没测过）。 */
        this.totalRowCount = 0;
        this.firstRowNumber = 1;
        this.bottomSpacer = null;
        this.blankRowElem = null;
        this._rowHeight = 0;
        this.SelectCells = {
            startR: 0, startC: 0, endR: 0, endC: 0,
            Cells: [],
            GetSelectRows: function () {
                var rs = [];



                for (let i = 0; i <= this.Cells.length - 1; i++) {
                    let r = this.Cells[i].r;
                    if (rs.includes(r)) {
                        logToScreen("存在");
                    } else {
                        rs.push(r);
                    }


                }
                return rs;
            }
        };


        //TR FOCUS
        this.trFocus = (event) => {
            let that$ = $($(event)[0].target);
            logToScreen("[TR] FOCUS:" + that$.attr("r"));
        }

        this.tdClick = (event) => {

            let that$ = $(event.currentTarget);

            let r = parseInt(that$.attr("r"), 10);
            //let c = parseInt(that$.attr("c"), 10);



        }

        this.tdKeyDown = (event) => {
            //let that$ = $($(event)[0].target);
            //if (that$.attr("isEdit") == "1") {
            //    setTimeout(function () {
            //        that$.attr("contenteditable", "true");
            //        const range = document.createRange();
            //        range.selectNodeContents(that$[0]);
            //        const selection = window.getSelection();
            //        selection.removeAllRanges(); // 清除之前的选择
            //        selection.addRange(range); // 添加新的选择

            //    }, 1);
            //    //event.stopPropagation(); // 阻止事件冒泡
            //}
        }


        //TD FOCUS
        this.tdFocus = (event) => {

            logToScreen("TD FOCUS Start");

            let td = event.currentTarget;
            let that$ = $(event.currentTarget);
            let this2 = this;
            let r = parseInt($(event.currentTarget.parentNode).attr("r"));
            //let c = event.currentTarget.cellIndex;
            let c = extractNumbers(event.currentTarget.className);
            let isBlankRow = $(event.currentTarget.parentNode).attr("isBlankRow");

            if (!this.arrReadOnlyCols.includes(c) || isBlankRow) {
                setTimeout(function () {
                    that$.attr('contenteditable', "true");
                }, 10);
                setTimeout(function () {
                    this2.selectAll(td);

                }, 30);

            } else {
                event.currentTarget.setAttribute('isEdit', "false");
            }


            this.ClearAllSelectCells();
            logToScreen("TD FOCUS : SelectCells.Cells.length:" + this.SelectCells.Cells.length);
            this.SelectCells.Cells.push({ r: r, c: c, old_bg_color: that$.css("background-color") });
            $(this.Cells(r, c).ele).css("background-color", this.selectCellBgColor);

            logToScreen("TD FOCUS : SelectCells.Cells.length:" + this.SelectCells.Cells.length);


            logToScreen("TD FOCUS : END");
        }

        this.setCursorToStart = function (tdElement) {
            // 确保传入的元素是可编辑的
            if (!tdElement.isContentEditable) {
                console.error("Element is not editable");
                return;
            }

            // 创建一个 Range 对象
            const range = document.createRange();
            // 选择第一个子节点（文本节点）
            const firstChild = tdElement.firstChild;

            const textNode = tdElement.firstChild || document.createTextNode('');

            if (textNode) {
                // 将 Range 的起始位置设置到文本节点的开始位置
                range.setStart(textNode, 0);
                range.collapse(true); // 折叠成一个光标位置

                // 清空当前的选择
                const selection = window.getSelection();
                selection.removeAllRanges();
                // 添加新的范围
                selection.addRange(range);
            }
        }

        this.selectAll = function (td) {
            const range = document.createRange();
            range.selectNodeContents(td);
            const selection = window.getSelection();
            selection.removeAllRanges(); // 清除之前的选择
            selection.addRange(range); // 选中新的范围

        }



        //TD BLUR
        this.tdBlur = (event) => {
            let that$ = $(event.currentTarget);
            let r = parseInt($(event.currentTarget.parentNode).attr("r"));
            //let c = event.currentTarget.cellIndex;
            //alert(that$.text());
            let c = extractNumbers(event.currentTarget.className);

            this.SetCellValue(r, c, that$.text());
            event.currentTarget.setAttribute('contenteditable', "false");

            logToScreen("tdBlur   row:" + r + "   col:" + c);
        }

        this.SetCellValue = (r, c, txt) => {
            let that$ = $(this.Cells(r, c).ele);
            $(this.Cells(r, c).ele).text(txt);
            this.Cells(r, c).value = txt;
            this.Cells(r, c).isChanged = (this.Cells(r, c).value != this.Cells(r, c).old_value);
            //如果改变，背景色黄色
            if (this.Cells(r, c).isChanged) {
                that$.css("background-color", this.isEditBgColor);
                //变更行记录
                if (this.changedRows.indexOf(r) === -1) {
                    this.changedRows.push(r);
                }
            } else {
                that$.css("background-color", "");
            }
        }




        //TD PASTE
        this.tdPaste = (event) => {

            let that$ = $($(event)[0].target);
            let thatSheet = this;
            $("#paste").val("");
            $("#paste").show();
            $("#paste").focus();
            let start_r = parseInt($(event.currentTarget.parentNode).attr("r"));
            //let start_r = parseInt(that$.attr("r"), 10);
            //let start_c = parseInt(that$.attr("c"), 10);
            let start_c = event.currentTarget.cellIndex;
            //let start_c = extractNumbers(event.currentTarget.className);
            ShowLoading();
            setTimeout(function () { ShowLoading(); }, 0);



            setTimeout(function () {

                var text = $("#paste").val();
                var splitor = "\t";

                if (text.indexOf(",") > 0) {
                    splitor = ",";
                }

                if (!text) {
                    //return;
                    return HideLoading();
                }
                //行分割
                const rows = text.split('\n');
                if (rows[rows.length - 1] == "") {
                    rows.pop();
                }

                for (let i = 0; i < rows.length; i++) {

                    //变更行记录
                    if (thatSheet.changedRows.indexOf(i + start_r) === -1) {
                        thatSheet.changedRows.push(i + start_r);
                    }

                    let arr = rows[i].split(splitor);
                    let rowIdx = i + start_r;
                    let isNewTr = (thatSheet.Cells(rowIdx, 1) === undefined);
                    let tr = isNewTr ? thatSheet.CreateTrEleAndCell1Obj(rowIdx) : null;

                    let isBlankRow = false;
                    //HTML TDS
                    if (isNewTr) {
                        thatSheet.rowCount++;
                        for (let c = 1; c <= thatSheet.columnCount; c++) {
                            let td = thatSheet.CreateTdEle(rowIdx, c, true);
                            tr.appendChild(td);
                        }
                        thatSheet.HtmlSheetTbody.appendChild(tr);
                    } else {
                        isBlankRow = ($(thatSheet.Cells(rowIdx, 1).ele.parentNode).attr("isBlankRow") == "1");
                    }

                    //设定对象单元格值
                    //设定HTML对象单元格值
                    for (let cc = start_c; cc <= arr.length - 1 + start_c; cc++) {
                        if (!thatSheet.arrReadOnlyCols.includes(cc) || isNewTr || isBlankRow) {

                            //let dataColIdx = extractNumbers(event.currentTarget.className);
                            thatSheet.Cells(rowIdx, cc).value = arr[cc - start_c];
                            thatSheet.Cells(rowIdx, cc).old_value = arr[cc - start_c];
                            thatSheet.Cells(rowIdx, cc).isChanged = true;
                            thatSheet.Cells(rowIdx, cc).ele.innerText = arr[cc - start_c];
                        }

                    }

                }
                return HideLoading();
            });

        }

        //this.ClearAllSelectCells = debounce(function () {

        //    this.ClearAllSelectCells.cancel();

        //    logToScreen("ClearAllSelectCells : SelectCells.Cells.length:" + this.SelectCells.Cells.length);

        //    for (let i = 0; i <= this.SelectCells.Cells.length - 1; i++) {
        //          try {
        //            $(this.Cells(this.SelectCells.Cells[i].r, this.SelectCells.Cells[i].c).ele).css("background-color", "");
        //        } catch {

        //        }
        //    }
        //}, 0, true);



        this.ClearAllSelectCells = debounce(function () {

            this.ClearAllSelectCells.cancel();

            logToScreen("ClearAllSelectCells : SelectCells.Cells.length:" + this.SelectCells.Cells.length);

            for (let i = 0; i <= this.SelectCells.Cells.length - 1; i++) {
                try {

                    let r = this.SelectCells.Cells[i].r;
                    let c = this.SelectCells.Cells[i].c;
                    //$(this.Cells(this.SelectCells.Cells[i].r, this.SelectCells.Cells[i].c).ele).css("background-color", "");

                    if (this.Cells(r, c).isChanged) {

                        $(this.Cells(r, c).ele).css("background-color", this.isEditBgColor);
                    } else {
                        $(this.Cells(r, c).ele).css("background-color", "");
                    }


                } catch {

                }
            }
            this.SelectCells.Cells = [];
        }, 0, true);


        this.SetSelectCellsBgColor = debounce(function () {

            this.SetSelectCellsBgColor.cancel();

            logToScreen("SetSelectCellsBgColor : SelectCells.Cells.length:" + this.SelectCells.Cells.length);
            console.log("SetSelectCellsBgColor : SelectCells.Cells.length:" + this.SelectCells.Cells.length);
            for (let i = 0; i <= this.SelectCells.Cells.length - 1; i++) {
                try {
                    let r = this.SelectCells.Cells[i].r;
                    let c = this.SelectCells.Cells[i].c;
                    $(this.Cells(r, c).ele).css("background-color", this.selectCellBgColor);
                } catch {

                }
            }

        }, 0, true);




        this.MS_TH1_MouseDown = debounce((event) => {
            this.MS_TH1_MouseDown.cancel();
            //this.MS_TH1_MouseDown = (event) => {
            this.trIsMouseDown = true;
            let that$ = $(event.currentTarget);
            let r = parseInt($(event.currentTarget.parentNode).attr("r"));
            this.ClearAllSelectCells();
            //this.selectRowIndex = parseInt(that$.attr("r"), 10);

            this.SelectCells.startR = r;
            this.SelectCells.startC = 1;
            this.SelectCells.endR = r;
            this.SelectCells.endC = this.columnCount;

            for (let c = 1; c <= 1000; c++) {
                if (this.Cells(r, c) !== undefined && this.Cells(r, c) !== null) {
                    this.SelectCells.Cells.push({ r: r, c: c, old_bg_color: $(this.Cells(r, c).ele).css("background-color") });
                    //$(this.Cells(r, c).ele).css("background-color", this.selectCellBgColor);
                }
            }

            this.SetSelectCellsBgColor();
        }, 300, true);

        this.MS_TH1_MouseUp = (event) => {
            this.trIsMouseDown = false;
            //let that$ = $(event.currentTarget);
            //let r = parseInt(that$.attr("r"), 10);
            //this.ClearAllSelectCells();
            //this.selectRowIndex = parseInt(that$.attr("r"), 10);

            //this.SelectCells.startR = r;
            //this.SelectCells.startC = 1;
            //this.SelectCells.endR = r;
            //this.SelectCells.endC = this.columnCount;

            ////for (let c = 1; c <= 1000; c++) {
            //    if (this.Cells(r, c) !== undefined && this.Cells(r, c) !== null) {
            //        this.SelectCells.Cells.push({ r: r, c: c, old_bg_color: $(this.Cells(r, c).ele).css("background-color") });
            //        $(this.Cells(r, c).ele).css("background-color", "yellow");
            //    }
            //}
        }

        this.MS_TH1_MouseEnter = debounce((event) => {

            this.MS_TH1_MouseEnter.cancel();

            if (!this.trIsMouseDown) return false;

            let that$ = $(event.currentTarget);
            let r = parseInt($(event.currentTarget.parentNode).attr("r"));
            //let c = event.currentTarget.cellIndex;
            let c = extractNumbers(event.currentTarget.className);

            this.SelectCells.endR = r;
            this.SelectCells.endC = this.columnCount;
            this.SelectCells.Cells.push({ r: r, c: c, old_bg_color: that$.css("background-color") });

            let minR = Math.min(this.SelectCells.startR, this.SelectCells.endR);
            let maxR = Math.max(this.SelectCells.startR, this.SelectCells.endR);

            let minC = Math.min(this.SelectCells.startC, this.SelectCells.endC);
            let maxC = Math.max(this.SelectCells.startC, this.SelectCells.endC);

            this.ClearAllSelectCells();
            this.SelectCells.Cells = [];
            for (let i = minR; i <= maxR; i++) {
                for (let j = minC; j <= maxC; j++) {
                    //$(this.Cells(i, j).ele).css("background-color", this.selectCellBgColor);
                    this.SelectCells.Cells.push({ r: i, c: j, old_bg_color: '' });
                }
            }
            this.SetSelectCellsBgColor();
            logToScreen("TD tdMouseEnter : " + r + ":" + c);
        }, 300, true);

        //TD FOCUS
        this.tdMouseDown = (event) => {

            this.ClearAllSelectCells();

            let that$ = $($(event)[0].target);

            let r = parseInt($(event.currentTarget.parentNode).attr("r"));
            //let c = event.currentTarget.cellIndex;
            let c = extractNumbers(event.currentTarget.className);


            this.SelectCells.startR = r;
            this.SelectCells.startC = c;
            this.SelectCells.endR = r;
            this.SelectCells.endC = c;

            this.SelectCells.Cells = [];
            this.SelectCells.Cells.push({ r: r, c: c, old_bg_color: that$.css("background-color") });
            this.tdIsMouseDown = true;

            $(this.Cells(r, c).ele).css("background-color", this.selectCellBgColor);
            logToScreen("TD tdMouseDown : " + r + ":" + c);
        }

        this.tdMouseEnter = debounce((event) => {

            this.tdMouseEnter.cancel();

            if (!this.tdIsMouseDown) return false;

            let that$ = $($(event)[0].target);
            let r = parseInt($(event.currentTarget.parentNode).attr("r"));
            //let c = event.currentTarget.cellIndex;
            let c = extractNumbers(event.currentTarget.className);

            this.SelectCells.endR = r;
            this.SelectCells.endC = c;
            this.SelectCells.Cells.push({ r: r, c: c, old_bg_color: that$.css("background-color") });

            let minR = Math.min(this.SelectCells.startR, this.SelectCells.endR);
            let maxR = Math.max(this.SelectCells.startR, this.SelectCells.endR);

            let minC = Math.min(this.SelectCells.startC, this.SelectCells.endC);
            let maxC = Math.max(this.SelectCells.startC, this.SelectCells.endC);

            this.ClearAllSelectCells();
            this.SelectCells.Cells = [];
            for (let i = minR; i <= maxR; i++) {
                for (let j = minC; j <= maxC; j++) {
                    //$(this.Cells(i, j).ele).css("background-color", this.selectCellBgColor);
                    this.SelectCells.Cells.push({ r: i, c: j, old_bg_color: '' });
                }
            }
            this.SetSelectCellsBgColor();
            logToScreen("TD tdMouseEnter : " + r + ":" + c);
        }, 300, true);

        //this.renderMs100 = debounce(function () {
        //    this.renderMs100.cancel();
        //    alert();
        //}, 300, true);

        this.bodyScrollIsRuning = false;

        this.bodyScroll = debounce2((event) => {

            if (this.renderStartIdx == -1) return;

            //this.bodyScroll.cancel();

            if (this.bodyScrollIsRuning) return;

            this.bodyScrollIsRuning = true;

            const { scrollTop, clientHeight, scrollHeight } = document.documentElement;
            //logToScreen({ scrollTop, clientHeight, scrollHeight });

            if (scrollTop + clientHeight >= scrollHeight - 16) {
                //loadData();


                ShowLoading();

                var that = this;
                setTimeout(() => {
                    that.renderMs(true);

                    // 隐藏加载动画
                    HideLoading();
                }, 500);

                logToScreen(scrollTop + clientHeight >= scrollHeight - 16);
                //this.renderMs100();
            }
            this.bodyScrollIsRuning = false;
        }, 300);

        this.tdMouseUp = (event) => {
            let that$ = $($(event)[0].target);
            let r = parseInt($(event.currentTarget.parentNode).attr("r"));
            //let c = event.currentTarget.cellIndex;
            let c = extractNumbers(event.currentTarget.className);

            // A13：第二行原来写成了 endR，把行号覆盖成列号 → 多格选择的结束位置错乱，
            //      复制出的矩阵与屏幕高亮不一致。这里必须是 endC。
            this.SelectCells.endR = r;
            this.SelectCells.endC = c;
            this.tdIsMouseDown = false;
            logToScreen("TD tdMouseUp : " + r + ":" + c);
        }

        this.tbodyMouseleave = (event) => {
            this.tdIsMouseDown = false;
            //this.trIsMouseDown = false;
            //alert();
            logToScreen("tbodyMouseleave");
        }

        //创建HTML TR 和第一个单元格
        this.CreateTrEleAndCell1Obj = function (r) {

            const msRow = document.createElement('tr');
            //msRow.setAttribute('tabindex', "-1");
            msRow.setAttribute("r", r);
            //msRow.addEventListener("focus", this.trFocus);

            const cell1 = document.createElement('th');
            cell1.className = "th-1";
            cell1.setAttribute("r", r);


            $(cell1).mousedown(this.MS_TH1_MouseDown);
            $(cell1).mouseenter(this.MS_TH1_MouseEnter);
            $(cell1).mouseup(this.MS_TH1_MouseUp);

            let div = document.createElement('div');
            //div.setAttribute("contenteditable", true);
            div.innerText = r;
            //希望：点第一个单元格时有行选择效果

            cell1.appendChild(div);
            msRow.appendChild(cell1);
            return msRow;
        }

        //创建HTML TD
        this.CreateTdEle = function (r, c, isBlankRow) {

            const td = document.createElement('td');

            td.setAttribute('tabindex', "1");

            if (isBlankRow) {
                td.className = "c_" + c;
            } else {
                td.className = "c" + c;
            }


            this.tabindex_idx++;

            //STYLE
            let tmpCell = this.Cells(r, c);
            if (tmpCell == undefined) {
                const newCell = new Cell(r, c);
                this.AddCell(newCell);
                tmpCell = this.Cells(r, c);
            } else {

            }

            // A8：原来这里对每个样式执行 eval("a.style.color = '…'")——
            //     ① 变量 a 不存在，只要 styles 里有值就 ReferenceError；
            //     ② 样式值会被当成 JS 代码执行（值若来自后端数据就是注入面）。
            //     改为白名单属性 + 直接写 td.style（applySheetStyles，绝不 eval）。
            applySheetStyles(td, tmpCell.styles);


            $(td).click(this.tdClick);
            $(td).keydown(this.tdKeyDown);

            $(td).focus(this.tdFocus);
            $(td).blur(this.tdBlur);
            $(td)[0].addEventListener('paste', this.tdPaste);


            $(td).mousedown(this.tdMouseDown);
            $(td).mouseenter(this.tdMouseEnter);
            $(td).mouseup(this.tdMouseUp);


            td.innerText = this.Cells(r, c).value;

            this.Cells(r, c).ele = td;
            this.Cells(r, c)._oldvalue = this.Cells(r, c).value;

            return td;
        }


        //this.documentKeyDown = function () {
        //    // 添加键盘事件监听器

        //}
        this.CellKeySousa = (event) => {
            if (event.key === 'Delete' || event.keyCode === 46) {
                if (this.SelectCells.Cells.length <= 1) return true;

                var r, c;
                for (let i = 0; i <= this.SelectCells.Cells.length - 1; i++) {
                    r = this.SelectCells.Cells[i].r;
                    c = this.SelectCells.Cells[i].c;

                    if (this.Cells(r, c) != undefined
                        && !this.arrReadOnlyCols.includes(c)) {
                        this.SetCellValue(r, c, '');
                    }
                }
            }
            else if (event.key == 13) {
                if (this.SelectCells.Cells.length <= 1) return true;
                $(this.Cells(this.SelectCells.Cells[0].r, this.SelectCells.Cells[0].c + 1).ele).click();
                event.preventDefault();
                return false;
            }
            else if (event.key == 'ArrowUp') {

                alert();

            } else if (event.ctrlKey && event.key === 'c') {

                let arr = [];
                if (this.SelectCells.Cells.length < 1) return true;

                let preR = this.SelectCells.Cells[0].r;
                let mark;
                let cls = [];
                for (let i = 0; i <= this.SelectCells.Cells.length - 1; i++) {
                    if (preR == this.SelectCells.Cells[i].r) {
                        cls.push($(this.Cells(this.SelectCells.Cells[i].r, this.SelectCells.Cells[i].c).ele).text());
                        if (i == this.SelectCells.Cells.length - 1) {
                            arr.push(cls.join("\t"));
                        }
                    } else {
                        arr.push(cls.join("\t"));
                        cls = [];
                        cls.push($(this.Cells(this.SelectCells.Cells[i].r, this.SelectCells.Cells[i].c).ele).text());
                        //arr.push($(this.Cells(this.SelectCells.Cells[i].r, this.SelectCells.Cells[i].c).ele).text() + '\r\n');
                    }
                    preR = this.SelectCells.Cells[i].r;
                }

                // 使用 Clipboard API 复制文本
                // A9：原来 .then() 里引用了不存在的 textToCopy —— alert 抛出的 ReferenceError
                //     正好落进紧跟着的 .catch()，于是"复制其实成功了，用户却永远看不到提示"，
                //     控制台还留下一条误导性的"复制失败"。现在变量先定义好，成功/失败各一句提示。
                const textToCopy = arr.join('\r\n') + '\r\n';
                if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
                    alert('当前浏览器不支持剪贴板 API，请手动选择后用 Ctrl+C 复制');
                    return true;
                }
                navigator.clipboard.writeText(textToCopy)
                    .then(() => {
                        alert('已复制 ' + arr.length + ' 行到剪切板');
                    })
                    .catch(err => {
                        console.error('复制失败', err);
                        alert('复制失败，请手动选择后用 Ctrl+C 复制');
                    });
                // 可以在这里添加你想要执行的逻辑
                event.preventDefault(); // 如果需要，可以阻止默认行为
            }


        }

        // A5：document 级的 keydown 只在静态方法 _bindDocumentKeydown() 里绑一次，
        // 这里只把"当前活动实例"切到 this。原来直接在构造器里调
        //     $(document).keydown( 本实例的 CellKeySousa );
        // 会让每 new 一次 Sheet 就多叠一层监听：翻页 N 次后按 Delete 执行 N 次、
        // Ctrl+C 弹 N 次提示，且旧实例的 cells 被闭包攥住无法回收。
        Sheet._active = this;
        Sheet._bindDocumentKeydown();

        //$(document).scroll(this.bodyScroll);


    }

    AddBlankRow() {
        let start_r = 100;
        let r = this.rowCount + 1;

        for (let i = 0; i <= 100; i++) {
            let tr = this.CreateTrEleAndCell1Obj(r + i);

            let isBlankRow = false;

            $(tr).attr(`isBlankRow`, `1`);
            isBlankRow = true;

            for (let c = 1; c <= this.columnCount; c++) {
                let td = this.CreateTdEle(r, c, true);
                tr.appendChild(td);


                const newCell = new Cell(r + i, c);
                newCell.value = (r + i)+"|"+ c;
                this.AddCell(newCell);
            }
            this.rowCount++;
            this.HtmlSheetTbody.appendChild(tr);
        }

        // A15：占位行永远排最后 —— 否则新加的空白行会跑到"保底空白行"后面，看起来像断档
        if (this.bottomSpacer) this.HtmlSheetTbody.appendChild(this.bottomSpacer);
    }


    BindMsData() {
        //MS
        // A7：列信息一律取 this.title_source（BindData() 里已赋值为 arrTableInfo），
        //     不再读全局 arrTableInfo —— 一旦"标题来源"与全局不同（缓存复用、
        //     按 G_SHOW_COLS 裁剪、多表切换、测试里临时替换等），数据列就会静默错位。
        //     length 提到循环外缓存，避免每个单元格都做一次属性查找。
        const titleSrc = this.title_source || [];
        const dataSrc = this.data_source || [];
        const colLen = titleSrc.length;
        for (let r = 1; r <= dataSrc.length; r++) {
            for (let c = 1; c <= colLen; c++) {
                const newCell = new Cell(r, c);
                newCell.value = this.data_source[r - 1]["" + titleSrc[c - 1].ColumnName + ""];
                this.AddCell(newCell);
            }
        }
    }

    Cells(row, col) {
        if (row == undefined) {
            return this.cells;
        } else {
            return this.cells[[row, col].join("-")];
        }
    }

    AddCell(value) {
        this.cells[[value.row, value.col].join("-")] = value;
    }

    //// 设置列中特定单元格的值
    //setCellValue(row, col, value) {

    //    this.SetCellValue(row, col, value);

    //    //if (this.cells[[row, col].join("-")] === undefined) {
    //    //    const cell = new Cell(row, col);
    //    //    if (value == null) value = "";
    //    //    cell.value = value;
    //    //    cell.old_value = value;
    //    //    this.cells[[row, col].join("-")] = cell;
    //    //} else {
    //    //    this.cells[[row, col].join("-")].value = value;
    //    //}
    //}

    SetAttr(row, col, name, value) {
        // A14：原来写的是 this.cells[...]["attr"] = { attr: { ["name"]: value } }
        //      —— 键名恒为 "attr"/"name"，传进来的 name 直接丢了；而且 Cell 里真正存
        //      属性的字段叫 attrs（见 Cell.SetAttr/GetAttr），两者对不上。
        const cell = this.Cells(row, col);
        if (!cell) {
            logToScreen("[Sheet] SetAttr 目标单元格不存在：" + row + "-" + col);
            return;
        }
        cell.attrs = cell.attrs || {};
        cell.attrs[name] = value;
        // 已经渲染出来的单元格同步一下，避免要等下次 render 才生效
        if (cell.ele && typeof cell.ele.setAttribute === "function") {
            cell.ele.setAttribute(name, value);
        }
    }

    SetStyle(row, col, name, value) {
        // A14：Cell 上没有 style 字段（只有 styles），且 cells[...] 判空缺失 → 直接 TypeError
        const cell = this.Cells(row, col);
        if (!cell) {
            logToScreen("[Sheet] SetStyle 目标单元格不存在：" + row + "-" + col);
            return;
        }
        cell.styles = cell.styles || {};
        cell.styles[name] = value;
        // A8 的白名单回填：只写白名单内的 CSS 属性，绝不 eval
        if (cell.ele) {
            var one = {};
            one[name] = value;
            applySheetStyles(cell.ele, one);
        }
    }

    // 设置列中特定单元格的公式
    setCellFormula(col, row, formula) {
        if (col >= 1 && col <= this.columns.length) {
            this.columns[col - 1].setCellFormula(row, formula);
        } else {
            logToScreen('Column index out of range.');
        }
    }

    // 打印整个工作表的状态
    printSheet() {
        logToScreen(`Sheet with ${this.rowCount} rows:`);
        this.columns.forEach(column => column.printColumn());
    }

    initThisProperty() {
        //追加 C1 2 3 STYLE
        for (let i = 1; i <= this.ScreenColumns.length - 1; i++) {
            let columnName = this.ScreenColumns[i].ColumnName;
            let dataColIdx = this.ScreenColumns[i].ScreenColumns_idx;
            let pageCellColIdx = i;
            //只读列
            let exists = READONLY_COLUMNS_NAME.map(item => item.toLowerCase()).indexOf(columnName.toLowerCase()) !== -1;
            if (exists) {
                if (!this.arrReadOnlyCols.includes(pageCellColIdx)) { this.arrReadOnlyCols.push(pageCellColIdx); }
            }
            if (this.ScreenColumns[i].IsPrimaryKey) {    //Key列 项目设定
                if (!this.arrReadOnlyCols.includes(pageCellColIdx)) { this.arrReadOnlyCols.push(pageCellColIdx); }
            }
        }


    }

    //渲染
    render() {

        this.HtmlSheetTable = document.getElementById('sheetTable');
        //this.HtmlSheetTable.innerHTML = ''; // 清空表格
        //this.ColStyle = document.createElement('style');
        //this.ColStyle.id = 'myStyles';


        this.renderHeader();

        this.renderMs();

    }


    //加载标题
    renderHeader() {

        let thead = this.HtmlSheetTable.querySelector('thead');
        let containsThead = false;
        // 如果 <thead> 存在，则删除它
        if (thead) {
            this.HtmlSheetTable.removeChild(thead);
            containsThead = true;
        }

        //==================================================
        //colgroup
        // 先清掉旧的 colgroup：每次 renderHeader() 都会新建一份，
        // 不一并删除的话，翻页/筛选 N 次后 #sheetTable 下会挂着 N 个 colgroup，
        // 节点数、样式计算、内存持续增长（优化点 A4）。
        // querySelectorAll 返回的是静态 NodeList，边遍历边 remove 是安全的。
        let oldColgroups = this.HtmlSheetTable.querySelectorAll('colgroup');
        for (let cgIdx = 0; cgIdx < oldColgroups.length; cgIdx++) {
            oldColgroups[cgIdx].remove();
        }
        const colgroup = document.createElement('colgroup');
        for (let c = 0; c <= this.columnCount; c++) {
            const col = document.createElement('col');
            colgroup.appendChild(col);
        }
        this.HtmlSheetTable.appendChild(colgroup); // 空单元格

        //==================================================
        // 添加表头
        thead = document.createElement('thead');


        const headerRow = document.createElement('tr');
        const headerRow2 = document.createElement('tr');

        //左上单元格
        const lt_th = document.createElement('th');
        lt_th.className = "th-1";
        lt_th.setAttribute('rowspan', "2");

        let div = document.createElement('div');
        div.innerHTML = "&nbsp;";
        lt_th.appendChild(div);
        headerRow.appendChild(lt_th);



        this.ColStyle.innerHTML = "";
        var arrColStyle = [];
        //追加 C1 2 3 STYLE
        for (let i = 1; i <= this.ScreenColumns.length - 1; i++) {

            let columnName = this.ScreenColumns[i].ColumnName;
            let dataColIdx = this.ScreenColumns[i].ScreenColumns_idx;
            let pageCellColIdx = i;


            let style = [];

            //只读列
            let exists = READONLY_COLUMNS_NAME.map(item => item.toLowerCase()).indexOf(columnName.toLowerCase()) !== -1;
            if (exists) {
                style.push(`color: red`);
                style.push(`background-color: #ccc`);
                //style.push(`pointer-events:none`); 很好用 但是因为选不上，不能复制粘贴
                if (!this.arrReadOnlyCols.includes(pageCellColIdx)) { this.arrReadOnlyCols.push(pageCellColIdx); }
            }


            if (this.ScreenColumns[i].IsPrimaryKey) {    //Key列 项目设定
                style.push(`color: blue`);
                style.push(`font-weight: bold`);
                style.push(`background-color: #ccc`);
                if (!this.arrReadOnlyCols.includes(pageCellColIdx)) { this.arrReadOnlyCols.push(pageCellColIdx); }
            }

            if (G_Column[columnName]) {
                if (G_Column[columnName]["type"]) {
                    //if (G_Column[columnName]["type"] == "datetime") {

                    for (let key in G_Column[columnName]["style"]) {
                        if (G_Column[columnName]["style"].hasOwnProperty(key)) {
                            let value = G_Column[columnName]["style"][key];
                            style.push(`${key}: ${value}`);
                        }
                    }


                    //style.push(`text-align:center`);
                    //}
                }
            }




            //MENU画面传送
            if (this.o_columns[columnName] != undefined) {
                if (this.o_columns[columnName].style != undefined) {
                    let obj = this.o_columns[columnName].style;
                    for (const key in obj) {
                        if (obj.hasOwnProperty(key)) { // 确保是对象自身的属性，而不是原型链上的
                            style.push(`${key}: ${obj[key]}`);
                        }
                    }
                }
            }
            let t = style.join(';');
            if (style.length > 0) {
                // 将 style 元素添加到 head 中

                arrColStyle.push(`.c${dataColIdx} {${t}}`);
                //$('head').append(`<style>.c${dataColIdx} {${t}}</style>`);
                //this.ColStyle.innerText = this.ColStyle.innerText + style.join(" ");
                //this.ColStyle = $("<style></style>");
                //$('head').append(this.ColStyle);
            }
        }

        this.ColStyle.innerHTML = arrColStyle.join("\n");


        //// 选择并删除具有特定 id 的 style 元素
        ////var styleElement = document.getElementById('myStyles');
        //if (document.getElementById('myStyles')) {
        //    document.getElementById('myStyles').remove(); // 删除该样式块
        //}




        //==================================================
        //1 Top row
        for (let c = 1; c <= this.columnCount; c++) {

            let columnName = this.ScreenColumns[c].ColumnName;
            let dataColIdx = this.ScreenColumns[c].ScreenColumns_idx;
            let pageCellColIdx = c;

            const th = document.createElement('th');



            const div = document.createElement('div');
            div.className = "title_cell_div";


            const divR = document.createElement('div');
            divR.className = "title_row_div";


            const section = document.createElement('section');

            if (this.ScreenColumns.length >= c - 1) {
                section.innerText = this.ScreenColumns[c].txt;
            } else {
                section.innerText = `C ${c}`;
            }

            //const br = document.createElement('br');


            const img1 = document.createElement('section');
            //img1.setAttribute("src", "Image\\SortUp.ico");
            img1.className = "sort_img sort_img1";
            img1.innerText = "▲"

            img1.setAttribute("ColumnName", this.ScreenColumns[c].ColumnName);



            const img2 = document.createElement('section');
            //img2.setAttribute("src", "Image\\SortDown.ico");
            img2.className = "sort_img sort_img2";
            img2.innerText = "▼";
            img2.setAttribute("ColumnName", this.ScreenColumns[c].ColumnName);
            divR.appendChild(img1);

            divR.appendChild(section);
            divR.appendChild(img2);

            div.appendChild(divR);
            th.appendChild(div);

            headerRow.appendChild(th);

            //只读列
            let exists = READONLY_COLUMNS_NAME.map(item => item.toLowerCase()).indexOf(columnName.toLowerCase()) !== -1;
            if (exists) {
                //$(th).attr(`color: red`);
                //$(th).attr(`background-color: #ccc`);
                section.style.color = 'red';
                //section.style.backgroundColor = '#ccc';
              
            }


            if (this.ScreenColumns[c].IsPrimaryKey) {    //Key列 项目设定
                //$(th).attr(`color: blue`);
                //$(th).attr(`font-weight: bold`);
                //$(th).attr(`background-color: #ccc`);
                section.style.color = 'blue';
                //section.style.backgroundColor = '#ccc';
                section.style.fontWeight = 'bold';
              }

        }

        //2 Two row
        for (let c = 1; c <= this.columnCount; c++) {
            const th = document.createElement('th');
            const div = document.createElement('div');
            div.className = "title_cell_div";

            const ipt = document.createElement('textarea');
            ipt.className = "filter_txt";
            ipt.setAttribute("ColumnName", this.ScreenColumns[c].ColumnName);
            ipt.setAttribute("placeholder", "通配符:%\n 空  :''");
            div.appendChild(ipt);
            th.appendChild(div);
            headerRow2.appendChild(th);
        }


        //filter
        thead.appendChild(headerRow);
        thead.appendChild(headerRow2);

        //筛选行
        if (this.filter) {
        }

        if (containsThead) {
            this.HtmlSheetTable.insertBefore(thead, this.HtmlSheetTable.tBodies[0]);
        } else {
            this.HtmlSheetTable.appendChild(thead);
        }



    }



    /* ==================================================================
     * A15：滚动加载（无限滚动）—— 把"画一行"从 renderMs() 里抽出来
     *   原来 renderMs() 一个函数里同时干三件事：清 tbody、循环画 N 行、
     *   拼 o_columns 属性。滚动追加数据时不能重建表头、也不能重画已经显示的行，
     *   所以先抽出"画一行"，让"全量重画"和"追加一批"共用同一份渲染逻辑，
     *   避免两处写法漂移（例如只改了一处、追加出来的行少了 attribute）。
     * ================================================================== */
    RenderRow(r, isBlankRow) {
        const tr = this.CreateTrEleAndCell1Obj(r);

        if (isBlankRow) {
            $(tr).attr('isBlankRow', '1');
            // 末尾空白行必须记住：AppendRows() 要先把它摘掉，再补一行新的，
            // 否则追加的数据会接在旧空白行后面（中间多一行空白、第一行还会出现两次）。
            this.blankRowElem = tr;
        }

        const titleSrc = this.title_source || [];

        for (let c = 1; c <= titleSrc.length; c++) {

            let columnName = titleSrc[c - 1].ColumnName;

            // G_SHOW_COLS：不显示的列整列不建 DOM（与 renderHeader() 的裁剪口径一致）
            if (this.ShowColumns.length > 0 && !this.ShowColumns.includes(columnName)) {
                continue;
            }

            let td = this.CreateTdEle(r, c, !!isBlankRow);

            //MENU画面传送的 <td> 属性
            if (this.o_columns[columnName] != undefined) {
                if (this.o_columns[columnName].attr != undefined) {
                    let obj = this.o_columns[columnName].attr;
                    for (const key in obj) {
                        if (obj.hasOwnProperty(key)) { // 确保是对象自身的属性，而不是原型链上的
                            $(td).attr(`${key}`, `${obj[key]}`);
                        }
                    }
                }
            }

            tr.appendChild(td);
        }

        this.HtmlSheetTbody.appendChild(tr);
        return tr;
    }

    /* ------------------------------------------------------------------
     * A15：追加一批数据（滚动加载用）—— 不重建表头、不动已经显示的行，
     *      在末尾空白行之前把新行接上，并保留"末尾永远有 1 行空白行"的输入体验。
     *      用户已经改过的格子（cell.isChanged）不会被服务端数据覆盖。
     * 返回：真正追加的数据行数
     * ------------------------------------------------------------------ */
    AppendRows(rowsData) {
        if (!rowsData || !rowsData.length) return 0;

        const titleSrc = this.title_source || [];
        this.data_source = this.data_source || [];
        const base = this.data_source.length;

        // 1) 数据进 data_source（后面的导出/更新都按这份走）
        for (let i = 0; i < rowsData.length; i++) {
            this.data_source.push(rowsData[i]);
        }

        // 2) 值进 Cell（末尾空白行那几格已经在，只是值从 "" 换成真实值）
        for (let r = base + 1; r <= this.data_source.length; r++) {
            for (let c = 1; c <= titleSrc.length; c++) {
                const v = this.data_source[r - 1]["" + titleSrc[c - 1].ColumnName + ""];
                let cell = this.Cells(r, c);
                if (!cell) {
                    cell = new Cell(r, c);
                    this.AddCell(cell);
                }
                if (!cell.isChanged) {
                    cell.value = v;
                    cell.old_value = v;
                }
            }
        }

        // 3) 摘掉 base 之后的 DOM 行：末尾空白行，以及用户用【追加100空白行】临时加的空行。
        //    它们占着 base+1 起的行号，接下来要换成真实数据（有改动的格子已在上面写回 Cell，
        //    重新 RenderRow() 时会照原值画出来）。
        if (this.HtmlSheetTbody) {
            const kids = Array.prototype.slice.call(this.HtmlSheetTbody.children);
            for (let i = kids.length - 1; i >= 0; i--) {
                const el = kids[i];
                if (el === this.bottomSpacer) continue;
                const rr = Number(el.getAttribute('r'));
                if (!isNaN(rr) && rr > base) this.HtmlSheetTbody.removeChild(el);
            }
        }
        this.blankRowElem = null;

        // 4) 新行上线
        for (let rr = base + 1; rr <= this.data_source.length; rr++) {
            this.RenderRow(rr, false);
        }

        // 5) 再补 1 行空白行，保证还能接着输入 / 粘贴
        const blankR = this.data_source.length + 1;
        this.blankRowElem = this.RenderRow(blankR, true);

        this.rowCount = this.data_source.length + 1;
        this._rowHeight = 0;                 // 行高可能变了，下次重新测
        // 关键：占位高度必须跟着"剩余行数"缩 —— 最后一批到货时这里会把它收到 0，
        // 否则滚动条会一直停留在"还有数据没加载"的长度上。
        this.SetBottomSpacer(this.RemainRows());
        return this.data_source.length - base;
    }

    /* ------------------------------------------------------------------
     * A15：网格下方还剩多少行没加载
     *   = 全表行数 − 网格起点之前的行数 − 已加载行数
     *   第 1 页进来时 firstRowNumber = 1，退化成"总行数 − 已加载行数"；
     *   从【后页】进到第 N 页时前面的行不在网格里，这里把它扣掉，
     *   否则占位高度会比真实剩余量多出 (N−1)×每页条数 行，滚到底还留一截空白。
     * 返回：>= 0 的行数
     * ------------------------------------------------------------------ */
    RemainRows() {
        const total = Number(this.totalRowCount) || 0;
        const startRow = Math.max(1, Number(this.firstRowNumber) || 1);
        const loaded = (this.data_source || []).length;
        return Math.max(0, total - (startRow - 1) - loaded);
    }

    /* ------------------------------------------------------------------
     * A15：行高估算（只用于占位行高度）
     *   表格行高不是固定的（内容换行/字号不同），所以按已渲染行的实测平均值来算；
     *   一行都没画出来时给 30px 兜底。offsetHeight 会触发布局，故结果缓存。
     * ------------------------------------------------------------------ */
    GetRowHeight() {
        if (this._rowHeight > 0) return this._rowHeight;

        const rows = this.HtmlSheetTbody ? this.HtmlSheetTbody.rows : null;
        if (rows && rows.length) {
            let sum = 0, n = 0;
            for (let i = 0; i < rows.length && n < 20; i++) {
                if (rows[i] === this.bottomSpacer) continue;   // 占位行不算
                const h = rows[i].offsetHeight || 0;
                if (h > 0) { sum += h; n++; }
            }
            if (n > 0) {
                this._rowHeight = Math.max(18, Math.round(sum / n));
                return this._rowHeight;
            }
        }
        return 30;
    }

    /* ------------------------------------------------------------------
     * A15：底部占位行
     *   restRows = "还没加载的行数"，用它 × 行高撑出一段高度，
     *   这样滚动条一打开就是"全表长度"，往下拖到占位区附近再去取下一页，
     *   视觉上就是 Google 表格那种"滑到哪儿数据就跟到哪儿"。
     *   restRows = 0 → 摘掉占位行（数据已经全部加载）。
     * 返回：实际撑出的像素高度
     * ------------------------------------------------------------------ */
    SetBottomSpacer(restRows) {
        restRows = Math.max(0, Number(restRows) || 0);

        if (!restRows) {
            if (this.bottomSpacer && this.bottomSpacer.parentNode) {
                this.bottomSpacer.parentNode.removeChild(this.bottomSpacer);
            }
            this.bottomSpacer = null;
            return 0;
        }

        let h = restRows * this.GetRowHeight();
        // 浏览器可滚动高度有上限（3 千万 px 左右），超出就退化：滚动条不再线性对应全表，
        // 但"拖到底部继续加载"的行为不变。
        if (h > Sheet.MAX_SPACER_HEIGHT) h = Sheet.MAX_SPACER_HEIGHT;

        if (!this.bottomSpacer) {
            const tr = document.createElement('tr');
            tr.className = 'sheet_spacer';
            // 占位行不是数据行：顺带打上 isBlankRow，避免"数数据行"的地方
            // （例如 Menu 预览区的 #sheetTable tbody tr:not([isBlankRow])）把它算进去
            tr.setAttribute('isBlankRow', '1');
            const td = document.createElement('td');
            td.colSpan = this.columnCount + 1;      // 行号列 + 数据列
            td.style.padding = '0';
            td.style.border = '0';
            td.style.height = '0px';
            tr.appendChild(td);
            this.bottomSpacer = tr;
        }

        this.bottomSpacer.firstChild.style.height = h + 'px';
        this.HtmlSheetTbody.appendChild(this.bottomSpacer);   // 永远排最后
        return h;
    }

    renderMs(startFlg) {

        let tbody = this.HtmlSheetTable.querySelector('tbody');
        if (tbody) {
            this.HtmlSheetTable.removeChild(tbody);
        }
        this.HtmlSheetTbody = document.createElement('tbody');
        this.bottomSpacer = null;
        this.blankRowElem = null;

        // A6：#sheetTable 这个 <table> 元素是长期存在的（每次渲染只替换 thead/tbody），
        //   原来的 $(...).mouseleave(handler) 每调一次 renderMs() 就往同一个表格上再挂一份：
        //   翻 N 页就有 N 个 handler（每个闭包还攥着旧实例），mouseleave 时全部执行，
        //   旧实例也永远回收不掉。改为"先按命名空间解绑、再绑定"——
        //   无论 renderMs() 被调用多少次，表格上始终只有 1 个 mouseleave 处理，
        //   旧实例随之失去引用可被 GC。命名空间 __sheet 是 Sheet 专用，不会误伤别人的绑定。
        //   （与 A5 的 keydown.__sheet 同一套命名空间约定）
        $(this.HtmlSheetTable)
            .off('mouseleave.__sheet')
            .on('mouseleave.__sheet', this.tbodyMouseleave);

        // A15：重画时回到顶部（翻页 / 换页签 / 改条件都是"重新从第 1 行看"）。
        //      滚动追加走的是 AppendRows()，不经过这里，所以不会打断用户当前的滚动位置。
        if (!startFlg) {
            document.body.scrollTop = 0;
            if (window.scrollTo) window.scrollTo(0, 0);
        }

        // A15：只画"已加载的数据行 + 1 行空白行"。
        //   原来的循环是 for (r = 1; r <= this.rowCount; r++)，而 rowCount = pageSize + 1，
        //   于是最后一页数据不满也会画满 pageSize 行空白行（几万格空 DOM）；
        //   现在剩下的行数交给底部占位行（SetBottomSpacer）去撑滚动条高度。
        const dataLen = (this.data_source || []).length;

        for (let r = 1; r <= dataLen + 1; r++) {
            this.RenderRow(r, r > dataLen);
        }

        this.rowCount = dataLen + 1;
        this._rowHeight = 0;                                             // 换页后行高要重新测

        this.HtmlSheetTable.appendChild(this.HtmlSheetTbody);

        // 占位高度放在 tbody 挂进文档之后再算：GetRowHeight() 靠实测行高，
        // 脱离文档时 offsetHeight 全是 0，会退化成 30px 的估算值。
        this.SetBottomSpacer(this.RemainRows());                        // 还没加载的行 → 占位高度
    }

}






/* A5：'当前活动实例'与'只绑一次'的标记（构造函数里更新 / 首次绑定时置位）
 *   Sheet._active 只保留最新的那个实例，所以旧的 Sheet 不再被 document 的监听引用，
 *   可以正常被 GC 回收（原实现在 constructor 里绑监听，旧实例永远被闭包攥着）。 */
Sheet._active = null;
Sheet._keydownBound = false;

/* A15：滚动加载的"底部占位行"最大高度。
 *   浏览器能滚动的总高度有上限（Chrome/Firefox 约 3300 万 px，Safari 更小），
 *   行数 × 行高超过这个值时如果照算，滚动条会算错甚至把内容顶飞。
 *   超限后占位高度封顶（滚动条不再线性对应全表），但"拖到底继续加载"的行为不变。 */
Sheet.MAX_SPACER_HEIGHT = 10000000;

//共通AJAX 呼出函数
function WebMethod(asmxName, functionName, param) {
    var rtv;
    // A12：不再每次调用都 $.ajaxSetup({...}) —— 那是在改全局 jQuery 默认配置，
    //      会牵连同页其他模块的 $.ajax；cache:false 已经写在本次请求的选项里。
    $.ajax({
        type: "POST",
        url: asmxName + ".asmx/" + functionName,
        contentType: "application/json;charset=utf-8",
        async: false,//使用同步的方式,true为异步方式
        data: param,
        dataType: "json",
        cache: false, // 禁止缓存
        success: function (data) {
            if (isJSON(data.d)) {
                rtv = $.parseJSON(data.d);
            } else {
                rtv = data.d;
            }
        },
        error: function (xhr, textStatus, errorThrown) {
            // A12：原来把 message.responseText（常含服务端堆栈 / SQL 片段 / 连接串）
            //      和 $.parseJSON(param)（含敏感筛选值，param 非法 JSON 时还会二次抛错）
            //      一股脑弹给用户。现在：完整信息只进控制台，界面只给状态码 + 方法名。
            try {
                console.error("[WebMethod] " + asmxName + "." + functionName + " 调用失败"
                    + " status=" + (xhr && xhr.status)
                    + " textStatus=" + textStatus
                    + " 请求参数=" + param + "\n响应=" + String((xhr && xhr.responseText) || errorThrown || "").slice(0, 2000));
            } catch (logErr) { /* 日志失败不影响主流程 */ }
            alert("通信失败(" + ((xhr && xhr.status) ? xhr.status : "网络错误") + ")：" + asmxName + "." + functionName);
            rtv = "NG";
        }
    });
    return rtv;
}

function isJSON(str) {
    try {
        JSON.parse(str);
        return true;
    } catch (e) {
        return false;
    }
}



class Cell {
    constructor(row, col) {
        this.row = row;   // 行号
        this.col = col;   // 列号
        this._value = '';  // 单元格的值
        this._oldvalue = undefined;
        this.formula = ''; // 公式
        this.readonly = false;
        //this.selectRowIndex = -1;
        this.isChanged = false;
        this.attrs = {};
        this.styles = {};
        this.ele = {};
    }
    //Value
    get value() {
        return this._value;
    }
    set value(x) {
        this._value = x;
        //if (this._oldvalue == undefined) {
        //    this._oldvalue = x;
        //}
    }

    //Old Value
    get old_value() {
        return this._oldvalue;
    }

    set old_value(x) {
        this._oldvalue = x;
    }



    SetAttr(name, value) {
        this.attrs[name] = value;
    }
    GetAttr(name) {
        if (this.attrs[name] == undefined) {
            return "";
        } else {
            return this.attrs[name];
        }
    }

    SetStyles(name, value) {
        this.styles[name] = value;
    }
    GetStyles(name) {
        if (this.styles[name] == undefined) {
            return "";
        } else {
            return this.styles[name];
        }
    }





    // 设置单元格的值
    setValue(value) {
        this.value = value;
        this.formula = ''; // 如果直接设置值，清空公式
    }

    // 设置单元格的公式
    setFormula(formula) {
        this.formula = formula;
        this.value = this.evaluateFormula(formula); // 计算公式后的值
    }

    // 计算公式 (简单实现)
    evaluateFormula(formula) {
        // 这里可以实现更复杂的解析和计算逻辑
        // 例如：支持简单的加法公式 "A1 + B1"
        // 这里我们只做简单的示例，直接返回公式字符串
        return `Result of ${formula}`; // 仅作为示例，返回计算后的结果
    }

    // 打印单元格的状态
    printState() {
        logToScreen(`Cell(${this.row}, ${this.col}): Value = ${this.value}, Formula = ${this.formula}`);
    }
}


//class Row {
//    constructor(rowNumber, columnCount) {
//        this.rowNumber = rowNumber; // 行号
//        this.cells = []; // 存储单元格的数组

//        // 初始化单元格
//        for (let col = 1; col <= columnCount; col++) {
//            const cell = new Cell(rowNumber, col);
//            this.cells.push(cell);
//        }
//    }

//    // 设置单元格的值
//    setCellValue(col, value) {
//        if (col >= 1 && col <= this.cells.length) {
//            this.cells[col - 1].setValue(value);
//        } else {
//            logToScreen('Column index out of range.');
//        }
//    }

//    // 设置单元格的公式
//    setCellFormula(col, formula) {
//        if (col >= 1 && col <= this.cells.length) {
//            this.cells[col - 1].setFormula(formula);
//        } else {
//            logToScreen('Column index out of range.');
//        }
//    }

//    // 打印整行的状态
//    printRow() {
//        logToScreen(`Row ${this.rowNumber}:`);
//        this.cells.forEach(cell => cell.printState());
//    }
//}


//class Rows {
//    constructor(columnCount) {
//        this.rows = []; // 存储行的数组
//        this.columnCount = columnCount; // 列数
//    }

//    // 添加一行
//    addRow() {
//        const newRowNumber = this.rows.length + 1; // 行号从1开始
//        const newRow = new Row(newRowNumber, this.columnCount);
//        this.rows.push(newRow);
//    }

//    // 获取指定行
//    getRow(rowNumber) {
//        if (rowNumber >= 1 && rowNumber <= this.rows.length) {
//            return this.rows[rowNumber - 1];
//        } else {
//            logToScreen('Row index out of range.');
//            return null;
//        }
//    }

//    // 打印所有行的状态
//    printAllRows() {
//        this.rows.forEach(row => row.printRow());
//    }

//    // 删除指定行
//    deleteRow(rowNumber) {
//        if (rowNumber >= 1 && rowNumber <= this.rows.length) {
//            this.rows.splice(rowNumber - 1, 1);
//            // 更新剩余行的行号
//            for (let i = rowNumber - 1; i < this.rows.length; i++) {
//                this.rows[i].rowNumber = i + 1; // 更新行号
//            }
//        } else {
//            logToScreen('Row index out of range.');
//        }
//    }
//}


//class Column {
//    constructor(colNumber, rowCount) {
//        this.colNumber = colNumber; // 列号
//        this.cells = []; // 存储单元格的数组

//        // 初始化单元格
//        for (let row = 1; row <= rowCount; row++) {
//            const cell = new Cell(row, colNumber);
//            this.cells.push(cell);
//        }
//    }

//    // 设置单元格的值
//    setCellValue(row, value) {
//        if (row >= 1 && row <= this.cells.length) {
//            this.cells[row - 1].setValue(value);
//        } else {
//            logToScreen('Row index out of range.');
//        }
//    }

//    // 设置单元格的公式
//    setCellFormula(row, formula) {
//        if (row >= 1 && row <= this.cells.length) {
//            this.cells[row - 1].setFormula(formula);
//        } else {
//            logToScreen('Row index out of range.');
//        }
//    }

//    // 打印整列的状态
//    printColumn() {
//        logToScreen(`Column ${this.colNumber}:`);
//        this.cells.forEach(cell => cell.printState());
//    }
//}

//class Columns {
//    constructor(rowCount) {
//        this.columns = []; // 存储列的数组
//        this.rowCount = rowCount; // 行数
//    }

//    // 添加新列
//    addColumn() {
//        const colNumber = this.columns.length + 1; // 列号从1开始
//        const newColumn = new Column(colNumber, this.rowCount);
//        this.columns.push(newColumn);
//    }

//    // 设置列中特定单元格的值
//    setCellValue(col, row, value) {
//        if (col >= 1 && col <= this.columns.length) {
//            this.columns[col - 1].setCellValue(row, value);
//        } else {
//            logToScreen('Column index out of range.');
//        }
//    }

//    // 设置列中特定单元格的公式
//    setCellFormula(col, row, formula) {
//        if (col >= 1 && col <= this.columns.length) {
//            this.columns[col - 1].setCellFormula(row, formula);
//        } else {
//            logToScreen('Column index out of range.');
//        }
//    }

//    // 打印所有列的状态
//    printAllColumns() {
//        this.columns.forEach(column => column.printColumn());
//    }
//}