

class Cell {
    constructor(row, col) {
        this.row = row;   // 行号
        this.col = col;   // 列号
        this.value = '';  // 单元格的值
        this.formula = ''; // 公式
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
        console.log(`Cell(${this.row}, ${this.col}): Value = ${this.value}, Formula = ${this.formula}`);
    }
}


class Row {
    constructor(rowNumber, columnCount) {
        this.rowNumber = rowNumber; // 行号
        this.cells = []; // 存储单元格的数组

        // 初始化单元格
        for (let col = 1; col <= columnCount; col++) {
            const cell = new Cell(rowNumber, col);
            this.cells.push(cell);
        }
    }

    // 设置单元格的值
    setCellValue(col, value) {
        if (col >= 1 && col <= this.cells.length) {
            this.cells[col - 1].setValue(value);
        } else {
            console.log('Column index out of range.');
        }
    }

    // 设置单元格的公式
    setCellFormula(col, formula) {
        if (col >= 1 && col <= this.cells.length) {
            this.cells[col - 1].setFormula(formula);
        } else {
            console.log('Column index out of range.');
        }
    }

    // 打印整行的状态
    printRow() {
        console.log(`Row ${this.rowNumber}:`);
        this.cells.forEach(cell => cell.printState());
    }
}

class Rows {
    constructor(columnCount) {
        this.rows = []; // 存储行的数组
        this.columnCount = columnCount; // 列数
    }

    // 添加一行
    addRow() {
        const newRowNumber = this.rows.length + 1; // 行号从1开始
        const newRow = new Row(newRowNumber, this.columnCount);
        this.rows.push(newRow);
    }

    // 获取指定行
    getRow(rowNumber) {
        if (rowNumber >= 1 && rowNumber <= this.rows.length) {
            return this.rows[rowNumber - 1];
        } else {
            console.log('Row index out of range.');
            return null;
        }
    }

    // 打印所有行的状态
    printAllRows() {
        this.rows.forEach(row => row.printRow());
    }

    // 删除指定行
    deleteRow(rowNumber) {
        if (rowNumber >= 1 && rowNumber <= this.rows.length) {
            this.rows.splice(rowNumber - 1, 1);
            // 更新剩余行的行号
            for (let i = rowNumber - 1; i < this.rows.length; i++) {
                this.rows[i].rowNumber = i + 1; // 更新行号
            }
        } else {
            console.log('Row index out of range.');
        }
    }
}


class Column {
    constructor(colNumber, rowCount) {
        this.colNumber = colNumber; // 列号
        this.cells = []; // 存储单元格的数组

        // 初始化单元格
        for (let row = 1; row <= rowCount; row++) {
            const cell = new Cell(row, colNumber);
            this.cells.push(cell);
        }
    }

    // 设置单元格的值
    setCellValue(row, value) {
        if (row >= 1 && row <= this.cells.length) {
            this.cells[row - 1].setValue(value);
        } else {
            console.log('Row index out of range.');
        }
    }

    // 设置单元格的公式
    setCellFormula(row, formula) {
        if (row >= 1 && row <= this.cells.length) {
            this.cells[row - 1].setFormula(formula);
        } else {
            console.log('Row index out of range.');
        }
    }

    // 打印整列的状态
    printColumn() {
        console.log(`Column ${this.colNumber}:`);
        this.cells.forEach(cell => cell.printState());
    }
}

class Columns {
    constructor(rowCount) {
        this.columns = []; // 存储列的数组
        this.rowCount = rowCount; // 行数
    }

    // 添加新列
    addColumn() {
        const colNumber = this.columns.length + 1; // 列号从1开始
        const newColumn = new Column(colNumber, this.rowCount);
        this.columns.push(newColumn);
    }

    // 设置列中特定单元格的值
    setCellValue(col, row, value) {
        if (col >= 1 && col <= this.columns.length) {
            this.columns[col - 1].setCellValue(row, value);
        } else {
            console.log('Column index out of range.');
        }
    }

    // 设置列中特定单元格的公式
    setCellFormula(col, row, formula) {
        if (col >= 1 && col <= this.columns.length) {
            this.columns[col - 1].setCellFormula(row, formula);
        } else {
            console.log('Column index out of range.');
        }
    }

    // 打印所有列的状态
    printAllColumns() {
        this.columns.forEach(column => column.printColumn());
    }
}



class Sheet {

    //初始化
    constructor(rowCount, columnCount) {
        this.columns = []; // 存储列的数组
        this.rows = []; // 存储行的数组
        this.title_data = [];
        this.data = {};
        this.rowCount = rowCount; // 行数
        this.columnCount = columnCount; // 列数
        this.filter = true; //筛选行

        // 初始化列和行
        for (let col = 1; col <= columnCount; col++) {
            this.columns.push(new Column(col, rowCount));
        }
        for (let row = 1; row <= rowCount; row++) {
            this.rows.push(new Row(row, columnCount));
        }
    }

    // 设置列中特定单元格的值
    setCellValue(col, row, value) {

        if (this.data[[row, col].join("-")] === undefined) {
            const cell = new Cell(row, col);
            cell.value = value;
            this.data[[row, col].join("-")] = cell;
        } else {
            this.data[[row, col].join("-")].value = value;
        }

    }



    // 添加新列
    addColumn() {
        const colNumber = this.columns.length + 1; // 列号从1开始
        const newColumn = new Column(colNumber, this.rowCount);
        this.columns.push(newColumn);
    }

    // 删除列
    removeColumn(col) {
        if (col >= 1 && col <= this.columns.length) {
            this.columns.splice(col - 1, 1);
            // 更新后续列的列号
            this.columns.forEach((column, index) => {
                column.colNumber = index + 1; // 更新列号
            });
        } else {
            console.log('Column index out of range.');
        }
    }



    // 设置列中特定单元格的公式
    setCellFormula(col, row, formula) {
        if (col >= 1 && col <= this.columns.length) {
            this.columns[col - 1].setCellFormula(row, formula);
        } else {
            console.log('Column index out of range.');
        }
    }

    // 打印整个工作表的状态
    printSheet() {
        console.log(`Sheet with ${this.rowCount} rows:`);
        this.columns.forEach(column => column.printColumn());
    }

    //CreateElement() {

    //}

    //渲染
    render() {

        const table = document.getElementById('sheetTable');
        table.innerHTML = ''; // 清空表格

        //==================================================
        //colgroup
        const colgroup = document.createElement('colgroup');
        for (let c = 0; c <= this.columnCount; c++) {
            const col = document.createElement('col');
            colgroup.appendChild(col);
        }
        table.appendChild(colgroup); // 空单元格

        //==================================================
        // 添加表头
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');

        //左上单元格
        const lt_th = document.createElement('th');
        lt_th.className = "th-1";

        let div = document.createElement('div');
        div.innerHTML = "&nbsp;";
        lt_th.appendChild(div);
        headerRow.appendChild(lt_th);

        //==================================================
        //Top row
        for (let c = 1; c <= this.columnCount; c++) {
            const th = document.createElement('th');
            const div = document.createElement('div');

            if (this.title_data.length >= c) {
                div.innerText = this.title_data[c - 1];
            } else {
                div.innerText = `C ${c}`;
            }

            th.appendChild(div);
            headerRow.appendChild(th);
        }

        //筛选行
        if (this.filter) {
            for (let c = 1; c <= this.columnCount; c++) {
                const th = document.createElement('th');
                const div = document.createElement('div');

                if (this.title_data.length >= c) {
                    //div.innerText = this.title_data[c - 1];
                } else {
                    //div.innerText = `C ${c}`;
                }

                th.appendChild(div);
                headerRow.appendChild(th);
            }
        }

        //filter
        thead.appendChild(headerRow);
        table.appendChild(thead);



        //==================================================
        //MS  row
        const tbody = document.createElement('tbody');
        for (let r = 1; r <= this.rowCount; r++) {

            const msRow = document.createElement('tr');
            const c0 = document.createElement('th');
            c0.className = "th-1";

            let div = document.createElement('div');
            div.innerText = r;
            c0.appendChild(div);
            msRow.appendChild(c0);

            for (let c = 1; c <= this.columnCount; c++) {
                const td = document.createElement('td');
                let div = document.createElement('div');
                if (this.data[[r, c].join("-")] !== undefined) {
                    div.innerText = this.data[[r, c].join("-")].value;
                } else {
                    div.innerHTML = '&nbsp;';
                    div.innerHTML = '';
                }
                td.appendChild(div);
                msRow.appendChild(td);
            }
            tbody.appendChild(msRow);
        }
        table.appendChild(tbody);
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
        success: function (data) {
            if (isJSON(data.d)) {
                rtv = $.parseJSON(data.d);
            } else {
                rtv = data.d;
            }
        },
        error: function (message) {
            alert("提交失败:" + asmxName + "." + functionName + $.parseJSON(param) + message.responseText);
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




