var DbKey = "";
var G_user_id = "test";
var G_DB_TABLE_NAME = "t_check";
var G_IsNoUpd = true;
var G_btnMakeKariPlan = false;
var G_btnKariPlanToRealPlan = false;
var G_DelAll_DB_Data_Btn = true;
var G_Ikkatu_All = false;
var G_SHOW_COLS = [];
var G_DataSourceServ = "";
var G_pageSize = 30;
var G_FixWhere = [];


var G_o_columns = [];

var TABLE_COLUMNS_NAME = [];// ['GUID'];
var READONLY_COLUMNS_NAME = ['ins_user', 'ins_date', 'upd_user', 'upd_date', 'chk_date'];


var arrTableInfo;
var arrTableData;
var allPageCount;
var msCount;



function MainParamInit() {
    if (MainParam.length >= 1) {
        DbKey = MainParam[0].DbKey;
        G_user_id = MainParam[0].G_user_id;
        G_DB_TABLE_NAME = MainParam[0].G_DB_TABLE_NAME;
        G_IsNoUpd = MainParam[0].G_IsNoUpd;
        G_SHOW_COLS = MainParam[0].G_SHOW_COLS;
        G_DelAll_DB_Data_Btn = MainParam[0].G_DelAll_DB_Data_Btn;
        G_o_columns = MainParam[0].G_o_columns;
        G_FixWhere = MainParam[0].G_FixWhere;
    }
}

// 获取 URL 查询参数中的唯一 ID
const params = new URLSearchParams(window.location.search);
const uniqueId = params.get('guid');

var MainParam;// = JSON.parse($$LG('MainParam'));


if (sessionStorage.getItem(uniqueId) !== null) {
    MainParam = JSON.parse(sessionStorage.getItem(uniqueId));
    MainParamInit();
    $(document).ready(function () {
        SheetInit();
    });
} else {
    MainParam = window.opener ? window.opener.ParentMenuMainParam : undefined;
    console.log(MainParam);
    sessionStorage.setItem(uniqueId, JSON.stringify(MainParam) );
    //MainParam = JSON.parse(d1.data);
    MainParamInit();
    $(document).ready(function () {
        SheetInit();
    });


}








//window.addEventListener('message', (event) => {
//    var d1 = event.data;
//    console.log("Received message:", JSON.parse(d1.data)); // 打印接收到的消息
//    sessionStorage.setItem(uniqueId, d1.data);
//    MainParam = JSON.parse(d1.data);
//    MainParamInit();
//    //$(document).ready(function () {
//        SheetInit();
//    //});
//});



var sheet;

function SheetInit() {

    if (!isDebug) {
        $("#debugDiv").hide();
    }

    var jqTableName = $('#tableName')[0];

    for (var i = 0; i <= MainParam.length - 1; i++) {

        const div = document.createElement('div');
        div.className = "menu_tab";
        div.setAttribute('idx', i);
        div.setAttribute('id', MainParam[i].G_DB_TABLE_NAME);
        div.innerText = GetTableKanjiNameByEn(MainParam[i].G_DB_TABLE_NAME);
        div.setAttribute('tabindex', "-1");
        jqTableName.appendChild(div);


        $(div).click(async function (event) {

            ShowLoading();

            setTimeout(() => {

                ShowLoading();
                $("#hidSort").val("");
                document.title = div.innerText;

                //div.className = "menu_tab";
                $(".menu_tab").removeClass().addClass("menu_tab");
                /*       $(".menu_tab").removeClass().addClass("button");*/
                $(this).addClass("menu_tab_choose");
                /*   $(this).addClass("button gray");*/

                //$(".menu_tab").className = "menu_tab";
                //$(this).className = "menu_tab choose";
                ////$(".menu_tab").css("background-color", "#ccc");
                //$(this).css("background-color", "skyblue");
                var i = $(this).attr("idx");
                DbKey = MainParam[i].DbKey;
                G_user_id = MainParam[i].G_user_id;
                G_DB_TABLE_NAME = MainParam[i].G_DB_TABLE_NAME;
                G_IsNoUpd = MainParam[i].G_IsNoUpd;
                G_SHOW_COLS = MainParam[i].G_SHOW_COLS;
                G_DelAll_DB_Data_Btn = MainParam[i].G_DelAll_DB_Data_Btn;
                G_btnMakeKariPlan = false;
                G_o_columns = MainParam[i].G_o_columns;
                if (MainParam[i].btnMakeKariPlan != undefined) {
                    if (MainParam[i].btnMakeKariPlan) {
                        G_btnMakeKariPlan = true;
                    }
                }

                G_btnKariPlanToRealPlan = false;
                if (MainParam[i].btnKariPlanToRealPlan != undefined) {
                    if (MainParam[i].btnKariPlanToRealPlan) {
                        G_btnKariPlanToRealPlan = true;
                    }
                }
                G_Ikkatu_All = false;
                if (MainParam[i].G_Ikkatu_All != undefined) {
                    if (MainParam[i].G_Ikkatu_All) {
                        G_Ikkatu_All = true;
                    }
                }

                if (MainParam[i].G_DataSourceServ != undefined) {
                    G_DataSourceServ = MainParam[i].G_DataSourceServ;
                }

                if (MainParam[i].G_pageSize != undefined) {
                    G_pageSize = MainParam[i].G_pageSize;
                    $("#selpageSize").val(G_pageSize);
                }



                MsPageload();

                // 隐藏加载动画
                HideLoading();
            }, 500);


        });
    }

    $("#btnDelRow").click(async function (event) {

        if (!confirm("真的删除么？")) return HideLoading(true);

        ShowLoading();
        setTimeout(() => {

            let rs = sheet.SelectCells.GetSelectRows();

            if (rs.length <= 0) {
                alert("没有选择行，不能删除");
                return HideLoading(true);
            }


            //if (sheet.selectRowIndex == undefined || sheet.selectRowIndex < 0) {

            //}

            for (let jj = 0; jj <= rs.length - 1; jj++) {



                var r = rs[jj];

                var keyObj = {};
                var valueObj = {};

                for (let i = 0; i <= arrTableInfo.length - 1; i++) {
                    if (arrTableInfo[i].IsPrimaryKey) {
                        keyObj[arrTableInfo[i].ColumnName] = sheet.cells[[r, i + 1].join("-")].old_value;
                    }
                    valueObj[arrTableInfo[i].ColumnName] = sheet.cells[[r, i + 1].join("-")].value;
                }


                var fff =
                    WebMethod("WebService_MsSqlserver"
                        , "DelRow"
                        , JSON.stringify({ DbKey: DbKey, tableName: G_DB_TABLE_NAME, keyObj: keyObj }));
            }

            var pageNumber = $("#page_number").val();
            G_pageSize = parseInt($("#selpageSize").val());
            sheet = BindData(pageNumber, G_pageSize, true);

            // 隐藏加载动画
            HideLoading();
        }, 500);


    });

    $("#btnDelAllRowsThisPage").click(async function (event) {

        if (!confirm("真的删除么？")) return false;

        ShowLoading();
        setTimeout(() => {


            var keyObjs = [];

            for (let r = 1; r <= sheet.rowCount; r++) {

                var keyObj = {};
                var valueObj = {};

                for (let i = 0; i <= arrTableInfo.length - 1; i++) {
                    if (arrTableInfo[i].IsPrimaryKey) {
                        keyObj[arrTableInfo[i].ColumnName] = sheet.cells[[r, i + 1].join("-")].old_value;
                    }
                }
                keyObjs.push(keyObj);


            }

            var fff =
                WebMethod("WebService_MsSqlserver"
                    , "DelRowsThisPage"
                    , JSON.stringify({ DbKey: DbKey, tableName: G_DB_TABLE_NAME, keyObjs: keyObjs }));

            var pageNumber = $("#page_number").val();
            G_pageSize = parseInt($("#selpageSize").val());
            sheet = BindData(pageNumber, G_pageSize, true);

            // 隐藏加载动画
            HideLoading();
        }, 500);


    });

    $("#btnDelAllData").click(async function (event) {

        if (!confirm("真的删除么？")) return false;

        ShowLoading();
        setTimeout(() => {
            var keyObjs = [];

            for (let r = 1; r <= sheet.rowCount; r++) {

                var keyObj = {};
                var valueObj = {};

                for (let i = 0; i <= arrTableInfo.length - 1; i++) {
                    if (arrTableInfo[i].IsPrimaryKey) {
                        keyObj[arrTableInfo[i].ColumnName] = sheet.cells[[r, i + 1].join("-")].old_value;
                    }
                }
                keyObjs.push(keyObj);


            }

            var fff =
                WebMethod("WebService_MsSqlserver"
                    , "DelAllData"
                    , JSON.stringify({ DbKey: DbKey, tableName: G_DB_TABLE_NAME }));

            var pageNumber = $("#page_number").val();
            G_pageSize = parseInt($("#selpageSize").val());
            sheet = BindData(pageNumber, G_pageSize, true);

            // 隐藏加载动画
            HideLoading();
        }, 500);


    });

    $("#btnUpd").click(async function (event) {

        if (!confirm("真的更新么？")) return false;

        ShowLoading();
        setTimeout(() => {

            UpdateData(false);
            // 隐藏加载动画
            HideLoading();
        }, 500);

        /*     setTimeout(function () { UpdateData(); }, 100);*/
    });

    function UpdateData(NoAlert) {

        var r, c;
        var updData = [];
        for (rIdx = 0; rIdx <= sheet.changedRows.length - 1; rIdx++) {

            var keyObj = {};
            var valueObj = {};

            r = sheet.changedRows[rIdx];
            for (let i = 0; i <= arrTableInfo.length - 1; i++) {
                let c = i + 1;
                let cell = sheet.cells[[r, c].join("-")];
                let value = cell.value;
                let old_value = cell.old_value;

                if (value == null) value = "";
                if (old_value == null) old_value = "";


                //如果是Key项目
                if (arrTableInfo[i].IsPrimaryKey) {
                    keyObj[arrTableInfo[i].ColumnName] = old_value;
                }

                valueObj[arrTableInfo[i].ColumnName] = value;

                if (arrTableInfo[i].IsPrimaryKey && value == "") {
                    alert(r + "行目，Key项目值不可以为空");
                    setTimeout(function () {
                        sheet.cells[[r, c].join("-")].ele.click();
                    }, 100);

                    return false;
                }

                if (arrTableInfo[i].DataLength > 0 && arrTableInfo[i].DataLength < value.length
                    && arrTableInfo[i].DataType != "datetime"
                    && arrTableInfo[i].DataType != "datetime2"
                    && arrTableInfo[i].DataType != "date"
                    && arrTableInfo[i].DataType != "int"
                    && arrTableInfo[i].DataType != "smallint"
                    && arrTableInfo[i].DataType != "smalldatetime"
                    && arrTableInfo[i].DataType != "smallmoney"
                    && arrTableInfo[i].DataType != "tinyint"
                    && arrTableInfo[i].DataType != "numeric"

                ) {
                    alert(r + "行目，" + c + "列：最大长度是" + arrTableInfo[i].DataLength + "值长度是：" + value.length + "[" + value + "]");
                    setTimeout(function () {
                        sheet.cells[[r, c].join("-")].ele.click();
                    }, 100);
                    return false;
                }

                if (!validateValue(arrTableInfo[i].DataType, value)) {
                    alert(r + "行目，" + c + "列：项目类型" + arrTableInfo[i].DataType + "值是：[" + value + "]");
                    return false;
                }
            }

            updData.push({ key: keyObj, value: valueObj });

        }
        if (updData.length > 0) {

            var rtv =
                WebMethod("WebService_MsSqlserver"
                    , "UpdRows"
                    , JSON.stringify({ user_id: G_user_id, DbKey: DbKey, tableName: G_DB_TABLE_NAME, updData: updData }));
            if (rtv == "NG") {

            } else {
                var pageNumber = $("#page_number").val();
                G_pageSize = parseInt($("#selpageSize").val());
                sheet = BindData(pageNumber, G_pageSize, true);
                if (!NoAlert) alert("更新完了");
            }

        } else {
            if (!NoAlert) alert("没有找到更新行");
        }

        return true;
    }


    $("#btnExcel").click(async function (event) {
        setTimeout(() => {
            OutputExcel();
        }, 500);
    });


    function OutputExcel() {

        var arrRs = [];

        arrRs.push("<tr>");
        for (let i = 0; i <= arrTableInfo.length - 1; i++) {
            if (G_SHOW_COLS.length > 0 && !G_SHOW_COLS.includes(arrTableInfo[i].ColumnName)) {
            } else {
                arrRs.push("<td>");
                if (i <= TABLE_COLUMNS_NAME.length - 1) {
                    arrRs.push(TABLE_COLUMNS_NAME[i]);
                } else {
                    arrRs.push(GetColKanjiNameByEn(arrTableInfo[i].ColumnName));
                }
                arrRs.push("</td>");
            }
        }
        arrRs.push("</tr>");


        for (let r = 1; r <= arrTableData.length; r++) {
            arrRs.push("<tr>");
            for (let c = 1; c <= arrTableInfo.length; c++) {
                arrRs.push("<td>");
                arrRs.push(arrTableData[r - 1]["" + arrTableInfo[c - 1].ColumnName + ""]);
                arrRs.push("</td>");
            }
            arrRs.push("</tr>");
        }




        $("#tblExcel")[0].innerHTML = arrRs.join("");


        //表格添加到EXCEL
        $("#tblExcel").table2excel({
            exclude: ".noExl",
            name: "Excel Document Name",
            filename: GetTableKanjiNameByEn(G_DB_TABLE_NAME) + "_" + new Date().toISOString().replace(/[\-\:\.]/g, "") + ".xls",
            fileext: ".xls",
            exclude_img: true,
            exclude_links: true,
            exclude_inputs: true,
            preserveColors: true
        });
        //清空表格
        $("#tblExcel").html("");

        return true;
    }







    function ChangePage(pageNumber) {
        if (pageNumber < 1) {
            return false;
        }
        if (pageNumber > allPageCount) {
            return false;
        }

        $("#page_number").val(pageNumber);
        G_pageSize = parseInt($("#selpageSize").val());

        ShowLoading();
        setTimeout(() => {
            sheet = BindData(pageNumber, G_pageSize, true);
            // 隐藏加载动画
            HideLoading();
        }, 500);
    }


    //前页
    $("#btnPrePage").click(async function (event) {

        var pageNumber = parseInt($("#page_number").val());
        if (pageNumber - 1 < 1) return HideLoading(true);;

        ShowLoading();
        setTimeout(() => {
            G_pageSize = parseInt($("#selpageSize").val());
            $("#page_number").val(pageNumber--);
            sheet = BindData(pageNumber, G_pageSize, true);
            // 隐藏加载动画
            HideLoading();
        }, 500);


    });
    //次页
    $("#btnNextPage").click(async function (event) {
        var pageNumber = parseInt($("#page_number").val());
        if (pageNumber + 1 > allPageCount) return HideLoading(true);;

        ShowLoading();
        setTimeout(() => {
            G_pageSize = parseInt($("#selpageSize").val());
            $("#page_number").val(pageNumber++);
            sheet = BindData(pageNumber, G_pageSize, true);
            // 隐藏加载动画
            HideLoading();
        }, 500);
    });



    $("#page_number").change(async function (event) {
        ShowLoading();
        setTimeout(() => {


            var pageNumber = $("#page_number").val();
            G_pageSize = parseInt($("#selpageSize").val());
            sheet = BindData(pageNumber, G_pageSize, true);

            // 隐藏加载动画
            HideLoading();
        }, 500);

    });

    $("#selpageSize").change(async function (event) {

        ShowLoading();
        setTimeout(() => {

            var pageNumber = $("#page_number").val();
            G_pageSize = parseInt($("#selpageSize").val());
            sheet = BindData(pageNumber, G_pageSize, true);

            // 隐藏加载动画
            HideLoading();
        }, 500);

    });

    $("#btnClearJouken").click(function () {
        $("#hidSort").val("");
        $(".filter_txt").val("");
        var pageNumber = $("#page_number").val();
        G_pageSize = parseInt($("#selpageSize").val());
        sheet = BindData(pageNumber, G_pageSize, true);
    });

    $("#btnAddEmptyRow").click(function () {
        ShowLoading();
        setTimeout(() => {

            sheet.AddBlankRow();

            // 隐藏加载动画
            HideLoading();
        }, 500);
    });


    $("#btnMakeKariPlan").click(async function (event) {

        ShowLoading();
        setTimeout(() => {

            //UpdateData();

            arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "GetPlanHan",
                JSON.stringify({ DbKey: DbKey }));
            if (confirm("假计划制作完成。是否跳转到【假计划】页查看")) {
                $("#m_chk_plan_gnfm_new_kari").click();
            } else {
                // 隐藏加载动画
                HideLoading();
            }


        }, 500);

    });

    $("#btnKariPlanToRealPlan").click(async function (event) {

        ShowLoading();
        setTimeout(() => {

            //UpdateData();

            arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "SetKariToRealPlan",
                JSON.stringify({ DbKey: DbKey, user_id: G_user_id }));
            if (confirm("计划制作完成。是否跳转到【计划】页查看")) {

                $("#m_chk_plan_gnfm_new").click();

            } else {
                // 隐藏加载动画
                HideLoading();
            }


        }, 500);


    });


    $("#btnIkkatuToRealPlan").click(async function (event) {

        ShowLoading();
        setTimeout(() => {

            if (!UpdateData(true)) return false;

            arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "GetPlanHan",
                JSON.stringify({ DbKey: DbKey }));

            arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "SetKariToRealPlan",
                JSON.stringify({ DbKey: DbKey, user_id: G_user_id }));

            $("#m_chk_plan_gnfm_new").click();

            //HideLoading();

        }, 500);


    });





    function validateValue(dataType, value) {
        if (value == "") return true;
        switch (dataType.toLowerCase()) {
            case 'int':
                // 检查是否为整数
                return Number.isInteger(Number(value));

            case 'float':
            case 'decimal':
            case 'numeric':
                // 检查是否为浮点数
                return !isNaN(value) && (value + '').trim() !== '';

            case 'varchar':
            case 'nvarchar':
                // 检查是否为字符串（可以为空）
                return typeof value === 'string';

            case 'char':
            case 'nchar':
                // 检查是否为固定长度字符串（这里假设长度为1）
                return typeof value === 'string' && value.length === 1;

            case 'datetime':
                // 检查是否为有效的日期时间
                const date = new Date(value);
                return !isNaN(date.getTime());

            case 'bit':
                // 检查是否为布尔值（0或1）
                return value === '0' || value === '1' || value.toLowerCase() === 'true' || value.toLowerCase() === 'false';

            default:
                // 不支持的类型
                throw new Error(`Unsupported data type: ${dataType}`);
        }
    }

    var BindData = function (pageNumber, pageSize, onlyMs) {

        var whereObjs = [];

        $(".filter_txt").each(function (index) {
            whereObjs.push([$(this).attr("ColumnName"), $(this).val()]);
        });

        for (let i = 0; i <= G_FixWhere.length - 1; i++) {
            whereObjs.push([G_FixWhere[i].name, G_FixWhere[i].value]);
        }


        var arrTableInfoAndData;


        arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "GetTableInfoAndData",
            JSON.stringify({ DbKey: DbKey, tableName: G_DB_TABLE_NAME, pageNumber: pageNumber, pageSize: pageSize, whereObjs: whereObjs, sortStr: $("#hidSort").val() }));
        arrTableInfo = arrTableInfoAndData["Table0"];
        arrTableData = arrTableInfoAndData["Table1"];
        arrCount = arrTableInfoAndData["Table2"];

        var oldPageSize = pageSize;
        if (pageSize == 0) {
            pageSize = Math.ceil(arrCount[0]["cnt"]);
        }



        msCount = Math.ceil(arrCount[0]["cnt"]);
        allPageCount = Math.ceil(arrCount[0]["cnt"] / pageSize);
        $("#allPages").text(allPageCount);
        $("#page_number").val(pageNumber);

        if (arrTableData.length == 0 && pageNumber > 1) {
            BindData(1, oldPageSize, onlyMs);
            return;
        }


        var columnCount;
        if (G_SHOW_COLS.length > 0) {
            columnCount = G_SHOW_COLS.length;
        } else {
            columnCount = arrTableInfo.length;
        }


        // 使用示例
        sheet = new Sheet(pageSize + 1, columnCount); // 创建一个包含5行的 Sheet 对象

        if (G_SHOW_COLS.length > 0) {
            sheet.ShowColumns = G_SHOW_COLS;
        }

        //TITLE

        sheet.ScreenColumns.push({ txt: '为了下标从1开始，此数据无用' });
        for (let i = 0; i <= arrTableInfo.length - 1; i++) {

            if (G_SHOW_COLS.length > 0 && !G_SHOW_COLS.includes(arrTableInfo[i].ColumnName)) {

            } else {
                if (i <= TABLE_COLUMNS_NAME.length - 1) {
                    sheet.ScreenColumns.push({
                        txt: TABLE_COLUMNS_NAME[i],
                        info: arrTableInfo[i],
                        ColumnName: arrTableInfo[i].ColumnName,
                        IsPrimaryKey: arrTableInfo[i].IsPrimaryKey,
                        ScreenColumns_idx: i + 1
                    });
                } else {
                    //sheet.ScreenColumns.push(GetTableKanjiNameByEn(arrTableInfo[i].ColumnName));
                    sheet.ScreenColumns.push({
                        txt: GetColKanjiNameByEn(arrTableInfo[i].ColumnName),
                        info: arrTableInfo[i],
                        ColumnName: arrTableInfo[i].ColumnName,
                        IsPrimaryKey: arrTableInfo[i].IsPrimaryKey,
                        ScreenColumns_idx: i + 1
                    });
                }
            }
        }

        ////MS
        sheet.o_columns = G_o_columns;
        sheet.title_source = arrTableInfo;
        sheet.data_source = arrTableData;
        sheet.BindMsData();

        sheet.initThisProperty();

        if (onlyMs) {
            sheet.renderMs();
        } else {
            sheet.render();
            $(".filter_txt").change(async function (event) {

                ShowLoading();

                setTimeout(() => {
                    var pageNumber = $("#page_number").val();
                    G_pageSize = parseInt($("#selpageSize").val());
                    sheet = BindData(pageNumber, G_pageSize, true);

                    // 隐藏加载动画
                    HideLoading();
                }, 500);

            });

            $(".sort_img1").click(async function (event) {

                ShowLoading();

                setTimeout(() => {
                    var pageNumber = $("#page_number").val();
                    G_pageSize = parseInt($("#selpageSize").val());

                    $("#hidSort").val($(this).attr("ColumnName") + " ASC");

                    sheet = BindData(pageNumber, G_pageSize, true);

                    // 隐藏加载动画
                    HideLoading();
                }, 500);

            });

            $(".sort_img2").click(async function (event) {

                ShowLoading();

                setTimeout(() => {

                    var pageNumber = $("#page_number").val();
                    G_pageSize = parseInt($("#selpageSize").val());
                    $("#hidSort").val($(this).attr("ColumnName") + " DESC");
                    sheet = BindData(pageNumber, G_pageSize, true);
                    // 隐藏加载动画
                    HideLoading();
                }, 500);

            });

        }

        return sheet;
    }

    function MsPageload() {

        if (G_IsNoUpd) {
            $("#btnDelRow").hide();
            $("#btnDelAllRowsThisPage").hide();
            $("#btnUpd").hide();
        } else {
            $("#btnDelRow").show();
            $("#btnDelAllRowsThisPage").show();
            $("#btnUpd").show();
        }

        if (G_btnMakeKariPlan) {
            $("#btnMakeKariPlan").show();
        } else {
            $("#btnMakeKariPlan").hide();
        }

        if (G_btnKariPlanToRealPlan) {
            $("#btnKariPlanToRealPlan").show();
        } else {
            $("#btnKariPlanToRealPlan").hide();
        }

        if (G_Ikkatu_All) {
            $("#btnIkkatuToRealPlan").show();
        } else {
            $("#btnIkkatuToRealPlan").hide();
        }



        if (G_DelAll_DB_Data_Btn) {
            $("#btnDelAllData").show();
        } else {
            $("#btnDelAllData").hide();
        }


        //Page NUM

        G_pageSize = parseInt($("#selpageSize").val());

        $("#aUser").text(G_user_id);

        $("#selpageSize").val(G_pageSize);

        sheet = BindData(1, G_pageSize, false);

        $("#lblCount").text(msCount);


    }

    setTimeout(function () {
        $(".menu_tab")[0].click();
    }, 100);

}



