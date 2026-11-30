//*****************************************************************************
//**LOAD
//*****************************************************************************
var AceEditorSQL, AceEditorJs;

//获得GUID
function generateGUID() {
    const array = new Uint32Array(4);
    window.crypto.getRandomValues(array);
    const timestamp = getFormattedTimestamp();
    const encryptedTimestamp = encryptTimestamp(timestamp);
    //return encryptedTimestamp;
    return encryptedTimestamp + '-' + array[0].toString(16).padStart(8, '0');
}
//获得时间戳
function getFormattedTimestamp() {
    const now = new Date();

    const year = String(now.getFullYear()).slice(-2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const milliseconds = String(now.getMilliseconds()).padStart(3, '0');
    return `${hours}${minutes}${seconds}${milliseconds}`;
    return `${year}${month}${day}${hours}${minutes}${seconds}${milliseconds}`;
}
//时间戳加密
function encryptTimestamp(timestamp) {
    const mapping = {
        '0': 'a', '1': 's', '2': 'd', '3': 'g', '4': 'u',
        '5': '1', '6': '3', '7': '4', '8': '5', '9': '0'
    };

    // 将每个字符替换为对应的字母
    let encrypted = '';
    for (let char of timestamp) {
        encrypted += mapping[char];
    }
    return encrypted;
}

function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') {
        return obj; // 基础类型直接返回
    }

    if (Array.isArray(obj)) {
        return obj.map(item => deepClone(item)); // 处理数组
    }

    const copy = {}; // 创建一个新对象
    for (const key in obj) {
        copy[key] = deepClone(obj[key]); // 递归拷贝每个属性
    }
    return copy;
}

function GetParam(source) {

    // 使用 URLSearchParams
    let queryString = window.location.search;
    let urlParams = new URLSearchParams(queryString);
    var G_DbKey = "sapfront_if_cooperation_39";
    //var G_user_id = "test";
    let user_id = urlParams.get('user_id');
    let user_name = urlParams.get('user_name');
    let line_cd = urlParams.get('line_cd');
    var G_user_id = user_id ? user_id : '999999';
    var G_user_name = user_name ? user_name : '未知';

    var target = {
        DbKey: G_DbKey,
        G_user_id: G_user_id,
        G_IsNoUpd: false,
        G_pageSize: 100,
        G_SHOW_COLS: [],
        G_o_columns: {},
        G_FixWhere: []
    }


    for (const key in source) {
        if (source.hasOwnProperty(key)) { // 仅拷贝对象自身的属性
            target[key] = source[key]; // 赋值给目标对象
        }
    }
    return target;
}

function OpenDataPage(MainParam) {
    const childWindow = window.open('SheetDemoForTable.html?guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
    // 确保子窗口已加载
    childWindow.addEventListener('load', function () {
        // 发送数据到子窗口
        childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
    });
}
function OpenDataPage2(url, MainParam) {
    const childWindow = window.open(url + '?guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
    // 确保子窗口已加载
    childWindow.addEventListener('load', function () {
        // 发送数据到子窗口
        childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
    });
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

function InitTablesLst() {
    //获得所有表名
    arrTablesName = WebMethod("AutoMakeJavaCodeServ", "GetTablesName",
        JSON.stringify({ DbKey: "sapfront_if_cooperation_39", databaseName: "sapfront_if_cooperation" }));
    let html = [];
    for (let i = 0; i <= arrTablesName.length - 1; i++) {
        let table_name = arrTablesName[i]["TABLE_NAME"];
        html.push("<option>" + table_name + "</option>");
    }
    $("#datalistTablesName").html(html.join("\n"));
}

$(document).ready(function () {

    $("#btnInputKanji").click(function () {
        OpenDataPage(JSON.stringify([
            GetParam({
                G_DB_TABLE_NAME: 't_encn_new',
            })
        ])
        );
    });

    $("#btnInputKanjiOld").click(function () {
        OpenDataPage(JSON.stringify([
            GetParam({
                G_DB_TABLE_NAME: 't_encn',
            })
        ])
        );
    });
    $("#btnRunSql").click(function () {
        var sql = editor.session.getValue();
        //alert(sql);
        //return;
        var rtv = WebMethod("AutoMakeJavaCodeServ", "RunSql",
            JSON.stringify({ DbKey: "sapfront_if_cooperation_39", sql: sql }));

        if (rtv == "OK") {
            InitTablesLst();
            alert('OK');
        } else {
            alert('NG');
        }




        // editor.session.setValue(sb.join("\n"));
    });



    InitTablesLst();







    /* ACE Editor */
    function AceEditorInit(id, languageStr, theme) {
        //初始化对象
        editor = ace.edit(id);
        //设置风格和语言（更多风格和语言，请到github上相应目录查看）
        language = languageStr
        editor.setTheme('ace/theme/' + theme);

        editor.session.setMode('ace/mode/' + language);
        //字体大小
        editor.setFontSize(16);
        //设置只读（true时只读，用于展示代码）
        editor.setReadOnly(false);
        //自动换行,设置为off关闭
        //editor.setOption('wrap', 'free');
        editor.setOption('wrap', 'free');
        //启用提示菜单
        ace.require('ace/ext/language_tools');
        editor.setOptions({
            enableBasicAutocompletion: true,
            enableSnippets: true,
            enableLiveAutocompletion: true
        });
        return editor;
    }

    AceEditorJs = AceEditorInit("code1", "sqlserver", "sqlserver");








    function GetParamMenu(source) {
        var target = {
            tableName: $("#selectTablesName").val()
        }

        for (const key in source) {
            if (source.hasOwnProperty(key)) { // 仅拷贝对象自身的属性
                target[key] = source[key]; // 赋值给目标对象
            }
        }

        return target;
    }


    function OpenCodingPage(url, MainParam) {
        const childWindow = window.open(url + '?guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
        // 确保子窗口已加载
        childWindow.addEventListener('load', function () {
            // 发送数据到子窗口
            childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
        });
    }


    $("#btnAutoMakeJavaServiceFacade").click(function () {

        OpenCodingPage(

            'AutoMakeJavaServiceFacade.html',
            JSON.stringify([
                GetParamMenu({
                    
                })
            ])
        );
  
    });


    $("#btnAutoMakeJavaDomainCode").click(function () {

        OpenCodingPage(

            'AutoMakeJavaDomainCode.html',
            JSON.stringify([
                GetParamMenu({

                })
            ])
        );

    });




    //btnAutoMakeJavaServiceFacade

});




