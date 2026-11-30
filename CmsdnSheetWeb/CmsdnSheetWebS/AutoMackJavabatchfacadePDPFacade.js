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
        var result = arrKmData.find(item => item.en == v);

        if (result) {
            return result.cn;
        } else {
            return "";
        }
    }

    function isTextType(dataType) {
        // 定义文字类型的正则表达式
        var textTypes = /^(varchar|nvarchar|text|ntext|char|nchar|bit)$/i;

        // 检查数据类型是否为文字类型
        return textTypes.test(dataType);
    }
    function isNumericType(dataType) {
        // 定义数字类型的正则表达式
        var numericTypes = /^(int|smallint|tinyint|bigint|float|real|decimal|numeric|money|smallmoney)$/i;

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
        sb.push(Rp(`package jp.co.lixil.salesf.sapf.facade.batchfacade;`));
        sb.push(Rp(``));
        sb.push(Rp(`import java.util.ArrayList;`));
        sb.push(Rp(`import java.util.HashMap;`));
        sb.push(Rp(`import java.util.List;`));
        sb.push(Rp(`import java.util.Map;`));
        sb.push(Rp(``));
        sb.push(Rp(`import jp.co.lixil.lone.facade.PDPFacadeParent;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.domain.transaction.{fileName}Reseive;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.facade.servicefacade.{fileName}ReseiveServiceFacade;`));
        sb.push(Rp(`import lminimalism.lexception.ApplicationException;`));
        sb.push(Rp(`import lminimalism.lutil.FileRecordFormat;`));
        sb.push(Rp(`import lminimalism.lutil.ValueConverter;`));
        sb.push(Rp(`/**`));
        sb.push(Rp(` * {kinouName} PDPFacadeクラス`));
        sb.push(Rp(` * `));
        sb.push(Rp(` * @author {userName}`));
        sb.push(Rp(` *StockTransportOrderReceipt`));
        sb.push(Rp(` */`));
        sb.push(Rp(`public class {fileName}ReseivePDPFacade extends PDPFacadeParent {`));
        sb.push(Rp(`	 /**`));
        sb.push(Rp(`     * データレコードを変換する定義FormatIdを定義する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public static final String FORMAT_ID = "{TXXXX}";`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * <PRE>`));
        sb.push(Rp(`     * 論理名: execute`));
        sb.push(Rp(`     * </PRE>`));
        sb.push(Rp(`     *`));
        sb.push(Rp(`     * @param data`));
        sb.push(Rp(`     *            処理対象データを保持するMap`));
        sb.push(Rp(`     * @throws ApplicationException`));
        sb.push(Rp(`     *             業務例外`));
        sb.push(Rp(`     * @return 処理結果`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    @SuppressWarnings({ "rawtypes" })`));
        sb.push(Rp(`    public Map execute(Map data) throws ApplicationException {`));
        sb.push(Rp(`        // 処理を行う`));
        sb.push(Rp(`        try {`));
        sb.push(Rp(`            // トランザクションの開始`));
        sb.push(Rp(`            this.begin();`));
        sb.push(Rp(``));
        sb.push(Rp(`            // **********************ここからは、共通項目の取得処理です***********************`));
        sb.push(Rp(`            // ファイル種別コード`));
        sb.push(Rp(`            // String fileClassificationCode = this.getFileClassificationCode();`));
        sb.push(Rp(`            // ファイルシリアルNO`));
        sb.push(Rp(`            // long fileSerialNumber = this.getFileSerialNumber();`));
        sb.push(Rp(`            // トリガーシリアルNO`));
        sb.push(Rp(`            // long triggerSerialNumber = this.getTriggerSerialNumber();`));
        sb.push(Rp(`            // 入出力履歴NO 新`));
        sb.push(Rp(`            String inputAndOutputHistoryNONew = this.getInputAndOutputHistoryNONew();`));
        sb.push(Rp(`            // 入出力履歴NO 旧`));
        sb.push(Rp(`            // String inputAndOutputHistoryNOOld = this.getInputAndOutputHistoryNOOld();`));
        sb.push(Rp(`            // データレコード`));
        sb.push(Rp(`            // String dataRecord = this.getDataRecord();`));
        sb.push(Rp(`            // **********************ここまでは、共通項目の取得処理です***********************`));
        sb.push(Rp(``));
        sb.push(Rp(`            // **********************ここからは、業務データの取得処理です***********************`));
        sb.push(Rp(`            // データレコード`));
        sb.push(Rp(`            // decode処理を行う。`));
        sb.push(Rp(`            // 項目定義変換定義XMLより、Map形式へ変換を行う。`));
        sb.push(Rp(`            // 業務データMap`));
        sb.push(Rp(`            Map<String, Object> businessDataMap = this.getBusinessDataMap();`));
        sb.push(Rp(`            // **********************ここまでは、業務データの取得処理です***********************`));
        sb.push(Rp(``));
        sb.push(Rp(`            // **********************ここからは、業務ロジック処理です***********************`));
        sb.push(Rp(`            // 処理実施フラグ`));
        sb.push(Rp(`            boolean blnDoProcess = false;`));
        sb.push(Rp(`            {`));
        sb.push(Rp(`                // 逆転現象を防止するため、`));
        sb.push(Rp(`                // 業務トランザクションテーブルに該当データが既に存在するか、`));
        sb.push(Rp(`                // かつ、リカバリデータより最新の情報が連携されていないことをチェック`));
        sb.push(Rp(`                // 在庫転送依頼入庫指示のMapを取得`));
        sb.push(Rp(`            	{fileName}Reseive str{fileName}Instance = new {fileName}Reseive();`));
        sb.push(Rp(`                Map<String, Object> retMap = str{fileName}Instance.findByPrimaryKeyMap(businessDataMap,`));
        sb.push(Rp(`                        ValueConverter.toString(businessDataMap.get(this.getInsConfirmKey())));`));
        sb.push(Rp(`                // 処理実施フラグ`));
        sb.push(Rp(`                 blnDoProcess = this.isDoProcess(retMap);`));
        sb.push(Rp(`            }`));
        sb.push(Rp(``));
        sb.push(Rp(`            if (blnDoProcess) {`));
        sb.push(Rp(`                // 取込処理の引数Mapを定義`));
        sb.push(Rp(`                Map<String, Object> paramsMap = new HashMap<String, Object>();`));
        sb.push(Rp(``));
        sb.push(Rp(`                // 取り込みデータすべて引数Mapに追加`));
        sb.push(Rp(`                paramsMap.putAll(businessDataMap);`));
        sb.push(Rp(`                // ファイル種別コード fileClassificationCode`));
        sb.push(Rp(`                // paramsMap.put("fileClassificationCode", fileClassificationCode);`));
        sb.push(Rp(`                // ファイルシリアルNO fileSerialNumber`));
        sb.push(Rp(`                // paramsMap.put("fileSerialNumber", fileSerialNumber);`));
        sb.push(Rp(`                // トリガーシリアルNO triggerSerialNumber`));
        sb.push(Rp(`                // paramsMap.put("triggerSerialNumber", triggerSerialNumber);`));
        sb.push(Rp(`                // // データレコード`));
        sb.push(Rp(`                // paramsMap.put("dataRecord", dataRecord);`));
        sb.push(Rp(`                // 入出力履歴NO inputAndOutputHistoryNO VARCHAR`));
        sb.push(Rp(`                // 「入出力履歴NO 新」を設定`));
        sb.push(Rp(`                // paramsMap.put("inputAndOutputHistoryNO", inputAndOutputHistoryNONew);`));
        sb.push(Rp(``));
        sb.push(Rp(`                // プラントコード plantCode (インスタンス判別用の引数)`));
        sb.push(Rp(`                paramsMap.put("plantCode", ValueConverter.toString(businessDataMap.get(this.getInsConfirmKey())));`));
        sb.push(Rp(`                // 世代番号 generationNo`));
        sb.push(Rp(`                paramsMap.put("generationNo", inputAndOutputHistoryNONew);`));
        sb.push(Rp(`                // 取込レコード receivedRecord (J-SON形式)`));
        sb.push(Rp(`                paramsMap.put("receivedRecord", FileRecordFormat.encodeJson(businessDataMap));`));
        sb.push(Rp(``));
        sb.push(Rp(`                // 実行プログラム名称 programName`));
        sb.push(Rp(`                paramsMap.put("programName", this.getEventId());`));
        sb.push(Rp(`                // 実行ユーザー userId`));
        sb.push(Rp(`                paramsMap.put("userId", this.getUserId());`));
        sb.push(Rp(`                // 実行日付 processingDate (yyyyMMdd)`));
        sb.push(Rp(`                paramsMap.put("processingDate", this.getProcessingDate());`));
        sb.push(Rp(`                // 実行時刻 processingTime (HHmmssSSS)`));
        sb.push(Rp(`                paramsMap.put("processingTime", this.getProcessingTime());`));
        sb.push(Rp(``));
        sb.push(Rp(`                // 在庫転送依頼送信 サービスFacadeクラス インスタンスを定義`));
        sb.push(Rp(`                {fileName}ReseiveServiceFacade stServiceFacadeInstance = new {fileName}ReseiveServiceFacade();`));
        sb.push(Rp(`                // 在庫転送依頼送信データを取り込む`));
        sb.push(Rp(`                stServiceFacadeInstance.strTransportRequisition(paramsMap);`));
        sb.push(Rp(`            }`));
        sb.push(Rp(``));
        sb.push(Rp(`            // **********************ここまでは、業務ロジック処理です***********************`));
        sb.push(Rp(``));
        sb.push(Rp(`            // トランザクション変更が発生した場合`));
        sb.push(Rp(`            if (blnDoProcess) {`));
        sb.push(Rp(`                // トランザクションのコミット`));
        sb.push(Rp(`                this.commit();`));
        sb.push(Rp(`            } else {`));
        sb.push(Rp(`                // トランザクションのロールバック`));
        sb.push(Rp(`                this.rollback();`));
        sb.push(Rp(`            }`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 戻り値を返す`));
        sb.push(Rp(`            return null;`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            // トランザクションのロールバック`));
        sb.push(Rp(`            this.rollback();`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 業務例外のインスタンスを対処`));
        sb.push(Rp(`            this.doErrorProcess(e);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 戻り値を返す`));
        sb.push(Rp(`            return null;`));
        sb.push(Rp(`        } finally {`));
        sb.push(Rp(`            // トランザクションの終了`));
        sb.push(Rp(`            this.terminate();`));
        sb.push(Rp(`        }`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * データレコードを変換する定義FormatIdを設定する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public void setFormatId() {`));
        sb.push(Rp(`        this.formatId = FORMAT_ID;`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * 業務データキー項目のMapキーリストを設定する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public void setBusinessDataKeyColumnList() {`));
        sb.push(Rp(`        // 業務データキー項目のMapキーリストを定義`));
        sb.push(Rp(`        List<String> businessDataKeyColumnList = new ArrayList<String>();`));
        sb.push(Rp(``));
        sb.push(Rp(`        // 入荷拠点 toFacility`));
        sb.push(Rp(`        businessDataKeyColumnList.add("toFacility");`));
        sb.push(Rp(`        // 在庫転送依頼番号 strNo`));
        sb.push(Rp(`        businessDataKeyColumnList.add("strNo");`));
        sb.push(Rp(`        // 在庫転送依頼明細番号 strLineNo`));
        sb.push(Rp(`        businessDataKeyColumnList.add("strLineNo");`));
        sb.push(Rp(``));
        sb.push(Rp(`        this.businessDataKeyColumnList = businessDataKeyColumnList;`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * インスタンス識別キー項目を設定する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public void setInsConfirmKey() {`));
        sb.push(Rp(`        this.insConfirmKey = "toFacility";`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * 入出力履歴NOのMapキーを設定する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public void setInputAndOutputHistoryNOMapKey() {`));
        sb.push(Rp(`        // generationNo 世代番号`));
        sb.push(Rp(`        this.inputAndOutputHistoryNOMapKey = "generationNo";`));
        sb.push(Rp(`    }`));
        sb.push(Rp(`}`));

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