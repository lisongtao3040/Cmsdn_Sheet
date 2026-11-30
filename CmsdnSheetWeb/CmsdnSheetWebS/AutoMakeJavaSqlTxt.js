//*****************************************************************************
//**LOAD
//*****************************************************************************
var AceEditorSQL, AceEditorJs1, AceEditorJs2;



function isJSON(str) {
    try {
        JSON.parse(str);
        return true;
    } catch (e) {
        return false;
    }
}


function padString(input, length) {
    // 检查输入是否是字符串
    if (typeof input !== 'string') {
        throw new Error('Input must be a string');
    }

    // 使用padEnd方法补空格到指定长度
    return input.padEnd(length, ' ');
}

function padToMultipleLengths(input) {
    // 定义需要补充的长度
    const lengths = [60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 220, 240, 250, 300, 500, 1000];
    //const lengths = [10, 20, 30,  60, 80,  140, 160, 180, 200, 220, 240, 250, 300, 500, 1000];

    // 获取输入的长度
    const inputLength = input.length;

    let bl = false;
    for (let i = 0; i <= lengths.length - 1; i++) {
        if (inputLength < lengths[i]) {
            targetLength = lengths[i];
            bl = true;
            break;
        }
    }

    if (!bl) {
        targetLength = inputLength + 4;
    }

    //// 根据输入长度判断需要补充到哪个长度
    //let targetLength = lengths.find(length => inputLength < length) || inputLength;

    // 调用padString函数补空格
    return padString(input, targetLength);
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

    AceEditorJs1 = AceEditorInit("code1", "java", "java");
    AceEditorJs2 = AceEditorInit("code2", "java", "java");


    function Rp(v) {

        //("            sbCreate.append(\"     ?, \");").replace(/\{fileName\}/g, "   fff")


        v = v.replace(/\{tblName\}/g, $("#tblName").val());
        v = v.replace(/\{fileName\}/g, $("#fileName").val());
        v = v.replace(/\{kinouName\}/g, $("#kinouName").val());
        v = v.replace(/\{userName\}/g, $("#userName").val());

        ///[HW]/g
        return v;
    }


    var sb = [];

    //fileName



    function cn(v) {

        // 使用 find 方法查找 en 属性为 "line" 的对象
        const result1 = arrKmDataByTableName.find(item => item.en == v);

        if (result1) {
            return result1.cn;
        }


        // 使用 find 方法查找 en 属性为 "line" 的对象
        const result2 = arrKmData.find(item => item.en == v);

        if (result2) {
            return result2.cn;
        } else {
            return "";
        }
    }
    function GetMark(columnName) {
        let mark = "//";
        let t = cn(columnName);
        if (t != "") {
            //km1.push("             // " + t);
            mark = "// " + t;
        }
        return mark;
    }
    function AppendKmStr(str) {
        return padToMultipleLengths(Rp(str));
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


    

//    AceEditorJs1.session.setValue(`update
//     dbo.Purchase
//set
//     UpdateOn = ?
//     ,UpdateFunction = ?
//     ,UpdateBy = ?
//     ,StatusID = '2'
//from Purchase
//inner join PurchaseTarget on Purchase.Id = urchaseTarget.PurchaseId
    //where Purchase.PurchaseStatus = '1' `);

    AceEditorJs1.session.setValue(`sb.append("update  ");
sb.append("      dbo.Purchase");
sb.append("set  ");
sb.append("      UpdateOn = ?  ");
sb.append("      ,UpdateFunction = ?  ");
sb.append("      ,UpdateBy = ?  ");
sb.append("      ,StatusID = '2'  ");
sb.append("from Purchase  ");
sb.append("inner join PurchaseTarget on Purchase.Id = urchaseTarget.PurchaseId");
sb.append(" where Purchase.PurchaseStatus = '1'  ");`);

    $("#btnBH1").click(function () {

        RunDomain1();

    });

    function RunDomain1() {

        var txt = AceEditorJs1.session.getValue();
        var arr = txt.split('\n');
        var arrOut = [];
        for (var i = 0; i <= arr.length - 1; i++) {
            arrOut.push('sb.append(" '+arr[i]+' ");');
        }

        AceEditorJs2.session.setValue(arrOut.join("\n"));



    }

    $("#btnBH2").click(function () {

        RunDomain2();

    });

    function addSpacesAroundAppend(str) {
        let index = 0;

        // 循环查找 "append(" 字符串
        while ((index = str.indexOf('append("', index)) !== -1) {
            // 找到 "append(" 后，查找后面的 `")`，得到字符串的结束位置
            let endIndex = str.indexOf('")', index);

            if (endIndex !== -1) {
                // 获取 "append(" 和 ")" 之间的内容
                let content = str.slice(index + 8, endIndex); // 获取 append(" 和 ") 之间的内容

                // 给 content 两边加上空格
                let newContent = ' ' + content + ' ';

                // 重新构造字符串
                str = str.slice(0, index + 8) + newContent + str.slice(endIndex);
            }

            // 移动索引继续查找下一个 "append(" 出现的位置
            index = endIndex + 2;
        }

        str = str.replace(/append\(\"  /g, 'append(" ');
        //str = str.replace(/append\(\"  /g, 'append(" ');
        str = str.replace(/  \)\;"/g, ' \"\);');

        return str;
    }

    function RunDomain2() {

        var txt = AceEditorJs1.session.getValue();
        var arr = txt.split('\n');
        var arrOut = [];
        for (var i = 0; i <= arr.length - 1; i++) {
            var str = addSpacesAroundAppend(arr[i]);
            arrOut.push(str);
        }

        AceEditorJs2.session.setValue(arrOut.join("\n"));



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