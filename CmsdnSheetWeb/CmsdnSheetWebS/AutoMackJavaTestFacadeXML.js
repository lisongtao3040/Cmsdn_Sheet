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
        v = v.replace(/\{fileName\}/g, $("#fileName").val());
        v = v.replace(/\{kinouName\}/g, $("#kinouName").val());
        v = v.replace(/\{userName\}/g, $("#userName").val());
        v = v.replace(/\{TXXXX\}/g, $("#TXXXX").val());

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
        sb.push(Rp(`<?xml version="1.0" encoding="Shift_JIS" ?>`));
        sb.push(Rp(`<project name="framework-tools" default="main" basedir=".">`));
        sb.push(Rp(``));
        sb.push(Rp(`	<!-- ****************************************** -->`));
        sb.push(Rp(`	<!--     property setup                         -->`));
        sb.push(Rp(`	<!-- ****************************************** -->`));
        sb.push(Rp(`	<!-- property file loading -->`));
        sb.push(Rp(`	<property file="./etc/batch_startup.properties" />`));
        sb.push(Rp(``));
        sb.push(Rp(`	<!-- common setting -->`));
        sb.push(Rp(`	<path id="class.path.common">`));
        sb.push(Rp(`		<!-- define for application class path. -->`));
        sb.push(Rp("		<fileset dir=\"${ class.path.root }\">"));
        sb.push(Rp(`			<include name="*.jar" />`));
        sb.push(Rp(`		</fileset>`));
        sb.push(Rp("		<fileset dir=\"${ class.path.root }/lib\">"));
        sb.push(Rp(`			<include name="*.jar" />`));
        sb.push(Rp(`		</fileset>`));
        sb.push(Rp(`	</path>`));
        sb.push(Rp(``));
        sb.push(Rp(`	<!-- テスト個別引数 -->`));
        sb.push(Rp(`	<property name="batch.test.dataFileFullPath" value="" />`));
        sb.push(Rp(``));
        sb.push(Rp(`	<!-- ****************************************** -->`));
        sb.push(Rp(`	<!--     depoyment editor                       -->`));
        sb.push(Rp(`	<!-- ****************************************** -->`));
        sb.push(Rp(`	<target name="main">`));
        sb.push(Rp(`		<java classname="jp.co.lixil.lone.kxhub.facade.testfacade.{TXXXX}TestFacade" fork="true" failonerror="true">`));
        sb.push(Rp(`			<jvmarg value="-server" />`));
        sb.push(Rp(`			<jvmarg value="-Xmx1024m" />`));
        sb.push(Rp(`			<jvmarg value="-Xms160m" />`));
        sb.push(Rp(`			<jvmarg value="-XX:PermSize=128m" />`));
        sb.push(Rp(`			<jvmarg value="-XX:MaxPermSize=256m" />`));
        sb.push(Rp("			<arg value=\"${ batch.branch.cd }\" />"));
        sb.push(Rp("			<arg value=\"${ batch.user.id }\" />"));
        sb.push(Rp("			<arg value=\"${ batch.test.dataFileFullPath }\" />"));
        sb.push(Rp(`			<classpath>`));
        sb.push(Rp(`				<path refid="class.path.common" />`));
        sb.push(Rp(`			</classpath>`));
        sb.push(Rp("			<sysproperty key=\"log4j.configuration\" value=\"${ log4j.configuration }\" />"));
        sb.push(Rp("			<sysproperty key=\"log4j.out.file.path\" value=\"${ log4j.out.file.path \" />"));
        sb.push(Rp("			<sysproperty key=\"ds.setting.file\" value=\"${ ds.setting.file }\" />"));
        sb.push(Rp("			<sysproperty key=\"facade.name\" value=\"-\{TXXXX\}TestFacade\" />"));
        sb.push(Rp("			<sysproperty key=\"file.format.rule.dir\" value=\"${ file.format.rule.dir }\" />"));
        sb.push(Rp("			<sysproperty key=\"minimalism.file.format.rule.dir\" value=\"${ file.format.rule.dir }\" />"));
        sb.push(Rp("			<sysproperty key=\"message.file.dir\" value=\"${ message.file.dir }\" />"));
        sb.push(Rp(``));
        sb.push(Rp(`			<!--`));
        sb.push(Rp(`			<jvmarg value="-Xdebug" />`));
        sb.push(Rp(`			<jvmarg value="-Xrunjdwp:transport=dt_socket,address=8787,server=y,suspend=y" />`));
        sb.push(Rp(`			-->`));
        sb.push(Rp(`		</java>`));
        sb.push(Rp(`	</target>`));
        sb.push(Rp(`</project>`));
        sb.push(Rp(``));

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