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
  
        sb.push(Rp(`/*`));
        sb.push(Rp(` * FileName : {TXXXX}TestFacade.java`));
        sb.push(Rp(` */`));

        sb.push(Rp(`package jp.co.lixil.salesf.sapf.facade.testfacade;`));
        sb.push(Rp(``));
        sb.push(Rp(`import java.io.BufferedReader;`));
        sb.push(Rp(`import java.io.File;`));
        sb.push(Rp(`import java.io.FileInputStream;`));
        sb.push(Rp(`import java.io.InputStreamReader;`));
        sb.push(Rp(`import java.math.BigDecimal;`));
        sb.push(Rp(`import java.math.RoundingMode;`));
        sb.push(Rp(`import java.text.DecimalFormat;`));
        sb.push(Rp(`import java.util.Calendar;`));
        sb.push(Rp(`import java.util.HashMap;`));
        sb.push(Rp(`import java.util.Map;`));
        sb.push(Rp(``));
        sb.push(Rp(`import javax.swing.JFileChooser;`));
        sb.push(Rp(`import javax.swing.JOptionPane;`));
        sb.push(Rp(``));
        sb.push(Rp(`import jp.co.lixil.lone.util.ExceptionUtil;`));
        sb.push(Rp(`import lminimalism.lcore.BatchApplicationFacade;`));
        sb.push(Rp(`import lminimalism.lexception.ApplicationException;`));
        sb.push(Rp(`import lminimalism.lutil.Logger;`));
        sb.push(Rp(`import lminimalism.lutil.UtilDate;`));
        sb.push(Rp(`import lminimalism.lutil.ValueCheck;`));
        sb.push(Rp(`import lminimalism.lutil.ValueConverter;`));
        sb.push(Rp(``));
        sb.push(Rp(`/**`));
        sb.push(Rp(` *{kinouName}（STR 出庫）取込 テストFacadeクラス`));
        sb.push(Rp(` * `));
        sb.push(Rp(` * @author shouk1`));
        sb.push(Rp(` *`));
        sb.push(Rp(` */`));
        sb.push(Rp(`public class {TXXXX}TestFacade extends BatchApplicationFacade {`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * ナノ秒をミリ秒へ変換`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    private static final BigDecimal NSECOND_TO_MSECOND_DIVIDE = new BigDecimal(1000000);`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * scale定数`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    private static final int SCALE_CONST = 6;`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * main`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @param args`));
        sb.push(Rp(`     *            実行引数`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public static void main(String[] args) {`));
        sb.push(Rp(`        // @METHODSTART@:main`));
        sb.push(Rp(`        // Generated: 2016/02/29 10:25:31`));
        sb.push(Rp(`        // パラメタ`));
        sb.push(Rp(`        // args[0] : テナントコード`));
        sb.push(Rp(`        // args[1] : ユーザID`));
        sb.push(Rp(``));
        sb.push(Rp(`        String tenantCode = args[0];`));
        sb.push(Rp(`        String userID = args[1];`));
        sb.push(Rp(``));
        sb.push(Rp(`        // args[2]～args[11]任意パラメタ`));
        sb.push(Rp(`        // 必要に応じて変数を定義してください。`));
        sb.push(Rp(``));
        sb.push(Rp(`        // args[2] : dataFileFullPath データファイルのフルパス`));
        sb.push(Rp(`        String dataFileFullPath = "";`));
        sb.push(Rp(`        if (args.length > 2) {`));
        sb.push(Rp(`            dataFileFullPath = ValueConverter.toString(args[2]);`));
        sb.push(Rp(`        }`));
        sb.push(Rp(``));
        sb.push(Rp(`        // 1.実行開始ログを出力する`));
        sb.push(Rp(`        Logger.logging({TXXXX}TestFacade.class.getName() + " : START");`));
        sb.push(Rp(``));
        sb.push(Rp(`        // 2.業務処理を実行する`));
        sb.push(Rp(`        // 在庫転送 在庫転送依頼出庫指示（STR 出庫）取込 テストFacadeクラスのインスタンスを生成する`));
        sb.push(Rp(`        {TXXXX}TestFacade facade = new {TXXXX}TestFacade();`));
        sb.push(Rp(``));
        sb.push(Rp(`        try {`));
        sb.push(Rp(`            // で生成したインスタンスの'init()'メソッドを呼び出し、`));
        sb.push(Rp(`            // バッチ処理の開始を宣言する。`));
        sb.push(Rp(`            facade.init({TXXXX}TestFacade.class.getName(), userID, tenantCode);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // で生成したインスタンスの'begin()'メソッドを呼び出し、`));
        sb.push(Rp(`            // トランザクションの開始を宣言する。`));
        sb.push(Rp(`            facade.begin();`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 処理対象データを読み込む`));
        sb.push(Rp(`            Map<String, String> inputData = new HashMap<String, String>();`));
        sb.push(Rp(`            // データファイルのフルパスを設定`));
        sb.push(Rp(`            inputData.put("dataFileFullPath", dataFileFullPath);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // で生成したインスタンスの'execute()'メソッドを呼び出し、`));
        sb.push(Rp(`            // 業務処理を実行する。`));
        sb.push(Rp(`            try {`));
        sb.push(Rp(`                // 1) 業務処理メソッドを呼び出す。`));
        sb.push(Rp(`                facade.execute(inputData);`));
        sb.push(Rp(``));
        sb.push(Rp(`                // 2) で生成したインスタンスの'commit()'メソッドを呼び出し、`));
        sb.push(Rp(`                // トランザクションをコミットする。`));
        sb.push(Rp(`                // ローカルテストのため、トランザクションは既にレガシー業務処理側でコミットされるので、ここで実施しない。`));
        sb.push(Rp(`                facade.commit();`));
        sb.push(Rp(``));
        sb.push(Rp(`            } catch (ApplicationException ae) {`));
        sb.push(Rp(`                Logger.logging(ae.getMessage(), ae);`));
        sb.push(Rp(``));
        sb.push(Rp(`                // ・例外が発生した場合、で生成したインスタンスの'rollback()'メソッド`));
        sb.push(Rp(`                // を呼び出し、トランザクションをロールバックする。`));
        sb.push(Rp(`                facade.rollback();`));
        sb.push(Rp(``));
        sb.push(Rp(`                // ・で生成したインスタンスの'begin()'メソッドを呼び出し、`));
        sb.push(Rp(`                // トランザクションを開始し、1)から繰り返す。`));
        sb.push(Rp(`                throw ae;`));
        sb.push(Rp(`            } catch (Exception ae) {`));
        sb.push(Rp(`                Logger.logging(ae.getMessage(), ae);`));
        sb.push(Rp(``));
        sb.push(Rp(`                // ・例外が発生した場合、で生成したインスタンスの'rollback()'メソッド`));
        sb.push(Rp(`                // を呼び出し、トランザクションをロールバックする。`));
        sb.push(Rp(`                facade.rollback();`));
        sb.push(Rp(``));
        sb.push(Rp(`                // ・で生成したインスタンスの'begin()'メソッドを呼び出し、`));
        sb.push(Rp(`                // トランザクションを開始し、1)から繰り返す。`));
        sb.push(Rp(`                throw ae;`));
        sb.push(Rp(`            }`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 3. で生成したインスタンスの'terminate()'を呼び出し、バッチ処理の`));
        sb.push(Rp(`            // 終了を宣言する。`));
        sb.push(Rp(`            facade.terminate();`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 4. 実行完了のログを出力する。`));
        sb.push(Rp(`            Logger.logging({TXXXX}TestFacade.class.getName() + " : Completed");`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 5. 0をリターンする`));
        sb.push(Rp(`            System.exit(0);`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            Logger.logging(e.getMessage(), e);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // ・例外が発生した場合、で生成したインスタンスの'rollback()'メソッド`));
        sb.push(Rp(`            // を呼び出し、トランザクションをロールバックする。`));
        sb.push(Rp(`            // ・で生成したインスタンスの'terminate()'を呼び出し、バッチ処理の`));
        sb.push(Rp(`            // 終了を宣言する。`));
        sb.push(Rp(`            facade.terminate();`));
        sb.push(Rp(``));
        sb.push(Rp(`            // エラーログを出力する。`));
        sb.push(Rp(`            Logger.logging({TXXXX}TestFacade.class.getName() + " : END");`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 1をリターンする`));
        sb.push(Rp(`            System.exit(1);`));
        sb.push(Rp(`        } finally {`));
        sb.push(Rp(`        }`));
        sb.push(Rp(`        // @METHODEND@`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`    *`));
        sb.push(Rp(`    * execute`));
        sb.push(Rp(`    *`));
        sb.push(Rp(`    * @param data`));
        sb.push(Rp(`    *            処理対象データ`));
        sb.push(Rp(`    * @return 処理結果`));
        sb.push(Rp(`    * @throws ApplicationException`));
        sb.push(Rp(`    *             実行異常`));
        sb.push(Rp(`    */`));
        sb.push(Rp(`   @SuppressWarnings("rawtypes")`));
        sb.push(Rp(`    public Map execute(Map data) throws ApplicationException {`));
        sb.push(Rp(`       // @METHODSTART@:execute`));
        sb.push(Rp(`       // Generated: 2017/02/10 15:10:25`));
        sb.push(Rp(`        try {`));
        sb.push(Rp(``));
        sb.push(Rp(`            String dataFileFullPath = ValueConverter.toString(data.get("dataFileFullPath"));`));
        sb.push(Rp(``));
        sb.push(Rp(`            // {TXXXX} {kinouName}`));
        sb.push(Rp(`            String fileClassificationCode = "KXHUB-{TXXXX}-001";`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 対象PDPFacadeの初期化するメソッド名称(定数化か)`));
        sb.push(Rp(`            String initMethodName = "initialize";`));
        sb.push(Rp(`            // クラス名称`));
        sb.push(Rp(`            String facadeClassName = "jp.co.lixil.lone.kxhub.facade.batchfacade.StockTransportRequisitionDeliveryIndicationReceivePDPFacade";`));
        sb.push(Rp(`            // メソッド名称`));
        sb.push(Rp(`            String facadeMethodName = "execute";`));
        sb.push(Rp(``));
        sb.push(Rp(`            // Facadeクラスより、インスタンス化する`));
        sb.push(Rp(`            Class<?> facadeClass = Class.forName(facadeClassName);`));
        sb.push(Rp(`            Object facadeClassInstance = facadeClass.newInstance();`));
        sb.push(Rp(`            // 初期化メソッド`));
        sb.push(Rp(`            java.lang.reflect.Method initMethod = facadeClass.getSuperclass().getDeclaredMethod(initMethodName, new Class[] { Map.class });`));
        sb.push(Rp(`            // 業務メソッド`));
        sb.push(Rp(`            java.lang.reflect.Method facadeMethod = facadeClass.getDeclaredMethod(facadeMethodName, new Class[] { Map.class });`));
        sb.push(Rp(``));
        sb.push(Rp(`            // $$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$`));
        sb.push(Rp(`            Map<String, Object> applParams = new HashMap<String, Object>();`));
        sb.push(Rp(`            // 連携元システム`));
        sb.push(Rp(`            applParams.put("fromCooperationSystem", "kxhub");`));
        sb.push(Rp(`            // ファイル種別コード`));
        sb.push(Rp(`            applParams.put("fileClassificationCode", fileClassificationCode);`));
        sb.push(Rp(`            // ファイルシリアルNO`));
        sb.push(Rp(`            applParams.put("fileSerialNumber", 1);`));
        sb.push(Rp(`            // トリガーシリアルNO`));
        sb.push(Rp(`            applParams.put("triggerSerialNumber", 1);`));
        sb.push(Rp(`            // 入出力履歴NO 旧 (ファイル種別コード＋日時（yyMMddHHmmssSSS）＋Random(1桁))`));
        sb.push(Rp(`            applParams.put("inputAndOutputHistoryNOOld", "");`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 入出力履歴NO 新 (ファイル種別コード＋日時（yyMMddHHmmssSSS）＋Random(1桁))`));
        sb.push(Rp(`            Calendar cal = UtilDate.getCurrentCalendar();`));
        sb.push(Rp(`            String sysDateAndTime = UtilDate.getYYYYMMDDHHMMssSSS(cal).substring(2);`));
        sb.push(Rp(`            String inputAndOutputHistoryNONew = (new StringBuffer(fileClassificationCode)).append(sysDateAndTime).append("1").toString();`));
        sb.push(Rp(`            applParams.put("inputAndOutputHistoryNONew", inputAndOutputHistoryNONew);`));
        sb.push(Rp(``));
        sb.push(Rp(`            if (ValueCheck.checkEmpty(dataFileFullPath)) {`));
        sb.push(Rp(`                while (true) {`));
        sb.push(Rp(`                    JFileChooser chooser = new JFileChooser();`));
        sb.push(Rp(`                    chooser.setFileSelectionMode(JFileChooser.FILES_ONLY);`));
        sb.push(Rp(`                    int status = chooser.showOpenDialog(null);`));
        sb.push(Rp(`                    if (JFileChooser.APPROVE_OPTION == status) {`));
        sb.push(Rp(`                        dataFileFullPath = chooser.getSelectedFile().getAbsolutePath();`));
        sb.push(Rp(`                        break;`));
        sb.push(Rp(`                    }`));
        sb.push(Rp(`                    JOptionPane.showMessageDialog(null, "ファイルを指定してください。", "Error", JOptionPane.ERROR_MESSAGE);`));
        sb.push(Rp(`                }`));
        sb.push(Rp(`            }`));
        sb.push(Rp(``));
        sb.push(Rp(`            {`));
        sb.push(Rp(`                File in = new File(dataFileFullPath);`));
        sb.push(Rp(`                BufferedReader br = new BufferedReader(new InputStreamReader(new FileInputStream(in), "UTF8"));`));
        sb.push(Rp(``));
        sb.push(Rp(`                String dataRecord = "";`));
        sb.push(Rp(`                int dataCnt = 0;`));
        sb.push(Rp(`                while ((dataRecord = br.readLine()) != null) {`));
        sb.push(Rp(`                    if ("".equals(dataRecord.trim())) {`));
        sb.push(Rp(`                        continue;`));
        sb.push(Rp(`                    }`));
        sb.push(Rp(``));
        sb.push(Rp(`                    // データカウンター`));
        sb.push(Rp(`                    ++dataCnt;`));
        sb.push(Rp(``));
        sb.push(Rp(`                    // 明細番号（※トリガー内）`));
        sb.push(Rp(`                    applParams.put("detailNO", dataCnt);`));
        sb.push(Rp(`                    // データレコード`));
        sb.push(Rp(`                    applParams.put("dataRecord", dataRecord);`));
        sb.push(Rp(``));
        sb.push(Rp(`                    {`));
        sb.push(Rp(`                        try {`));
        sb.push(Rp(`                            DecimalFormat tlDecimalFormat = new DecimalFormat("#.######");`));
        sb.push(Rp(``));
        sb.push(Rp(`                            // 開始`));
        sb.push(Rp(`                            long stime = System.nanoTime();`));
        sb.push(Rp(`                            if (Logger.isEnabled(Logger.LogLevel.INFO)) {`));
        sb.push(Rp(`                                BigDecimal sBig = BigDecimal.valueOf(stime);`));
        sb.push(Rp(`                                String timestamp = tlDecimalFormat.format(sBig.divide(NSECOND_TO_MSECOND_DIVIDE, SCALE_CONST, RoundingMode.UP).doubleValue());`));
        sb.push(Rp(`                                Logger.logging(Logger.LogLevel.INFO, "Facade call - START : " + timestamp);`));
        sb.push(Rp(`                            }`));
        sb.push(Rp(``));
        sb.push(Rp(`                            // 初期化メソッドのCall`));
        sb.push(Rp(`                            initMethod.invoke(facadeClassInstance, new Object[] { applParams });`));
        sb.push(Rp(``));
        sb.push(Rp(`                            // 業務処理メソッドのCall`));
        sb.push(Rp(`                            facadeMethod.invoke(facadeClassInstance, new Object[] { applParams });`));
        sb.push(Rp(``));
        sb.push(Rp(`                            // 終了`));
        sb.push(Rp(`                            if (Logger.isEnabled(Logger.LogLevel.INFO)) {`));
        sb.push(Rp(`                                long etime = System.nanoTime();`));
        sb.push(Rp(`                                BigDecimal sBig = BigDecimal.valueOf(stime);`));
        sb.push(Rp(`                                BigDecimal eBig = BigDecimal.valueOf(etime);`));
        sb.push(Rp(`                                BigDecimal resultTime = eBig.subtract(sBig).divide(NSECOND_TO_MSECOND_DIVIDE, SCALE_CONST, RoundingMode.UP);`));
        sb.push(Rp(`                                String estimateTime = resultTime.toString();`));
        sb.push(Rp(`                                String timestamp = tlDecimalFormat.format(eBig.divide(NSECOND_TO_MSECOND_DIVIDE, SCALE_CONST, RoundingMode.UP).doubleValue());`));
        sb.push(Rp(`                                Logger.logging(Logger.LogLevel.INFO, "Facade call -  END :" + timestamp + " - " + estimateTime + "[ms]");`));
        sb.push(Rp(`                            }`));
        sb.push(Rp(``));
        sb.push(Rp(`                        } catch (Exception e) {`));
        sb.push(Rp(`                            // エラー情報をログに出力`));
        sb.push(Rp(`                            Logger.logging(e.getMessage(), e);`));
        sb.push(Rp(`                        }`));
        sb.push(Rp(`                    }`));
        sb.push(Rp(`                }`));
        sb.push(Rp(`                br.close();`));
        sb.push(Rp(`            }`));
        sb.push(Rp(``));
        sb.push(Rp(`            return null;`));
        sb.push(Rp(`        // } catch (ApplicationException ae) {`));
        sb.push(Rp(`        //     throw ae;`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            // 特別のエラーメッセージを出したい場合、メッセージを取得`));
        sb.push(Rp(`            throw ExceptionUtil.createAppException(e.getMessage(), e);`));
        sb.push(Rp(`       } finally {`));
        sb.push(Rp(`       }`));
        sb.push(Rp(`       // @METHODEND@`));
        sb.push(Rp(`    }`));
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