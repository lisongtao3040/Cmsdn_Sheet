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


var G_o_columns = {};

var TABLE_COLUMNS_NAME = [];// ['GUID'];
var READONLY_COLUMNS_NAME = ['ins_user', 'ins_date', 'upd_user', 'upd_date', 'chk_date'];


var arrTableInfo;
var arrTableData;
var allPageCount;
var msCount;



/* ------------------------------------------------------------------
 * A3：G_FixWhere 归一化
 *   父页可以传两种形态：
 *     数组 [{ name: 'status', value: '1' }, ...]   （原有写法）
 *     对象 { status: '1', ... }                    （更自然的写法，旧代码会静默忽略）
 *   这里统一成"数组"，非法项直接丢掉。MainParamInit() 与页签切换都走这个函数，
 *   保证切页签时固定条件会按新页签重新设置，而不是沿用上一个页签的条件。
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

/* ------------------------------------------------------------------
 * A2：哪些类型不该用"字符个数"去比 DataLength
 *   数值 / 日期 / 二进制列的长度与用户看到的字符数无关，原来的写法是把 11 个类型
 *   逐个用 != 排除，漏掉一个就误判。这里改成"白名单式"判断，只对字符串类做字符长度校验。
 *   LOB（text/ntext/xml）的 DataLength 是内部指针/固定值，也不当字符数用。
 *   （nvarchar / nchar 的 DataLength 服务端已换算成字符数，见《调用说明》7.3）
 * ------------------------------------------------------------------ */
var NO_CHAR_LENGTH_TYPES = ['int', 'smallint', 'tinyint', 'bigint', 'decimal', 'numeric',
    'float', 'real', 'money', 'smallmoney', 'bit', 'date', 'datetime', 'datetime2',
    'smalldatetime', 'time', 'datetimeoffset', 'uniqueidentifier',
    'binary', 'varbinary', 'image', 'timestamp', 'rowversion',
    'text', 'ntext', 'xml'];

/* 返回该列需要校验的"字符数上限"；返回 0 表示不按字符数校验 */
function charLimitOf(dataType, dataLength) {
    var len = Number(dataLength);
    if (!(len > 0)) return 0;                       // 0 / null / undefined / NaN → 不限
    var t = String(dataType == null ? "" : dataType).toLowerCase().split("(")[0].trim();
    if (NO_CHAR_LENGTH_TYPES.indexOf(t) >= 0) return 0;
    return len;
}


/* 全局参数初始化：只取第 0 个页签的参数（页签切换会再走一遍同样的赋值，见 SheetInit） */
function MainParamInit() {
    if (MainParam && MainParam.length >= 1) {
        var p = MainParam[0];
        DbKey = p.DbKey;
        G_user_id = p.G_user_id;
        G_DB_TABLE_NAME = p.G_DB_TABLE_NAME;
        G_IsNoUpd = p.G_IsNoUpd;
        G_DelAll_DB_Data_Btn = p.G_DelAll_DB_Data_Btn;
        // A1：参数缺省 / 类型不对时给合法默认值，避免后面 G_SHOW_COLS.length、G_o_columns[列名] 抛 TypeError
        G_SHOW_COLS = Array.isArray(p.G_SHOW_COLS) ? p.G_SHOW_COLS : [];
        G_o_columns = (p.G_o_columns && typeof p.G_o_columns === "object" && !Array.isArray(p.G_o_columns)) ? p.G_o_columns : {};
        G_FixWhere = normalizeFixWhere(p.G_FixWhere);   // A3：数组 / 对象两种形态都归一化
    }
}

/* ==================================================================
 * A1：参数解析 / 页面初始化一律延迟到 "$(document).ready" 之后，并先做三重守卫：
 *   ① 本页面里到底有没有 #sheetTable —— 本文件也被 AutoMackJava*.html、
 *      AutoMakeJavaCodeMenu.html 等页面顺带引用（那些页面没有这张表，不需要这套 UI）；
 *   ② URL 上有没有 guid —— 没有 guid 就没有缓存键，旧代码会把参数写到 key="" 上；
 *   ③ 取到的参数是不是"非空数组" —— 旧代码会把 undefined 序列化成字符串 "undefined"
 *      写进 sessionStorage，下次进页面 JSON.parse("undefined") 直接抛错，脏数据一直留着。
 * 任何一关不过就安静退出（只在本页面给出友好提示），绝不打断引用方自己的脚本。
 * ================================================================== */

var MainParam;                 // 页面参数（对象数组），由 resolveMainParam() 赋值
var HAS_SHEET_HOST = false;    // 本页面是否真的是 Sheet 表格页（有 #sheetTable 才是）
var sheet;

/* URL 上的 guid（没有 URLSearchParams 的老浏览器直接当没有） */
function getQueryGuid() {
    try {
        return new URLSearchParams(window.location.search).get("guid") || "";
    } catch (e) {
        return "";
    }
}

/* 读 sessionStorage 里的参数：脏数据 / 被别的页面写坏一律当"没有"，并顺手清掉 */
function readMainParamFromSession(guid) {
    if (!guid) return null;
    var raw = null;
    try {
        raw = sessionStorage.getItem(guid);
    } catch (e) {
        return null;                                  // 隐私模式 / 存储被禁用
    }
    if (!raw || raw === "undefined" || raw === "null") return null;
    var obj;
    try {
        obj = JSON.parse(raw);
    } catch (e) {
        console.warn("[Sheet] sessionStorage[" + guid + "] 不是合法 JSON，已清除：", raw);
        try { sessionStorage.removeItem(guid); } catch (e2) { }
        return null;
    }
    return (Array.isArray(obj) && obj.length) ? obj : null;
}

/* 写：只写"非空数组"，绝不把 undefined / null 序列化进缓存 */
function writeMainParamToSession(guid, param) {
    if (!guid || !Array.isArray(param) || !param.length) return false;
    try {
        sessionStorage.setItem(guid, JSON.stringify(param));
        return true;
    } catch (e) {
        console.warn("[Sheet] 写 sessionStorage 失败（隐私模式 / 超配额）", e);
        return false;
    }
}

/* 参数来源：sessionStorage（同一 guid 重新进入） → opener.ParentMenuMainParam（首次打开） */
function resolveMainParam() {
    var guid = getQueryGuid();
    var cached = readMainParamFromSession(guid);
    if (cached) return cached;

    var fromOpener = window.opener ? window.opener.ParentMenuMainParam : null;
    if (Array.isArray(fromOpener) && fromOpener.length) {
        writeMainParamToSession(guid, fromOpener);
        return fromOpener;
    }
    return null;
}

/* 统一的非阻塞提示：写页头的 #msg（其它菜单页也是这么用的）+ 控制台 + 调试条，
   不再用 alert 阻塞脚本（S11 / E4）。 */
function showSheetError(msg, err) {
    var text = String(msg || "");
    if (err) text += "：" + (err.message ? err.message : String(err));
    console.error("[Sheet] " + text, err || "");
    logToScreen(text);
    var jqMsg = $("#msg");
    if (jqMsg.length) jqMsg.text(text).css("color", "#c00");
}

$(document).ready(function () {
    HAS_SHEET_HOST = !!document.getElementById("sheetTable");
    if (!HAS_SHEET_HOST) return;            // 被别的页面顺带引用：不读参数、不碰 DOM

    MainParam = resolveMainParam();
    if (!MainParam || !MainParam.length) {
        // HideLoading() 内部直接取 #loading.style，元素不在就会抛，所以先判存在
        if (document.getElementById("loading")) HideLoading();
        showSheetError("没有取到页面参数：请从菜单页用 window.open('...?guid=xxx') 打开，且父页需先设置 ParentMenuMainParam");
        return;
    }

    MainParamInit();
    SheetInit();
});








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
                // A1：参数缺省时给合法默认值（G_SHOW_COLS 必须是数组，否则后面 .length 抛 TypeError）
                G_SHOW_COLS = Array.isArray(MainParam[i].G_SHOW_COLS) ? MainParam[i].G_SHOW_COLS : [];
                G_DelAll_DB_Data_Btn = MainParam[i].G_DelAll_DB_Data_Btn;
                G_btnMakeKariPlan = false;
                // A3：固定条件必须按"当前页签"重新设置（旧代码只在初始化时取第 0 个页签，
                //     切到页签 B 还在用 A 的条件）；对象形态 { 列名: 值 } 在这里一并归一化成数组
                G_FixWhere = normalizeFixWhere(MainParam[i].G_FixWhere);
                // A1：G_o_columns 必须是对象，否则后面 sheet.o_columns[列名] 取属性会抛 TypeError
                G_o_columns = (MainParam[i].G_o_columns && typeof MainParam[i].G_o_columns === "object" && !Array.isArray(MainParam[i].G_o_columns)) ? MainParam[i].G_o_columns : {};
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
            // A2：更新过程中任何一步抛异常（类型校验、WebMethod 通信、BindData 重画…）都不能让
            //     遮罩留在画面上 —— 用 try/catch/finally 包住，异常记日志 + 页头提示，finally 里一定关遮罩。
            try {
                UpdateData(false);
            } catch (e) {
                showSheetError("更新失败", e);
            } finally {
                // 隐藏加载动画（成功 / 校验不过 / 抛异常 都要执行）
                HideLoading();
            }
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

                // A2：长度校验只对"字符串类"列做，且只比字符数（数值/日期/二进制的 DataLength 与字符数无关）。
                //     原来的写法把 11 个类型逐个用 != 排除，漏一个就误判；现在由 charLimitOf() 统一判断。
                var maxLen = charLimitOf(arrTableInfo[i].DataType, arrTableInfo[i].DataLength);
                if (maxLen > 0 && String(value).length > maxLen) {
                    alert(r + "行目，" + c + "列：最大长度是" + maxLen + "值长度是：" + String(value).length + "[" + value + "]");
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


    /* ------------------------------------------------------------------
     * A11：页签跳转（计划三按钮用）
     *   旧代码直接 $("#" + 表名).click()：目标页签不在 MainParam 数组里时，
     *   jQuery 一个元素都选不中，click() 什么也不做 —— 而调用前已经 ShowLoading()，
     *   这条分支上又没人 HideLoading()，画面就永久转圈，只能刷新页面。
     *   这里先确认页签存在：不存在 → 关遮罩 + 明确提示；存在 → 交给页签的 click
     *   处理（它内部会 ShowLoading()/HideLoading() 并重新取数）。
     * ------------------------------------------------------------------ */
    function jumpToTab(tabName) {
        var $tab = $("#" + tabName);
        if ($tab.length === 0) {
            HideLoading();
            alert("跳转失败：本页面没有【" + tabName + "】页签。\r\n请确认父页面传给 MainParam 的表一览里包含这张表。");
            return false;
        }
        $tab.click();
        return true;
    }


    $("#btnExcel").click(async function (event) {
        setTimeout(() => {
            OutputExcel();
        }, 500);
    });


    function OutputExcel() {

        // A10：表头与数据行必须共用同一份"列索引"。
        //   旧代码表头按 G_SHOW_COLS 过滤、数据行却按 arrTableInfo 全列写，
        //   一旦设置了 G_SHOW_COLS，导出的表头就会和数据列错位。
        var colIdx = [];
        for (let i = 0; i <= arrTableInfo.length - 1; i++) {
            if (G_SHOW_COLS.length > 0 && !G_SHOW_COLS.includes(arrTableInfo[i].ColumnName)) continue;
            colIdx.push(i);
        }

        var arrRs = [];

        // 表头
        arrRs.push("<tr>");
        for (let k = 0; k <= colIdx.length - 1; k++) {
            let i = colIdx[k];
            arrRs.push("<td>");
            if (i <= TABLE_COLUMNS_NAME.length - 1) {
                arrRs.push(TABLE_COLUMNS_NAME[i]);
            } else {
                arrRs.push(GetColKanjiNameByEn(arrTableInfo[i].ColumnName));
            }
            arrRs.push("</td>");
        }
        arrRs.push("</tr>");


        // 数据行（列索引与表头完全一致）
        for (let r = 1; r <= arrTableData.length; r++) {
            arrRs.push("<tr>");
            for (let k = 0; k <= colIdx.length - 1; k++) {
                let columnName = arrTableInfo[colIdx[k]].ColumnName;
                let val = arrTableData[r - 1]["" + columnName + ""];
                arrRs.push("<td>");
                arrRs.push(val == null ? "" : val);
                arrRs.push("</td>");
            }
            arrRs.push("</tr>");
        }

        // A10：导出内容 = 当前网格里显示的这一页。想要"全量导出"，
        //   把每页条数切到 0（全部）再导，而不是拿当前页假装全量。
        var totalCnt = Number(msCount);
        if (!isNaN(totalCnt) && arrTableData.length < totalCnt) {
            logToScreen("[导出] 仅当前页 " + arrTableData.length + " / 全表 " + totalCnt + " 行；"
                + "如需全量导出，请把每页条数切到 0（全部）后再导出");
        }




        // A10：导出必须收尾 —— 成功还是抛错都要清空并隐藏 #tblExcel，
        //      否则上一次的内容会留在页面底部（它常态应该是隐藏的空表）。
        try {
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
        } catch (e) {
            console.error("[导出] 生成 Excel 失败", e);
            alert("导出失败：" + ((e && e.message) ? e.message : e));
        } finally {
            //清空表格 + 隐藏
            $("#tblExcel").html("").hide();
        }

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
                // A11：页签不存在时必须关掉遮罩，否则画面永久转圈
                jumpToTab("m_chk_plan_gnfm_new_kari");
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

                // A11：页签不存在时必须关掉遮罩，否则画面永久转圈
                jumpToTab("m_chk_plan_gnfm_new");

            } else {
                // 隐藏加载动画
                HideLoading();
            }


        }, 500);


    });


    $("#btnIkkatuToRealPlan").click(async function (event) {

        ShowLoading();
        setTimeout(() => {

            // A11：校验/更新失败时 UpdateData() 返回 false，旧代码直接 return false，
            //      遮罩留在画面上；这里补一次 HideLoading()。
            if (!UpdateData(true)) { HideLoading(); return false; }

            arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "GetPlanHan",
                JSON.stringify({ DbKey: DbKey }));

            arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "SetKariToRealPlan",
                JSON.stringify({ DbKey: DbKey, user_id: G_user_id }));

            // A11：页签不存在时必须关掉遮罩，否则画面永久转圈
            jumpToTab("m_chk_plan_gnfm_new");

            //HideLoading();

        }, 500);


    });





    /* ------------------------------------------------------------------
     * A2：值类型校验
     *   旧实现的三个坑：
     *     ① 只覆盖 int/float/decimal/numeric/varchar/nvarchar/char/nchar/datetime/bit，
     *        其余类型（bigint/smallint/date/datetime2/money/uniqueidentifier/text…）走
     *        default 分支 throw —— UpdateData() 的循环没有 try，一点【更新】整段中断，
     *        遮罩永远不关，用户只看到"点了没反应"。现在：未知类型一律放行（DB 会给出真正的错）。
     *     ② bit 分支对 value 调 toLowerCase()，后端把 bit 返回成 true/false 时直接 TypeError。
     *     ③ char/nchar 写死 value.length === 1，char(5)/nchar(20) 列永远填不进去；
     *        长度应该由 charLimitOf() + DataLength 校验，这里只判类型。
     *   注意：本函数必须"自包含"（不引用外部变量/函数），因为测试台
     *   （_test/test-cases.js S05~S09）会把这段源码整段抽出来 new Function 后直接调用。
     * ------------------------------------------------------------------ */
    function validateValue(dataType, value) {
        if (value === "" || value == null) return true;      // 空值交给主键 / 非空 / 长度校验处理

        var s = String(value).trim();
        var t = String(dataType == null ? "" : dataType).toLowerCase().split("(")[0].trim();

        function isInt(min, max) {
            if (!/^[+-]?\d+$/.test(s)) return false;
            var n = Number(s);
            return n >= min && n <= max;
        }

        switch (t) {
            /* 字符串类：能转成字符串就能存，长度见 charLimitOf() */
            case 'char':
            case 'nchar':
            case 'varchar':
            case 'nvarchar':
            case 'text':
            case 'ntext':
            case 'xml':
                return true;

            case 'tinyint':
                return isInt(0, 255);

            case 'smallint':
                return isInt(-32768, 32767);

            case 'int':
                return isInt(-2147483648, 2147483647);

            case 'bigint':
                return /^[+-]?\d+$/.test(s);

            case 'decimal':
            case 'numeric':
            case 'money':
            case 'smallmoney':
            case 'float':
            case 'real':
                return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s);

            case 'bit':
                // 后端可能给 true/false/1/0/'1'/'0'/'true'/'false'，统统按字符串比对（不再对 value 直接 toLowerCase）
                return /^(0|1|true|false)$/i.test(s);

            case 'date':
            case 'datetime':
            case 'datetime2':
            case 'smalldatetime':
            case 'datetimeoffset': {
                // ASP.NET 的 JSON 日期（"\/Date(1714528800000)\/"）也直接认：格式由后端保证
                if (/^\/?Date\(-?\d+\)\/?$/.test(s)) return true;
                // 支持 yyyy-MM-dd / yyyy/MM/dd，时间部分可省略（也接受后端返回的 2024-05-01T10:00:00）
                var m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})([ T](\d{1,2}):(\d{2})(:(\d{2})(\.\d{1,7})?)?)?$/.exec(s);
                if (!m) return false;
                var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
                if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
                var dt = new Date(y, mo - 1, d, Number(m[5] || 0), Number(m[6] || 0), Number(m[8] || 0));
                // 回读校验，挡掉 2024-02-30 / 25:00 这类"格式对但日期不存在"的值
                return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
            }

            case 'time':
                return /^([01]?\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,7})?)?$/.test(s);

            case 'uniqueidentifier':
                return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

            /* 二进制列在画面上基本不改，这里放行（真要改由 DB 报错） */
            case 'binary':
            case 'varbinary':
            case 'image':
            case 'timestamp':
            case 'rowversion':
                return true;

            default:
                // ★ 未知 / 新增类型一律放行：绝不再 throw（throw 会让整次更新中断、遮罩不关）
                return true;
        }
    }

    var BindData = function (pageNumber, pageSize, onlyMs) {

        var whereObjs = [];

        $(".filter_txt").each(function (index) {
            whereObjs.push([$(this).attr("ColumnName"), $(this).val()]);
        });

        // A3：G_FixWhere 已由 normalizeFixWhere() 归一化成 [{name, value}]；这里再挡一次非法项，
        //     避免 name 为空的条件被拼进 SQL（旧代码直接按下标取属性，对象形态会得到 undefined）
        for (let i = 0; i <= G_FixWhere.length - 1; i++) {
            var fixWhere = G_FixWhere[i];
            if (!fixWhere || !fixWhere.name) continue;
            whereObjs.push([fixWhere.name, fixWhere.value]);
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



