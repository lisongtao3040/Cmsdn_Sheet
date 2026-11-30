//*****************************************************************************
//**LOAD
//*****************************************************************************
var AceEditorSQL, AceEditorJs;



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



$(document).ready(function () {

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

    AceEditorJs = AceEditorInit("code1", "java", "java");



    function Rp(v) {

        //("            sbCreate{fileName}.append(\"     ?, \");").replace(/\{fileName\}/g, "   fff")


        v = v.replace(/\{tblName\}/g, $("#tblName").val());
        v = v.replace(/\{TXXXX\}/g, $("#TXXXX").val());
        //v = v.replace(/\{kinouName\}/g, $("#kinouName").val());
        //v = v.replace(/\{userName\}/g, $("#userName").val());

        ///[HW]/g
        return v;
    }


    var sb = [];

    //fileName



    function cn(v) {
        // 使用 find 方法查找 en 属性为 "line" 的对象
        const result = arrKmData.find(item => item.en == v);

        if (result) {
            return result.cn;
        } else {
            return "";
        }
    }

    function isTextType(dataType) {
        // 定义文字类型的正则表达式
        const textTypes = /^(varchar|nvarchar|text|ntext|char|nchar|bit)$/i;

        // 检查数据类型是否为文字类型
        return textTypes.test(dataType);
    }
    function isNumericType(dataType) {
        // 定义数字类型的正则表达式
        const numericTypes = /^(int|smallint|tinyint|bigint|float|real|decimal|numeric|money|smallmoney)$/i;

        // 检查数据类型是否为数字类型
        return numericTypes.test(dataType);
    }


    $("#btnRun").click(function () {

        run();

    });

    function run() {

        arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "GetTableInfo",
            JSON.stringify({ DbKey: "sapfront_if_cooperation_39", tableName: $("#tblName").val() }));

        arrKmData = WebMethod("WebService_MsSqlserver", "GetEncnInfo",
            JSON.stringify({ DbKey: "sapfront_if_cooperation_39" }));

        sb = [];

        let km1 = [];
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {
            //let t = cn(arrTableInfoAndData[i].ColumnName);
            //if (t != "") {
            //    km1.push("             // " + t);
            //}

            let s = "";
            s = `  <column name="` + arrTableInfoAndData[i].ColumnName + `"`;
            //  km1.push(Rp(`  <column name="` + arrTableInfoAndData[i].ColumnName + `" `)

            if (isTextType(arrTableInfoAndData[i].DataType)) {
                s = s + ` length="Tab"`;
            } else if (isNumericType(arrTableInfoAndData[i].DataType)) {
                s = s + ` length="` + arrTableInfoAndData[i].DataLength + `"`;
            } else {
                s = s + ` length="Tab"`;
            }

            s = s + ` isfullwidth="false" />`;

            km1.push(s);

            //+ arrTableInfoAndData[i].ColumnName
            //    + (i == arrTableInfoAndData.length - 1 ? "" : ",")
            //    + `");`);
        }

        sb.push(Rp(`<?xml version="1.0" encoding="utf-8" ?>`));
        sb.push(Rp(`<format-rule name="{TXXXX}">`));
        sb.push(km1.join('\n'));
        //sb.push(Rp(`  <column name="plant" length="Tab" value="" isfullwidth="false" />`));
        //sb.push(Rp(`  <column name="plantName" length="Tab" value="" isfullwidth="false" />`));
        //sb.push(Rp(`  <column name="companyCd" length="Tab" value="" isfullwidth="false" />`));
        //sb.push(Rp(`  <column name="countryCd" length="Tab" value="" isfullwidth="false" />`));
        //sb.push(Rp(`  <column name="plantType" length="Tab" value="" isfullwidth="false" />`));
        sb.push(Rp(`</format-rule>`));






        editor.session.setValue(sb.join("\n"));



    }



    // 绑定按钮点击事件
    //document.getElementById("getContent").onclick = getEditorContent;

});

// 获取内容的函数
function getEditorContent() {
    var content = AceEditorJs.getValue();
    console.log(content); // 或者您可以在页面中显示它
    //alert(content); // 弹出显示内容
    return content;
}

// 设置编辑器内容的函数
function setEditorContent(content) {

    editor.setValue(content, -1); // -1 表示不跳转到文件的开头
}