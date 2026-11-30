class Sheet {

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

            this.SelectCells.endR = r;
            this.SelectCells.endR = c;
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

            for (let key in tmpCell.styles) {
                if (tmpCell.styles.hasOwnProperty(key)) {
                    eval("a.style.color = '" + tmpCell.styles[key] + "'");
                    logToScreen(key, tmpCell.styles[key]);
                }
            }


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
                navigator.clipboard.writeText(arr.join('\r\n') + '\r\n')
                    .then(() => {
                        alert('文本已复制到剪切板：' + textToCopy);
                    })
                    .catch(err => {
                        console.error('复制失败', err);
                    });
                // 可以在这里添加你想要执行的逻辑
                event.preventDefault(); // 如果需要，可以阻止默认行为
            }


        }

        $(document).keydown(this.CellKeySousa);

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

    }


    BindMsData() {
        //MS
        for (let r = 1; r <= this.data_source.length; r++) {
            for (let c = 1; c <= arrTableInfo.length; c++) {
                const newCell = new Cell(r, c);
                newCell.value = this.data_source[r - 1]["" + arrTableInfo[c - 1].ColumnName + ""];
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
        this.cells[[row, col].join("-")]["attr"] = {
            attr: { ["name"]: value }
        };
    }

    SetStyle(row, col, name, value) {
        this.cells[[row, col].join("-")]["style"][name] = value;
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



    renderMs(startFlg) {

        let tbody = this.HtmlSheetTable.querySelector('tbody');
        if (tbody) {
            this.HtmlSheetTable.removeChild(tbody);
            this.HtmlSheetTbody = document.createElement('tbody');
        }

        $(this.HtmlSheetTable).mouseleave(this.tbodyMouseleave);

        document.body.scrollTop = 0;
        //=====EVENT=============================================
        //MS  row
        //const tbody = document.createElement('tbody');
        const that = this;

        for (let r = 1; r <= this.rowCount; r++) {

            let tr = that.CreateTrEleAndCell1Obj(r);

            let isBlankRow = false;
            if (r > this.data_source.length) {
                $(tr).attr(`isBlankRow`, `1`);
                isBlankRow = true;
            }

            for (let c = 1; c <= this.title_source.length; c++) {

                let columnName = this.title_source[c - 1].ColumnName;

                if (this.ShowColumns.length > 0 && !this.ShowColumns.includes(columnName)) {
                    continue;
                }

                let td = this.CreateTdEle(r, c, isBlankRow);
                if (this.o_columns[columnName] != undefined) {
                    if (this.o_columns[columnName].attr != undefined) {
                        let obj = this.o_columns[columnName].attr;
                        for (const key in obj) {
                            if (obj.hasOwnProperty(key)) { // 确保是对象自身的属性，而不是原型链上的
                                $(td).attr(`${key}`, `${obj[key]}`)
                                logToScreen(`${key}: ${obj[key]}`);
                            }
                        }
                    }
                }

                tr.appendChild(td);
            }


            this.HtmlSheetTbody.appendChild(tr);
        }

        this.HtmlSheetTable.appendChild(this.HtmlSheetTbody);
    }

}






//共通AJAX 呼出函数
function WebMethod(asmxName, functionName, param) {
    var rtv;
    $.ajaxSetup({ cache: false });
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
        error: function (message) {
            alert("提交失败:" + asmxName + "." + functionName + $.parseJSON(param) + message.responseText);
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