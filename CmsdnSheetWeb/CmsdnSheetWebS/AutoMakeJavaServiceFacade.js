


var MainParam;// = JSON.parse($$LG('MainParam'));
function MainParamInit() {
    //if (MainParam.length >= 1) {
    //    DbKey = MainParam[0].DbKey;
    //    G_user_id = MainParam[0].G_user_id;
    //    G_DB_TABLE_NAME = MainParam[0].G_DB_TABLE_NAME;
    //    G_IsNoUpd = MainParam[0].G_IsNoUpd;
    //    G_SHOW_COLS = MainParam[0].G_SHOW_COLS;
    //    G_DelAll_DB_Data_Btn = MainParam[0].G_DelAll_DB_Data_Btn;
    //    G_o_columns = MainParam[0].G_o_columns;
    //    G_FixWhere = MainParam[0].G_FixWhere;
    //}
}

// 获取 URL 查询参数中的唯一 ID
const params = new URLSearchParams(window.location.search);
const uniqueId = params.get('guid');




if (sessionStorage.getItem(uniqueId) !== null) {
    MainParam = JSON.parse(sessionStorage.getItem(uniqueId));
    MainParamInit();

    $(document).ready(function () {
        InitPage();
    });

    //alert(MainParam);
}

window.addEventListener('message', (event) => {

    var d1 = event.data;
    console.log("Received message:", JSON.parse(d1.data)); // 打印接收到的消息
    sessionStorage.setItem(uniqueId, d1.data);
    MainParam = JSON.parse(d1.data);
    MainParamInit();
    $(document).ready(function () {
        InitPage();
    });
});


function InitPage() {
    console.log("InitPage");
    if (MainParam[0]["tableName"] != "") {
        $("#tblName").val(MainParam[0]["tableName"]);
    }
    //tblName

}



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
        sb.push(Rp(`package jp.co.lixil.salesf.sapf.facade.servicefacade;`));
        sb.push(Rp(``));
        sb.push(Rp(`import java.util.Calendar;`));
        sb.push(Rp(`import java.util.HashMap;`));
        sb.push(Rp(`import java.util.Map;`));
        sb.push(Rp(``));
        sb.push(Rp(`import jp.co.lixil.lone.util.ExceptionUtil;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.common.GenerationControlStatus;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.common.ProcessingType;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.domain.common.GenerationRelationControl;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.domain.transaction.{fileName}Reseive;`));
        sb.push(Rp(`import lminimalism.lexception.ApplicationException;`));
        sb.push(Rp(`import lminimalism.lutil.UtilDate;`));
        sb.push(Rp(`import lminimalism.lutil.ValueCheck;`));
        sb.push(Rp(`import lminimalism.lutil.ValueConverter;`));
        sb.push(Rp(``));
        sb.push(Rp(`/**`));
        sb.push(Rp(` * {kinouName}(SAPFは受信) サービスFacadeクラス`));
        sb.push(Rp(` * `));
        sb.push(Rp(` * @author {userName}`));
        sb.push(Rp(` *`));
        sb.push(Rp(` */`));
        sb.push(Rp(`public class {fileName}ReseiveServiceFacade {`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * {kinouName}データを取り込む`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @param dataMap`));
        sb.push(Rp(`     *            取込データMap`));
        sb.push(Rp(`     * @throws ApplicationException`));
        sb.push(Rp(`     *             業務例外`));
        sb.push(Rp(`     * @return 処理結果Map`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public Map<String, Object> strTransportRequisition(Map<String, Object> dataMap) throws ApplicationException {`));
        sb.push(Rp(`        // 処理を行う`));
        sb.push(Rp(`        try {`));
        sb.push(Rp(`            // 戻り値を定義`));
        sb.push(Rp(`            Map<String, Object> retMap = new HashMap<String, Object>();`));
        sb.push(Rp(``));
        sb.push(Rp(`            // **********************ここからは、業務ロジック処理です***********************`));
        sb.push(Rp(`            // 引数の値を取得`));
        sb.push(Rp(`            // プラントコード`));
        sb.push(Rp(`            String plantCode = ValueConverter.toString(dataMap.get("plantCode"));`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 引数の値について、妥当性チェック`));
        sb.push(Rp(`            // 引数の値について、マスタなど（トランザクションも可能）の整合性妥当性チェック`));
        sb.push(Rp(`            // チェックを通したら、{kinouName}の変更を行う。（存在する場合、更新する。存在しない場合、登録する。）`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 更新区分 processingType`));
        sb.push(Rp(`            // 1:新規、2:更新、3:削除`));
        sb.push(Rp(`            String processingType = ValueConverter.toString(dataMap.get("processingType"));`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 変更結果`));
        sb.push(Rp(`            int retCnt = 0;`));
        sb.push(Rp(``));
        sb.push(Rp(`            // {kinouName}のMapを取得`));
        sb.push(Rp(`            {fileName}Reseive strTransportRequisitionInstance = new {fileName}Reseive();`));
        sb.push(Rp(`            // {kinouName}をPrimaryKeyで検索する`));
        sb.push(Rp(`            Map<String, Object> instanceRowMap = strTransportRequisitionInstance.findByPrimaryKeyMap(dataMap, plantCode);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 存在しない場合、登録する。`));
        sb.push(Rp(`            if (ValueCheck.checkEmpty(instanceRowMap) || ValueCheck.checkAllValueEmpty(instanceRowMap)) {`));
        sb.push(Rp(`                // 更新区分が「3:削除」ではない場合`));
        sb.push(Rp(`                if (!ProcessingType.DEL.equals(processingType)) {`));
        sb.push(Rp(`                    retCnt = strTransportRequisitionInstance.create{fileName}(dataMap, plantCode);`));
        sb.push(Rp(`                }`));
        sb.push(Rp(`            } else {`));
        sb.push(Rp(`                // 更新区分が「3:削除」ではない場合`));
        sb.push(Rp(`                if (!ProcessingType.DEL.equals(processingType)) {`));
        sb.push(Rp(`                    // 存在する場合、更新する。`));
        sb.push(Rp(`                    retCnt = strTransportRequisitionInstance.update{fileName}ByPrimaryKey(dataMap, plantCode);`));
        sb.push(Rp(`                } else {`));
        sb.push(Rp(`                    // 更新区分が「3:削除」の場合、レコード削除を行う`));
        sb.push(Rp(`                    retCnt = strTransportRequisitionInstance.delete{fileName}ByPrimaryKey(dataMap, plantCode);`));
        sb.push(Rp(`                }`));
        sb.push(Rp(`            }`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 変更結果がゼロ以下の場合、業務例外と扱う。`));
        sb.push(Rp(`            // **********************ここまでは、業務ロジック処理です***********************`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 戻り値設定`));
        sb.push(Rp(`            retMap.put("resultCnt", retCnt);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 戻り値を返す`));
        sb.push(Rp(`            return retMap;`));
        sb.push(Rp(`        } catch (ApplicationException ae) {`));
        sb.push(Rp(`            throw ae;`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            // 特別のエラーメッセージを出したい場合、メッセージを取得`));
        sb.push(Rp(`            throw ExceptionUtil.createAppException(e.getMessage(), e);`));
        sb.push(Rp(`        }`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));
        sb.push(Rp(`   `));
        sb.push(Rp(`   `));
        sb.push(Rp(``));
        sb.push(Rp(`    `));
        sb.push(Rp(`    /***`));
        sb.push(Rp(`     * 世代番号を採番して世代関連管理に登録する。`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @param receiveDataMap`));
        sb.push(Rp(`     *            登録用の情報Map`));
        sb.push(Rp(`     * @throws ApplicationException`));
        sb.push(Rp(`     *             システム異`));
        sb.push(Rp(`     * @return 処理結果String`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    private String createGenerationNoAndUpdateGenerationNo(Map<String, Object> receiveDataMap) throws ApplicationException {`));
        sb.push(Rp(`        // 新しい世代番号を採番し、世代関連管理に登録する`));
        sb.push(Rp(`        // 世代番号を採番（KXHUB-SCT067-001YYMMDDHHMMssSSSA）`));
        sb.push(Rp(`        Calendar cal = UtilDate.getCurrentCalendar();`));
        sb.push(Rp(`        String sysDateAndTime = UtilDate.getYYYYMMDDHHMMssSSS(cal).substring(2);`));
        sb.push(Rp(`        // 新世代番号 newGenerationNo`));
        sb.push(Rp(`        String newGenerationNo = (new StringBuffer("SALESF-T05343-001")).append(sysDateAndTime).append("A").toString();`));
        sb.push(Rp(`        `));
        sb.push(Rp(`        // 世代関連管理 ドメインクラス インスタンスを定義`));
        sb.push(Rp(`        GenerationRelationControl generationRelationControlInstance = new GenerationRelationControl();`));
        sb.push(Rp(`        `));
        sb.push(Rp(`        // 登録用の引数Map`));
        sb.push(Rp(`        Map<String, Object> createMap = new HashMap<String, Object>();`));
        sb.push(Rp(``));
        sb.push(Rp(`        // IFID ifid`));
        sb.push(Rp(`        createMap.put("ifid", "T05343");`));
        sb.push(Rp(`        // 世代番号 generationNo`));
        sb.push(Rp(`        createMap.put("generationNo", newGenerationNo);`));
        sb.push(Rp(``));
        sb.push(Rp(`        // ステータス status`));
        sb.push(Rp(`        createMap.put("status", GenerationControlStatus.RECEIVED);`));
        sb.push(Rp(`        // 処理日 processDate`));
        sb.push(Rp(`        createMap.put("processDate", receiveDataMap.get("processingDate"));`));
        sb.push(Rp(`        // サイクル回数 cycleCount`));
        sb.push(Rp(`        createMap.put("cycleCount", receiveDataMap.get("cycleCount"));`));
        sb.push(Rp(``));
        sb.push(Rp(`        // フリー項目１ freeItem1`));
        sb.push(Rp(`        createMap.put("freeItem1", "");`));
        sb.push(Rp(`        // フリー項目２ freeItem2`));
        sb.push(Rp(`        createMap.put("freeItem2", "");`));
        sb.push(Rp(`        // フリー項目３ freeItem3`));
        sb.push(Rp(`        createMap.put("freeItem3", "");`));
        sb.push(Rp(``));
        sb.push(Rp(`        // 実行プログラム名称 programName`));
        sb.push(Rp(`        createMap.put("programName", receiveDataMap.get("programName"));`));
        sb.push(Rp(`        // 実行日付 processingDate (yyyyMMdd)`));
        sb.push(Rp(`        createMap.put("processingDate", receiveDataMap.get("processingDate"));`));
        sb.push(Rp(`        // 実行時刻 processingTime (HHmmssSSS)`));
        sb.push(Rp(`        createMap.put("processingTime", receiveDataMap.get("processingTime"));`));
        sb.push(Rp(`        // 実行ユーザー userId`));
        sb.push(Rp(`        createMap.put("userId", receiveDataMap.get("userId"));`));
        sb.push(Rp(``));
        sb.push(Rp(`        // 世代関連管理を登録する`));
        sb.push(Rp(`        generationRelationControlInstance.createGenerationRelationControl(createMap, ValueConverter.toString(receiveDataMap.get("plantCode")));`));
        sb.push(Rp(`        return newGenerationNo;`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));
        sb.push(Rp(`   `));
        sb.push(Rp(`}`));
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