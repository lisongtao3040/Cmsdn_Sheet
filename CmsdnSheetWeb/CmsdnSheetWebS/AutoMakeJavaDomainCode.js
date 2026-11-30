//*****************************************************************************
//**LOAD
//*****************************************************************************
var AceEditorSQL, AceEditorJs;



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

    AceEditorJs = AceEditorInit("code1", "java", "java");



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


    $("#btnRunDomain").click(function () {

        RunDomain();

    });

    function RunDomain() {

        arrTableInfoAndData = WebMethod("WebService_MsSqlserver", "GetTableInfo",
            JSON.stringify({ DbKey: "sapfront_if_cooperation_39", tableName: $("#tblName").val() }));

        arrKmData = WebMethod("AutoMakeJavaCodeServ", "GetEncnInfo",
            JSON.stringify({ DbKey: "sapfront_if_cooperation_39" }));


        arrKmDataByTableName = WebMethod("AutoMakeJavaCodeServ", "GetEncnInfoTable",
            JSON.stringify({ DbKey: "sapfront_if_cooperation_39", tableName: $("#tblName").val() }));


        sb = [];

        sb.push(Rp("/*"));
        sb.push(Rp(" * FileName : {fileName}.java"));
        sb.push(Rp(" */"));
        sb.push(Rp("package jp.co.lixil.salesf.sapf.domain.transaction;"));
        sb.push(Rp(""));
        sb.push(Rp(`import java.sql.ResultSet;`));
        sb.push(Rp(`import java.util.ArrayList;`));
        sb.push(Rp(`import java.util.HashMap;`));
        sb.push(Rp(`import java.util.List;`));
        sb.push(Rp(`import java.util.Map;`));
        sb.push(Rp(``));
        sb.push(Rp(`import jp.co.lixil.lone.ConstValue.DSName;`));
        sb.push(Rp(`import jp.co.lixil.lone.domain.DomainParent;`));
        sb.push(Rp(`import jp.co.lixil.lone.util.CommonUtil;`));
        sb.push(Rp(`import jp.co.lixil.lone.util.ExceptionUtil;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.common.ConstValue;`));
        sb.push(Rp(`import jp.co.lixil.salesf.sapf.common.SapFrontFunctionMap;`));
        sb.push(Rp(`import lminimalism.lexception.ApplicationException;`));
        sb.push(Rp(`import lminimalism.lexception.SystemException;`));
        sb.push(Rp(`import lminimalism.lutil.MessageMgr;`));
        sb.push(Rp(`import lminimalism.lutil.ValueCheck;`));
        sb.push(Rp(`import lminimalism.lutil.ValueConverter;`));


        sb.push(Rp(`/**`));
        sb.push(Rp(` * {kinouName} ドメインクラス`));
        sb.push(Rp(` * `));
        sb.push(Rp(` * @author {userName}`));
        sb.push(Rp(` *`));
        sb.push(Rp(` */`));
        sb.push(Rp(`public class {fileName} extends DomainParent {`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * 【{kinouName}】を登録する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    private static String strBaseCreateSQL = "";`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * 【{kinouName}】をPrimaryKeyで検索する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    private static String strBaseFindByPrimaryKeySQL = "";`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * 【{kinouName}】をPrimaryKeyで更新する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    private static String strBaseUpdateByPKSQL = "";`));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * 【{kinouName}】をPrimaryKeyで削除する`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    private static String strBaseDeleteByPrimaryKeySQL = "";`));
        sb.push(Rp(``));
        //-----------------------------------------------------------------------
        //            sbCreate.append("     ZFIXKZ,");                // 確定種別
        let km1 = [];
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {
            km1.push(
                AppendKmStr(`            sbCreate.append("     `
                    + arrTableInfoAndData[i].ColumnName
                    + (i == arrTableInfoAndData.length - 1 ? "" : ",")
                    + `");`
                )
                + GetMark(arrTableInfoAndData[i].ColumnName));

        }
        //-----------------------------------------------------------------------
        //            sbCreate.append("     ? ,");                                // ZFIXKZ 確定種別
        let km2 = [];
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {
            km2.push(
                AppendKmStr(`            sbCreate.append("     ? `
                    + (i == arrTableInfoAndData.length - 1 ? " " : ",")
                    + `");`
                )
                + GetMark(arrTableInfoAndData[i].ColumnName));
        }

        //INSERT
        sb.push(Rp(``));
        sb.push(Rp(`    static {`));
        sb.push(Rp(`        // 在庫転送依頼出庫指示を登録する`));
        sb.push(Rp(`        {`));
        sb.push(Rp(`            StringBuffer sbCreate = new StringBuffer();`));
        sb.push(Rp(`            sbCreate.append(" INSERT INTO ");`));

        sb.push(Rp(`            sbCreate.append(" dbo.{tblName} ( ");`));
        sb.push(km1.join('\n'));
        sb.push(Rp(`            sbCreate.append(" ) VALUES ( ");`));
        sb.push(km2.join('\n'));
        sb.push(Rp(``));
        sb.push(Rp(`            sbCreate.append(" ) ");`));
        sb.push(Rp(``));
        sb.push(Rp(`            strBaseCreateSQL = sbCreate.toString();`));
        sb.push(Rp(`        }`));



        //****************************************************************** */

        let km3 = [];
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {
            km3.push(
                AppendKmStr(`            sbFindByPK.append("     `
                    + arrTableInfoAndData[i].ColumnName
                    + (i == arrTableInfoAndData.length - 1 ? "" : ",")
                    + `");`
                )
                + GetMark(arrTableInfoAndData[i].ColumnName));

        }

        sb.push(Rp(`        // 【{kinouName}】をPrimaryKeyで検索する`));
        sb.push(Rp(`        {`));
        sb.push(Rp(`            StringBuffer sbFindByPK = new StringBuffer();`));
        sb.push(Rp(`            sbFindByPK.append(" SELECT ");`));
        sb.push(km3.join('\n'));

        sb.push(Rp(``));
        sb.push(Rp(`            sbFindByPK.append(" FROM ");`));
        sb.push(Rp(`            sbFindByPK.append("     dbo.{fileName} ");`));
        sb.push(Rp(``));
        sb.push(Rp(`            sbFindByPK.append(" WHERE ");`));

        let km4 = [];
        let andStr = "     ";
        let kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            if (arrTableInfoAndData[i].IsPrimaryKey) {

                let t = cn(arrTableInfoAndData[i].ColumnName);
                if (t != "") {
                    km4.push("             // " + t);
                }
                km4.push(Rp(`            sbFindByPK.append("     `)
                    + andStr
                    + arrTableInfoAndData[i].ColumnName
                    + " = ? "
                    + `");`);
                if (andStr == "     ") {
                    andStr = " AND ";
                }

            }

        }
        sb.push(km4.join('\n'));
        sb.push(Rp(``));
        sb.push(Rp(`            strBaseFindByPKSQL = sbFindByPK.toString();`));
        sb.push(Rp(`        }`));





        let km6 = [];
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {
            //let t = cn(arrTableInfoAndData[i].ColumnName);
            //if (t != "") {
            //    km6.push("             // " + t);
            //}
            //km6.push(Rp(`            sbUpdateByPK.append("     `)
            //    + arrTableInfoAndData[i].ColumnName
            //    + " = ?"
            //    + (i == arrTableInfoAndData.length - 1 ? "" : ",")
            //    + `");`);


            km6.push(
                AppendKmStr(`            sbUpdateByPK.append("     `
                    + arrTableInfoAndData[i].ColumnName
                    + " = ? "
                    + (i == arrTableInfoAndData.length - 1 ? "" : ",")
                    + `");`
                )
                + GetMark(arrTableInfoAndData[i].ColumnName));

        }

        sb.push(Rp(`        // 【{kinouName}】をPrimaryKeyで更新する`));
        sb.push(Rp(`        {`));
        sb.push(Rp(`            StringBuffer sbUpdateByPK = new StringBuffer();`));
        sb.push(Rp(`            sbUpdateByPK.append(" UPDATE ");`));
        sb.push(Rp(`            sbUpdateByPK.append("     dbo.{tblName} ");`));
        sb.push(Rp(`            sbUpdateByPK.append(" SET ");`));

        sb.push(km6.join('\n'));

        sb.push(Rp(`            sbUpdateByPK.append(" WHERE ");`));

        let km7 = [];
        andStr = "     ";
        kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            if (arrTableInfoAndData[i].IsPrimaryKey) {
                //let t = cn(arrTableInfoAndData[i].ColumnName);
                //if (t != "") {
                //    km7.push("             // " + t);
                //}
                //km7.push(Rp(`            sbUpdateByPK.append("     `)
                //    + andStr
                //    + arrTableInfoAndData[i].ColumnName
                //    + " = ? "
                //    + `");`);
                //if (andStr == "     ") {
                //    andStr = " AND ";
                //}



                km7.push(
                    AppendKmStr(`            sbUpdateByPK.append("     `
                        + andStr
                        + arrTableInfoAndData[i].ColumnName
                        + " = ? "
                         + `");`
                    )
                    + GetMark(arrTableInfoAndData[i].ColumnName));

                if (andStr == "     ") {
                    andStr = " AND ";
                }

            }



        }
        sb.push(km7.join('\n'));
        sb.push(Rp(`            strBaseUpdateByPKSQL = sbUpdateByPK.toString();`));
        sb.push(Rp(`        }`));
        sb.push(Rp(``));




        sb.push(Rp(`        // 【{kinouName}】をPrimaryKeyで削除する`));
        sb.push(Rp(`        {`));
        sb.push(Rp(`            StringBuffer sbDeleteByPK = new StringBuffer();`));
        sb.push(Rp(`            sbDeleteByPK.append(" DELETE FROM ");`));
        sb.push(Rp(`            sbDeleteByPK.append("     dbo.{tblName} ");`));
        sb.push(Rp(`            sbDeleteByPK.append(" WHERE ");`));


        let km8 = [];
        andStr = "     ";
        kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            if (arrTableInfoAndData[i].IsPrimaryKey) {
   
                km8.push(
                    AppendKmStr(`            sbDeleteByPK.append("     `
                        + andStr
                        + arrTableInfoAndData[i].ColumnName
                        + " = ? "
                        + `");`
                    )
                    + GetMark(arrTableInfoAndData[i].ColumnName));

                if (andStr == "     ") {
                    andStr = " AND ";
                }

            }
        }
        sb.push(km8.join('\n'));
        sb.push(Rp(``));
        sb.push(Rp(`            strDeleteByPKSQL = sbDeleteByPK.toString();`));
        sb.push(Rp(`        }`));
        sb.push(Rp(`    }`));









        sb.push(Rp(`    // *********************ここから、メソッドの記述です*********************`));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * {kinouName}を登録する`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @param paramMap`));
        sb.push(Rp(`     *            パラメータMap`));
        sb.push(Rp(`     * @param plantCode`));
        sb.push(Rp(`     *            インスタンス判別用の引数`));
        sb.push(Rp(`     * @return 登録件数`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @throws ApplicationException`));
        sb.push(Rp(`     *             処理異常`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public int create{fileName}(Map<String, Object> paramMap, String plantCode) throws ApplicationException {`));
        sb.push(Rp(`        // 処理を実施する。`));
        sb.push(Rp(`        try {`));
        sb.push(Rp(`            // SQLパラメタを定義`));
        sb.push(Rp(`            List<Object> args = new ArrayList<Object>();`));



        let km9 = [];
        andStr = "     ";
        kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {
            km9.push(
                AppendKmStr(`             args.add(paramMap.get("`
                    + arrTableInfoAndData[i].ColumnName
                    + `"));`
                )
                + GetMark(arrTableInfoAndData[i].ColumnName));

        }
        sb.push(km9.join('\n'));

        sb.push(Rp(`            return super.sqlUpdate(CommonUtil.getDBInstanceName(DSName.SAPFRONT_TX_DB, plantCode), strBaseCreateSQL, args);`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            // メッセージの先頭の文字列が"E"だった場合はそのままThrowする`));
        sb.push(Rp(`            ExceptionUtil.confirmThrow(e);`));
        sb.push(Rp(`            // SL32000007:{kinouName}を登録する際に、システムエラーが発生しました、システム管理者と連絡してください。`));
        sb.push(Rp(`            String msg = MessageMgr.getMessage("SL32000007", "{kinouName}を登録する際に、システムエラーが発生しました、システム管理者と連絡してください。");`));
        sb.push(Rp(`            throw ExceptionUtil.createAppException(msg, e);`));
        sb.push(Rp(`        }`));
        sb.push(Rp(`    }`));




        sb.push(Rp(``));
        sb.push(Rp(``));
        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * {kinouName}をPrimaryKeyで検索する`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @param paramMap`));
        sb.push(Rp(`     *            パラメータMap`));
        sb.push(Rp(`     * @param plantCode`));
        sb.push(Rp(`     *            インスタンス判別用の引数`));
        sb.push(Rp(`     * @return 対象データ`));
        sb.push(Rp(`     * @throws ApplicationException`));
        sb.push(Rp(`     *             処理異常`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public Map<String, Object> findByPrimaryKeyMap(Map<String, Object> paramMap, String plantCode) throws ApplicationException {`));
        sb.push(Rp(`        // 処理を実施する。`));
        sb.push(Rp(`        try {`));
        sb.push(Rp(`            // SQLパラメタを定義`));
        sb.push(Rp(`            List<Object> args = new ArrayList<Object>();`));
        sb.push(Rp(`            // 引数より情報を取得`));
        sb.push(Rp(``));

        //km9.push(
        //    AppendKmStr(`             args.add(paramMap.get("`
        //        + arrTableInfoAndData[i].ColumnName
        //        + `"));`
        //    )
        //    + GetMark(arrTableInfoAndData[i].ColumnName));


        let km11 = [];
        andStr = "     ";
        kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            if (arrTableInfoAndData[i].IsPrimaryKey) {

                //let t = cn(arrTableInfoAndData[i].ColumnName);
                //if (t != "") {
                //    km11.push("             // " + t);
                //}

                //km11.push(Rp(`             args.add(paramMap.get("`)
                //    + arrTableInfoAndData[i].ColumnName
                //    + `"));`);

                km11.push(
                    AppendKmStr(`             args.add(paramMap.get("`
                        + arrTableInfoAndData[i].ColumnName
                        + `"));`
                    )
                    + GetMark(arrTableInfoAndData[i].ColumnName));

            }

        }

        sb.push(Rp(`            //Key`));
        sb.push(km11.join('\n'));







        sb.push(Rp(``));
        sb.push(Rp(`            ResultSet rs = super.sqlQuery(CommonUtil.getDBInstanceName(DSName.APFRONT_IF_COOPERATION_DB, plantCode), strBaseFindByPKSQL, args);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 戻り値Mapを定義`));
        sb.push(Rp(`            // レコードMapを定義`));
        sb.push(Rp(`            Map<String, Object> retMap = new HashMap<String, Object>();`));
        sb.push(Rp(``));
        sb.push(Rp(`            if (rs.next()) {`));
        sb.push(Rp(``));
        sb.push(Rp(`                //Key`));


        let km12 = [];
        //andStr = "     ";
        //kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            if (arrTableInfoAndData[i].IsPrimaryKey) {

                //let t = cn(arrTableInfoAndData[i].ColumnName);
                //if (t != "") {
                //    km12.push("                 // " + t);
                //}

                //km12.push(Rp(`                 retMap.put("`)
                //    + arrTableInfoAndData[i].ColumnName
                //    + `", paramMap.get("` + arrTableInfoAndData[i].ColumnName
                //    + `"));`);

                km12.push(
                    AppendKmStr(`                 retMap.put("`
                        + arrTableInfoAndData[i].ColumnName
                        + `", paramMap.get("` + arrTableInfoAndData[i].ColumnName
                        + `"));`
                    )
                    + GetMark(arrTableInfoAndData[i].ColumnName));

            }

        }
        sb.push(km12.join('\n'));



        sb.push(Rp(`                 //Key以外`));
        //isNumericType

        let km13 = [];
        andStr = "     ";
        kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            if (!arrTableInfoAndData[i].IsPrimaryKey) {
                if (isTextType(arrTableInfoAndData[i].DataType)) {

                    let t = cn(arrTableInfoAndData[i].ColumnName);
                    if (t != "") {
                        km13.push("                 // " + t);
                    }

                    km13.push(Rp(`                 retMap.put("`)
                        + arrTableInfoAndData[i].ColumnName
                        + `", ValueConverter.toString(rs.getString("` + arrTableInfoAndData[i].ColumnName
                        + `")));`);

                    //km13.push(
                    //    AppendKmStr(`                 retMap.put("`
                    //        + arrTableInfoAndData[i].ColumnName
                    //        + `", paramMap.get("` + arrTableInfoAndData[i].ColumnName
                    //        + `", ValueConverter.toString(rs.getString("` + arrTableInfoAndData[i].ColumnName
                    //        + `")));`
                    //    )
                    //    + GetMark(arrTableInfoAndData[i].ColumnName));


                } else if (isNumericType(arrTableInfoAndData[i].DataType)) {

                    let t = cn(arrTableInfoAndData[i].ColumnName);
                    if (t != "") {
                        km13.push("                 // " + t);
                    }

                    km13.push(Rp(`                 retMap.put("`)
                        + arrTableInfoAndData[i].ColumnName
                        + `", ValueConverter.toBigDecimal(rs.getBigDecimal("` + arrTableInfoAndData[i].ColumnName
                        + `")));`);

                    //km13.push(
                    //    AppendKmStr(`                 retMap.put("`
                    //        + arrTableInfoAndData[i].ColumnName
                    //        + `", paramMap.get("` + arrTableInfoAndData[i].ColumnName
                    //        + `", ValueConverter.toBigDecimal(rs.getBigDecimal("` + arrTableInfoAndData[i].ColumnName
                    //        + `")));`
                    //    )
                    //    + GetMark(arrTableInfoAndData[i].ColumnName));


                } else {

                    let t = cn(arrTableInfoAndData[i].ColumnName);
                    if (t != "") {
                        km13.push("                 // " + t);
                    }

                    km13.push(Rp(`                 retMap.put("`)
                        + arrTableInfoAndData[i].ColumnName
                        + `", ValueConverter.toString(rs.XXXXX("` + arrTableInfoAndData[i].ColumnName
                        + `")));`);

                    //km13.push(
                    //    AppendKmStr(`                 retMap.put("`
                    //        + arrTableInfoAndData[i].ColumnName
                    //        + `", paramMap.get("` + arrTableInfoAndData[i].ColumnName
                    //        + `", ValueConverter.toString(rs.XXXXX("` + arrTableInfoAndData[i].ColumnName
                    //        + `")));`
                    //    )
                    //    + GetMark(arrTableInfoAndData[i].ColumnName));

                }
            }

        }
        sb.push(km13.join('\n'));



        sb.push(Rp(``));
        sb.push(Rp(`            }`));
        sb.push(Rp(`            rs.close();`));
        sb.push(Rp(``));
        sb.push(Rp(`            // 戻り値を返す`));
        sb.push(Rp(`            return retMap;`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            // メッセージの先頭の文字列が"E"だった場合はそのままThrowする`));
        sb.push(Rp(`            ExceptionUtil.confirmThrow(e);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // SL32000008:{kinouName}をPrimaryKeyで検索する際に、システムエラーが発生しました、システム管理者と連絡してください。`));
        sb.push(Rp(`            String msg = MessageMgr.getMessage("SL32000008", "{kinouName}をPrimaryKeyで検索する際に、システムエラーが発生しました、システム管理者と連絡してください。");`));
        sb.push(Rp(`            throw ExceptionUtil.createAppException(msg, e);`));
        sb.push(Rp(`        }`));
        sb.push(Rp(`    }`));
        sb.push(Rp(``));

        //isTextType




        sb.push(Rp(`     /** {kinouName}をPrimaryKeyで更新する`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @param paramMap`));
        sb.push(Rp(`     *            パラメータMap`));
        sb.push(Rp(`     * @param plantCode`));
        sb.push(Rp(`     *            インスタンス判別用の引数`));
        sb.push(Rp(`     * @return 登録件数`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @throws ApplicationException`));
        sb.push(Rp(`     *             処理異常`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public int update{fileName}ByPrimaryKey(Map<String, Object> paramMap, String plantCode) throws ApplicationException {`));
        sb.push(Rp(`        // 処理を実施する。`));
        sb.push(Rp(`        try {`));
        sb.push(Rp(`            // SQLパラメタを定義`));
        sb.push(Rp(`            List<Object> args = new ArrayList<Object>();`));
        sb.push(Rp(`            // 引数より情報を取得`));


        let km15 = [];
        andStr = "     ";
        kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            //if (arrTableInfoAndData[i].IsPrimaryKey) {

            let t = cn(arrTableInfoAndData[i].ColumnName);
            if (t != "") {
                km15.push("             // " + t);
            }

            km15.push(Rp(`             args.add(paramMap.get("`)
                + arrTableInfoAndData[i].ColumnName
                + `"));`);

            //}

        }

        sb.push(Rp(`             //Key`));
        sb.push(km15.join('\n'));


        sb.push(Rp(``));
        sb.push(Rp(`            return super.sqlUpdate(CommonUtil.getDBInstanceName(DSName.SAPFRONT_TX_DB, plantCode), strBaseUpdateByPKSQL, args);`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            // メッセージの先頭の文字列が"E"だった場合はそのままThrowする`));
        sb.push(Rp(`            ExceptionUtil.confirmThrow(e);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // SL32000010:{kinouName}をPrimaryKeyで更新する際に、システムエラーが発生しました、システム管理者と連絡してください。`));
        sb.push(Rp(`            String msg = MessageMgr.getMessage("SL32000010", "{kinouName}をPrimaryKeyで更新する際に、システムエラーが発生しました、システム管理者と連絡してください。");`));
        sb.push(Rp(`            throw ExceptionUtil.createAppException(msg, e);`));
        sb.push(Rp(`        }`));
        sb.push(Rp(`    }`));




        sb.push(Rp(`    /**`));
        sb.push(Rp(`     * {kinouName}をPrimaryKeyで削除する`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @param paramMap`));
        sb.push(Rp(`     *            パラメータMap`));
        sb.push(Rp(`     * @param plantCode`));
        sb.push(Rp(`     *            インスタンス判別用の引数`));
        sb.push(Rp(`     * @return 登録件数`));
        sb.push(Rp(`     * `));
        sb.push(Rp(`     * @throws ApplicationException`));
        sb.push(Rp(`     *             処理異常`));
        sb.push(Rp(`     */`));
        sb.push(Rp(`    public int delete{fileName}ByPrimaryKey(Map<String, Object> paramMap, String plantCode) throws ApplicationException {`));
        sb.push(Rp(`        // 処理を実施する。`));
        sb.push(Rp(`        try {`));
        sb.push(Rp(`            // SQLパラメタを定義`));
        sb.push(Rp(`            List<Object> args = new ArrayList<Object>();`));
        sb.push(Rp(`            // 引数より情報を取得`));


        let km16 = [];
        andStr = "     ";
        kamaStr = ",";
        for (let i = 0; i <= arrTableInfoAndData.length - 1; i++) {

            if (arrTableInfoAndData[i].IsPrimaryKey) {

                let t = cn(arrTableInfoAndData[i].ColumnName);
                if (t != "") {
                    km16.push("             // " + t);
                }

                km16.push(Rp(`             args.add(paramMap.get("`)
                    + arrTableInfoAndData[i].ColumnName
                    + `"));`);

                km16.push(
                    AppendKmStr(`             args.add(paramMap.get(""`
                        + arrTableInfoAndData[i].ColumnName
                        + `", paramMap.get("` + arrTableInfoAndData[i].ColumnName
                        + `"));`
                    )
                    + GetMark(arrTableInfoAndData[i].ColumnName));

            }

        }

        sb.push(Rp(`             //Key`));
        sb.push(km16.join('\n'));


        sb.push(Rp(`            return super.sqlUpdate(CommonUtil.getDBInstanceName(DSName.SAPFRONT_TX_DB, plantCode), strDelete{fileName}ByPrimaryKeySQL, args);`));
        sb.push(Rp(`        } catch (Exception e) {`));
        sb.push(Rp(`            // メッセージの先頭の文字列が"E"だった場合はそのままThrowする`));
        sb.push(Rp(`            ExceptionUtil.confirmThrow(e);`));
        sb.push(Rp(``));
        sb.push(Rp(`            // SL32000033:{kinouName}をPrimaryKeyで削除する際に、システムエラーが発生しました、システム管理者と連絡してください。`));
        sb.push(Rp(`            String msg = MessageMgr.getMessage("SL32000033", "{kinouName}をPrimaryKeyで削除する際に、システムエラーが発生しました、システム管理者と連絡してください。");`));
        sb.push(Rp(`            throw ExceptionUtil.createAppException(msg, e);`));
        sb.push(Rp(`        }`));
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