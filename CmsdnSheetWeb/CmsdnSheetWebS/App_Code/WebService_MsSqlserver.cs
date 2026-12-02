using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Web;
using System.Web.Services;

using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using System.Runtime.InteropServices;
using System.Web.UI.WebControls;
using System.Data.SqlClient;
using System.ComponentModel.DataAnnotations;
using System.Drawing.Printing;
using System.Activities.Expressions;
using System.Diagnostics.CodeAnalysis;

/// <summary>
/// WebService_MsSqlserver 的摘要说明
/// </summary>
[WebService(Namespace = "http://tempuri.org/")]
[WebServiceBinding(ConformsTo = WsiProfiles.BasicProfile1_1)]
[System.ComponentModel.ToolboxItem(false)]
// 若要允许使用 ASP.NET AJAX 从脚本中调用此 Web 服务，请取消注释以下行。 
[System.Web.Script.Services.ScriptService]
public class WebService_MsSqlserver : System.Web.Services.WebService
{
    //const string conn = "Data Source=10.160.200.39; Initial Catalog=ACHKDB;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
    //MsSqlserver msServ = new MsSqlserver(conn);

    [WebMethod]
    public static string GetConn(string DbKey = "")
    {
        //return "Data Source=10.160.200.39; Initial Catalog=ZX_CHK;Persist Security Info=True;User ID=sa;Password=lixil@2014;";


        if (DbKey == "ACHKDB_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=ACHKDB;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        else if (DbKey == "ZX_CHK_2SYS_39" || DbKey == "ZX_CHK_2SY" || DbKey == "ZX_CHK_2SYS")
        {
            // ZX_CHK_2SY / ZX_CHK_2SYS = ZX_CHK_2SYS_39 的简写（测试页 CanvasSheetForTable_Menu.html 默认用 ZX_CHK_2SY）
            return "Data Source=10.160.200.39; Initial Catalog=ZX_CHK_2SYS;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        else if (DbKey == "ZX_CHK_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=ZX_CHK;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        else if (DbKey == "ZX_CHK_114")
        {
            return "Data Source=10.160.192.114; Initial Catalog=ZX_CHK;Persist Security Info=True;User ID=sa;Password=ying+xian_2019;";
        }
        else if (DbKey == "VVLABSLWRKWOYPR")
        {
            return "Data Source=VVLABSLWRKWOYPR; Initial Catalog=ZX_CHK;Persist Security Info=True;User ID=sa;Password=19833130;";
        }
        else if (DbKey == "VVLABSLWRKWOYPR")
        {
            return "Data Source=DESKTOP-5KODNLV; Initial Catalog=ZX_CHK;Persist Security Info=True;User ID=sa;Password=19833130;";
        }
        else if (DbKey == "WIN-20240915IDC")
        {
            return "Data Source=WIN-20240915IDC; Initial Catalog=ZX_CHK;Persist Security Info=True;User ID=sa;Password=19833130;";
        }
        else if (DbKey == "RW_CHK_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=RW_CHK_NEW;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        else if (DbKey == "RW_CHK_114")
        {
            return "Data Source=10.160.192.114; Initial Catalog=RW_CHK_NEW;Persist Security Info=True;User ID=sa;Password=ying+xian_2019;";
        }
        else if (DbKey == "GKL_CHK_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=GKL;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        else if (DbKey == "PZ_CHK_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=PZ_CHK;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        else if (DbKey == "GN_CHK_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=GN_CHK;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        else if (DbKey == "GN_CHK_114")
        {
            return "Data Source=10.160.192.114; Initial Catalog=GN_CHK;Persist Security Info=True;User ID=sa;Password=ying+xian_2019;";
        }
        else if (DbKey == "GKL_CHK_114")
        {
            return "Data Source=10.160.192.114; Initial Catalog=GKL;Persist Security Info=True;User ID=sa;Password=ying+xian_2019;";
        }
        else if (DbKey == "GKL2_CHK_45")
        {
            return "Data Source=100.78.1.45; Initial Catalog=GKL;Persist Security Info=True;User ID=sa;Password=xxp+2104;Packet Size=8192;Max Pool Size=1000;";
        }
        else if (DbKey == "sapfront_if_cooperation_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=sapfront_if_cooperation;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }

        else if (DbKey == "")
        {
            return "Data Source=10.160.200.39; Initial Catalog=ZX_CHK;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        return "";//VVLABSLWRKWOYPR  DESKTOP-5KODNLV WIN-20240915IDC
    }


    [WebMethod]
    public string GetDataBasesName(string DbKey)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable("SELECT name,collation_name FROM sys.databases;", CommandType.Text, null);
        return JsonConvert.SerializeObject(dt);
    }


    [WebMethod]
    public string GetTablesName(string DbKey, string databaseName)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable("SELECT TABLE_NAME,TABLE_CATALOG FROM [" + databaseName + "].INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' and TABLE_CATALOG = '" + databaseName + "'", CommandType.Text, null);
        return JsonConvert.SerializeObject(dt);
    }


    /* 表 / 视图清单（调用页换 DbKey 时刷新“表名”下拉用）。
       与 GetTablesName 的区别：不用调用方告诉库名 —— 库名来自 DbKey 解析出的连接，
       所以前端只要给 DbKey 就行。返回 [{ TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE }]；
       失败返回 "NG: 原因"（前端据此保留原来的下拉，不弹窗、不挡路）。 */
    [WebMethod]
    public string GetTableList(string DbKey)
    {
        string conn = GetConn(DbKey);
        if (string.IsNullOrEmpty(conn))
        {
            return "NG: GetConn 里没有登记 DbKey=" + DbKey;
        }

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE");
        sb.AppendLine("FROM   INFORMATION_SCHEMA.TABLES");
        sb.AppendLine("WHERE  TABLE_TYPE IN ('BASE TABLE', 'VIEW')");
        sb.AppendLine("ORDER  BY TABLE_NAME, TABLE_SCHEMA");

        try
        {
            MsSqlserver msServ = new MsSqlserver(conn);
            DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);
            return JsonConvert.SerializeObject(dt);
        }
        catch (Exception ex)
        {
            return "NG: " + ex.Message;
        }
    }

    /* 把 "表名" / "schema.表名" / "库.schema.表名" 拆成 schema + 表名（首尾的 [ ] 也认）。
       schema 为空 = 调用方没指定。调用页的表清单对非 dbo 表给的就是 "schema.表名"。 */
    private static void SplitTableName(string tableName, out string schema, out string table)
    {
        schema = "";
        table = (tableName == null ? "" : tableName.Trim()).Replace("[", "").Replace("]", "");

        string[] parts = table.Split('.');
        if (parts.Length <= 1)
        {
            table = parts[0].Trim();
        }
        else
        {
            schema = parts[parts.Length - 2].Trim();
            table = parts[parts.Length - 1].Trim();
        }
    }

    /* 表名 → 能安全拼进 FROM / INSERT INTO 的写法：[表名] 或 [schema].[表名]。
       InsRows 用得到（它原来是 "[" + tableName + "]"，带 schema 会变成 [dbo.m_x] 这种废名）。 */
    private static string QuoteTableName(string tableName)
    {
        string schema, table;
        SplitTableName(tableName, out schema, out table);

        string q = "[" + table.Replace("]", "]]") + "]";
        return (schema == "") ? q : "[" + schema.Replace("]", "]]") + "]" + "." + q;
    }

    /* 列信息：表名允许写成 "schema.表名"（调用页的表清单对非 dbo 表就是这么给的）。
       sys.objects 是按 name 匹配的，schema 必须单独当条件 —— 否则同名的另一张表会把它的列
       一起带出来（列重复、取数 SQL 直接拼坏）。 */
    private string GetTableInfoSql(string DbKey, string tableName)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));

        string schemaName, objName;
        SplitTableName(tableName, out schemaName, out objName);

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("SELECT col. NAME                                 AS ColumnName,");
        sb.AppendLine("       col.max_length                            AS DataLength,");
        sb.AppendLine("       col.is_nullable                           AS IsNullable,");
        sb.AppendLine("       t. NAME                                   AS DataType,");
        sb.AppendLine("       ep.value                                  AS Description,");
        sb.AppendLine("       (SELECT TOP 1 ind.is_primary_key");
        sb.AppendLine("        FROM   sys.index_columns ic");
        sb.AppendLine("               LEFT JOIN sys.indexes ind");
        sb.AppendLine("                      ON ic.object_id = ind.object_id");
        sb.AppendLine("                         AND ic.index_id = ind.index_id");
        sb.AppendLine("                         AND ind. NAME LIKE 'PK_%'");
        sb.AppendLine("        WHERE  ic.object_id = obj.object_id");
        sb.AppendLine("               AND ic.column_id = col.column_id) AS IsPrimaryKey");
        sb.AppendLine("FROM   sys.objects obj");
        sb.AppendLine("       INNER JOIN sys.columns col");
        sb.AppendLine("               ON obj.object_id = col.object_id");
        sb.AppendLine("       LEFT JOIN sys.types t");
        sb.AppendLine("              ON t.user_type_id = col.user_type_id");
        sb.AppendLine("       LEFT JOIN sys.extended_properties ep");
        sb.AppendLine("              ON ep.major_id = obj.object_id");
        sb.AppendLine("                 AND ep.minor_id = col.column_id");
        sb.AppendLine("                 AND ep. NAME = 'MS_Description'");
        sb.AppendLine("WHERE  obj. NAME = '" + objName.Replace("'", "''") + "' ");
        if (schemaName != "")
        {
            sb.AppendLine("       AND SCHEMA_NAME(obj.schema_id) = '" + schemaName.Replace("'", "''") + "'");
        }
        return sb.ToString();
    }


    /* 列清单：日期/时间列在这里就转成 'yyyy-mm-dd hh:mi:ss' 字符串（前端按文本显示）。
       列名一律用 [..] 包起来，列名带空格 / 关键字也不会拼坏。 */
    private string GetSelectColsStr(DataTable dtType)
    {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            string cn = dtType.Rows[i]["ColumnName"].ToString();
            string q = "[" + cn.Replace("]", "]]") + "]";
            if (i > 0) sb.AppendLine(",");
            if (IsColType_Datetime(dtType, cn))
            {
                sb.Append("  CONVERT(varchar(100)," + q + ",120) AS " + q);
            }
            else
            {
                sb.Append("  " + q);
            }
        }
        return sb.ToString();
    }

    /* 这一列能不能当“翻页锚点”（keyset 分页的比较键）：
       字符串 / 数字 / 日期可以；bit / text / image 之类不行（转义不可靠或没法比大小）。 */
    private bool IsColKeysetUsable(DataTable dtType, string colName)
    {
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() != colName.ToLower()) continue;
            string tp = dtType.Rows[i]["DataType"].ToString().ToLower();
            string[] ok = { "char", "varchar", "nchar", "nvarchar", "int", "bigint", "smallint", "tinyint",
                            "decimal", "numeric", "money", "smallmoney", "float", "real",
                            "datetime", "datetime2", "smalldatetime", "date", "uniqueidentifier" };
            return ok.Contains(tp);
        }
        return false;
    }

    /* 锚点值 → SQL 字面量。返回 null = 这个值没法安全地拼进 SQL（放弃 keyset，回退页码分页）。 */
    private string GetKeysetValueSql(DataTable dtType, string colName, string v)
    {
        if (v == null) return null;

        if (IsColType_String(dtType, colName))
        {
            return "N'" + v.Replace("'", "''") + "'";
        }
        // 日期列：前端拿到的是 CONVERT(...,120) 出来的 'yyyy-mm-dd hh:mi:ss'，按同格式转回去
        if (IsColType_Datetime(dtType, colName)
            || IsColTypeNamed(dtType, colName, new string[] { "date", "smalldatetime", "datetimeoffset", "time" }))
        {
            return "CONVERT(varchar(100), '" + v.Replace("'", "''") + "', 120)";
        }

        if (v.Length == 0) return null;
        for (int i = 0; i < v.Length; i++)
        {
            char ch = v[i];
            if (!(char.IsDigit(ch) || ch == '-' || ch == '+' || ch == '.')) return null;
        }
        return v;
    }

    private bool IsColTypeNamed(DataTable dtType, string colName, string[] types)
    {
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() != colName.ToLower()) continue;
            return types.Contains(dtType.Rows[i]["DataType"].ToString().ToLower());
        }
        return false;
    }

    /* 取一批数据。两种分页方式：
       ① keyset（游标）分页 —— 有单列锚点时用：
            WHERE 键 > 上一批最后一个键值 ORDER BY 键 ASC 取 TOP(pageSize)
          每批只扫 pageSize 行左右，滚到第 100 万行和滚到第 1 行一样快（键上有索引/主键时）。
       ② 页码分页（回退）—— 没有可用锚点（无主键 / 复合主键 / 按别的列排序）时用：
            ROW_NUMBER() + BETWEEN，行数越深越慢，只保证“能用”。
       dtType 由调用方查一次传进来（以前这里自己还要查 2 次 sys 表，滚动加载每批都重复跑）。 */
    private string GetTableDataSql(DataTable dtType, string tableName, int pageNumber, int pageSize,
                                   string whereStr, string sortStr, string keyCol, string lastKey)
    {
        StringBuilder sb = new StringBuilder();
        string colsStr = GetSelectColsStr(dtType);

        // ---------- ① keyset 分页 ----------
        if (pageSize > 0 && keyCol != null && keyCol.Trim() != "" && IsColKeysetUsable(dtType, keyCol))
        {
            string keyValSql = GetKeysetValueSql(dtType, keyCol, lastKey);
            if (keyValSql != null)
            {
                string qKey = "[" + keyCol.Trim().Replace("]", "]]") + "]";
                bool desc = (sortStr != null && sortStr.ToUpper().IndexOf("DESC") >= 0);

                sb.AppendLine("SELECT TOP (" + pageSize.ToString() + ")");
                sb.AppendLine(colsStr);
                sb.AppendLine("FROM   " + tableName);
                sb.AppendLine("WHERE  " + qKey + " IS NOT NULL");
                sb.AppendLine("  AND  " + qKey + (desc ? " < " : " > ") + keyValSql);
                if (whereStr != null && whereStr.Trim() != "")
                {
                    sb.AppendLine("  AND (" + whereStr + ")");
                }
                sb.AppendLine("ORDER BY " + qKey + (desc ? " DESC" : " ASC"));
                return sb.ToString();
            }
        }

        // ---------- ② 页码分页（回退） ----------
        sb.AppendLine("SELECT * FROM (");
        sb.AppendLine("SELECT ");
        sb.AppendLine("ROW_NUMBER() OVER (ORDER BY ");
        if (sortStr != null && sortStr.Trim() != "")
        {
            sb.AppendLine(sortStr + ",");
        }
        // 没有主键的表（模板表之类）：GetKeysColsStr 返回空串，补一个恒定表达式，
        // 否则拼出来的就是 “ORDER BY )”，整条查询语法错误、页面一片空白。
        string keysStr = GetKeysColsStr(dtType);
        sb.AppendLine(keysStr.Trim() == "" ? "(SELECT NULL)" : keysStr);
        sb.AppendLine(") AS RowNum");
        sb.AppendLine("," + colsStr);
        sb.AppendLine("FROM   " + tableName);

        if (whereStr != null && whereStr != "")
        {
            sb.AppendLine("WHERE   " + whereStr);
        }

        sb.AppendLine(") a ");

        if (pageSize > 0)
        {
            int startRow = (pageNumber - 1) * pageSize + 1;
            int endRow = pageNumber * pageSize;
            sb.AppendLine("WHERE RowNum BETWEEN " + startRow.ToString() + " AND " + endRow.ToString());
        }

        return sb.ToString();
    }


    [WebMethod]
    public string GetTableInfo(string DbKey, string tableName)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);
        return JsonConvert.SerializeObject(dt);
    }


    [WebMethod]
    public string GetEncnInfo(string DbKey)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable("select * from t_encn", CommandType.Text, null);
        return JsonConvert.SerializeObject(dt);
    }
    //[WebMethod]
    //public string GetTableData(string DbKey, string tableName, string keyObj, int pageNumber, int pageSize)
    //{
    //    MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
    //    DataTable dt = msServ.ExecuteDataTable(GetTableDataSql(DbKey, tableName, pageNumber, pageSize), CommandType.Text, null);
    //    return JsonConvert.SerializeObject(dt);
    //}



    /* 筛选条件（List<List<string>>）→ WHERE 片段。
       查数据（GetTableInfoAndData）和按条件删除（DelRowsByWhere）共用这一份，
       保证“删掉的”和“查出来的”是同一批行（列类型 / % 通配 / '' 空值的写法完全一致）。 */
    private string GetWhereStr(DataTable dtType, string DbKey, string tableName, List<List<string>> whereObjs)
    {
        StringBuilder whereSb = new StringBuilder();
        string orStr = "";

        if (whereObjs == null)
        {
            return "";
        }

        foreach (var item in whereObjs)
        {
            if (item == null || item.Count < 2)
            {
                continue;
            }

            string ky = item[0];
            if (ky == null || ky.Trim() == "")
            {
                continue;
            }

            string txt = (item[1] == null ? "" : item[1]).Replace("\r", "").Replace("\n", "");
            string mk = " = ";

            if (txt.Contains("%"))
            {
                mk = " like ";
            }

            // 表名可能带 schema（dbo.m_templete），所以用 EndsWith 判断
            if (tableName != null && tableName.EndsWith("m_templete", StringComparison.OrdinalIgnoreCase)
                && DbKey != null && DbKey.Contains("RW_CHK") && ky == "line_cd")
            {

                whereSb.AppendLine(orStr + ky + mk + "  N'" + txt + "'");

                if (orStr == "") orStr = " And ";
            }
            else if (txt != "")
            {
                if (txt == "''")
                {
                    whereSb.AppendLine(orStr + ky + "=  ''");
                }

                else if (IsColType_Text(dtType, ky))
                {
                    whereSb.AppendLine(orStr + ky + mk + @"CAST([" + txt + "] as nvarchar(800))");
                }
                else if (IsColType_String(dtType, ky))
                {
                    // mk = " like ";
                    if (IsColType_N(dtType, ky))
                    {
                        whereSb.AppendLine(orStr + ky + mk + "  N'" + txt + "'");
                    }
                    else
                    {
                        whereSb.AppendLine(orStr + ky + mk + "  '" + txt + "'");
                    }

                }
                else if (IsColType_Datetime(dtType, ky))
                {
                    whereSb.AppendLine(orStr + "CONVERT(varchar(100)," + ky + ",120)" + mk + "CONVERT(varchar(100),'" + txt + "',120)  ");
                }
                else
                {
                    whereSb.AppendLine(orStr + ky + mk + txt + "");
                }


                if (orStr == "") orStr = " And ";
            }

        }

        return whereSb.ToString();
    }


    [WebMethod]
    public string GetTableInfoAndData(string DbKey, string tableName, int pageNumber, int pageSize, List<List<string>> whereObjs, string sortStr)
    {
        // 老签名保持不变（SheetDemoForTable 等页面还在用），内部走同一份实现
        return GetTableInfoAndDataCore(DbKey, tableName, pageNumber, pageSize, whereObjs, sortStr, "", "", "");
    }

    /* 增强版：多了三个参数，CanvasSheetForTable 用它做“游标分页 + 少算总件数”。
         noCount    = "1" 时不算总件数（滚动加载第 2 批起用；百万行的表每批 count(*) 就是一次全表扫）
         keyCol     = 游标列（单列主键 / 排序键）；空 = 退回页码分页
         lastKeyObj = 上一批最后一行的该列值，JSON 数组 ["值"]（前端回传，服务端转义后拼进 WHERE）
       为什么不直接改老方法签名：老页面只传 6 个参数，ASMX 对“缺参数”的处理依赖默认参数，
       这个风险不值得冒，所以单独开一个方法，前端探测到它存在才用。 */
    [WebMethod]
    public string GetTableInfoAndDataEx(string DbKey, string tableName, int pageNumber, int pageSize,
        List<List<string>> whereObjs, string sortStr, string noCount, string keyCol, string lastKeyObj)
    {
        return GetTableInfoAndDataCore(DbKey, tableName, pageNumber, pageSize, whereObjs, sortStr,
                                       noCount, keyCol, lastKeyObj);
    }

    private string GetTableInfoAndDataCore(string DbKey, string tableName, int pageNumber, int pageSize,
        List<List<string>> whereObjs, string sortStr, string noCount, string keyCol, string lastKeyObj)
    {
        string connText = GetConn(DbKey);
        if (string.IsNullOrEmpty(connText))
        {
            return "NG";
        }
        MsSqlserver msServ = new MsSqlserver(connText);

        // 列信息只查这一次：以前这里 1 次 + GetTableDataSql 内部 2 次 + 拼进 DataSet 再 1 次，
        // 滚动加载时每批都要跑 4 次 sys 查询（百万行表滚动几千次，这个开销很实在）。
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);
        if (dtType == null || dtType.Rows.Count == 0)
        {
            return "NG";
        }

        string whereStr = GetWhereStr(dtType, DbKey, tableName, whereObjs);

        // 游标值：前端回传 JSON 数组（["123"]），这里只取第一个
        string lastKey = "";
        if (lastKeyObj != null && lastKeyObj.Trim() != "")
        {
            try
            {
                List<object> arr = JsonConvert.DeserializeObject<List<object>>(lastKeyObj);
                if (arr != null && arr.Count > 0 && arr[0] != null)
                {
                    lastKey = arr[0].ToString();
                }
            }
            catch
            {
                lastKey = "";
            }
        }

        StringBuilder sbSql = new StringBuilder();
        sbSql.AppendLine(GetTableDataSql(dtType, tableName, pageNumber, pageSize, whereStr, sortStr, keyCol, lastKey));

        if (!(noCount == "1"))
        {
            sbSql.AppendLine("select count(*) as cnt from " + tableName + " "
                + (whereStr != "" ? "where " + whereStr : ""));
        }

        DataSet dsData = msServ.ExecuteDataSet(sbSql.ToString(), CommandType.Text, null);

        // 拼成前端认识的三张表：Table0 = 列信息（直接复用上面查到的，不再重复查 sys 表）
        DataSet ds = new DataSet();
        DataTable dtInfo = dtType.Copy();
        dtInfo.TableName = "Table0";
        ds.Tables.Add(dtInfo);
        for (int i = 0; i <= dsData.Tables.Count - 1; i++)
        {
            DataTable t = dsData.Tables[i].Copy();
            t.TableName = "Table" + (i + 1).ToString();
            ds.Tables.Add(t);
        }
        return JsonConvert.SerializeObject(ds);
    }


    [WebMethod]
    public string DelRowsThisPage(string DbKey, string tableName, List<object> keyObjs)
    {
        RunDelData(DbKey, tableName, keyObjs);
        return "";
    }

    [WebMethod]
    public string DelAllData(string DbKey, string tableName)
    {


        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("DELETE");
        sb.AppendLine("FROM   " + tableName + "");
        sb.AppendLine("WHERE 1=1");
        msServ.ExecuteNonQuery(sb.ToString(), CommandType.Text);

        return "";

    }


    /* 按条件删除：一条 DELETE 干掉“符合当前筛选条件的全部数据”，
       不受页面每批条数 / 滚动加载的影响（DelRowsThisPage 只能删前端已经拿到的那一批）。
       条件用的是和 GetTableInfoAndData 同一个 GetWhereStr —— 屏幕上筛出来什么，就删什么；
       没加载到的行、滚过页的行，只要符合条件一样删掉。
       返回实际删除的行数；没有条件时一行都不删（清空全表请用 DelAllData）。 */
    [WebMethod]
    public string DelRowsByWhere(string DbKey, string tableName, List<List<string>> whereObjs)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);

        string whereStr = GetWhereStr(dtType, DbKey, tableName, whereObjs);
        if (whereStr.Trim() == "")
        {
            // 没有条件 = 整表删除：这里不干，避免点错按钮把表清空
            return "NG: 没有条件";
        }

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("DELETE");
        sb.AppendLine("FROM   " + tableName + "");
        sb.AppendLine("WHERE  " + whereStr);

        int n = msServ.ExecuteNonQuery(sb.ToString(), CommandType.Text);
        return n.ToString();
    }


    [WebMethod]
    public string DelRow(string DbKey, string tableName, object keyObj)
    {
        RunDelData(DbKey, tableName, new List<object> { keyObj });
        return "";
    }


    public string RunDelData(string DbKey, string tableName, List<object> keyObjs)
    {


        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);

        StringBuilder sb = new StringBuilder();
        for (int ii = 0; ii <= keyObjs.Count - 1; ii++)
        {
            object keyObj = keyObjs[ii];

            sb.AppendLine("DELETE");
            sb.AppendLine("FROM   " + tableName + "");
            sb.AppendLine("WHERE 1=1");

            var dict = (IDictionary<string, object>)keyObj;

            foreach (var key in dict.Keys)
            {
                string ky = key.ToString();
                string value = dict[key].ToString();

                string colNameTxt = @"[" + ky + "]";
                if (IsColType_String(dtType, ky))
                {

                    if (IsColType_Text(dtType, ky))
                    {
                        colNameTxt = @"CAST([" + ky + "] as nvarchar(800))";
                    }


                    sb.AppendLine("AND [" + ky + "] = '" + value + "'");
                }
                else if (IsColType_Datetime(dtType, ky))
                {
                    sb.AppendLine("AND [" + ky + "] = '" + value + "'");
                }
                else
                {
                    sb.AppendLine("AND [" + ky + "] = " + value + "");
                }

            }
            //SqlParameter[] sps = null;

            if ((ii > 0 && ii % 50 == 0) || ii == keyObjs.Count - 1)
            {
                msServ.ExecuteNonQuery(sb.ToString(), CommandType.Text);
                sb.Length = 0;
            }


        }
        return "";

    }

    private string[] AutoGetDate = { "ins_date", "upd_date" };
    private string[] AutoUserId = { "ins_user", "upd_user" };

    [WebMethod]
    public string UpdRows(string user_id, string DbKey, string tableName, List<object> updData)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);
        int idx = 0;

        StringBuilder sbDelHeader = new StringBuilder();
        sbDelHeader.AppendLine("DELETE");
        sbDelHeader.AppendLine("FROM   " + tableName + "");
        sbDelHeader.AppendLine("WHERE ");

        StringBuilder sbInsHeader = new StringBuilder();
        sbInsHeader.AppendLine("INSERT INTO " + tableName);



        foreach (var item in updData)
        {
            var dict = ((IDictionary<string, object>)item);
            var keyCols = (IDictionary<string, object>)dict["key"];
            var valueCols = (IDictionary<string, object>)dict["value"];

            StringBuilder sbDelWhere = new StringBuilder();
            StringBuilder sbInsValue = new StringBuilder();

            string orStr = "";

            string andStr = "";

            //if (sbInsValue.Length == 0)
            //{
            //    sbInsValue.AppendLine("SELECT ");
            //}
            //else
            //{
            //    sbInsValue.AppendLine("UNION ALL SELECT ");
            //}
            bool isOnlyIns = false;
            //FOR KEYS
            foreach (var key in keyCols)
            {
                string ky = key.Key.ToString();
                string value;
                if (key.Value == null)
                {
                    value = "";
                }
                else
                {
                    value = key.Value.ToString();
                }

                if (value == "")
                {
                    isOnlyIns = true;
                    break;
                }


                if (IsColType_String(dtType, ky) || IsColType_Datetime(dtType, ky))
                {
                    sbDelWhere.AppendLine(andStr + " [" + ky + "] = '" + value + "'");
                }
                else
                {
                    sbDelWhere.AppendLine(andStr + " [" + ky + "] = " + value + "");
                }

                if (andStr == "")
                {
                    andStr = " AND ";
                }

            }
            sbInsValue.AppendLine("SELECT ");
            foreach (var key in valueCols)
            {


                string ky = key.Key.ToString();
                string value;
                if (key.Value == null)
                {
                    value = "";
                }
                else
                {
                    value = key.Value.ToString().Replace("'", "''");
                }


                if (AutoUserId.Contains(ky))
                {
                    sbInsValue.AppendLine((orStr == "" ? "" : ",") + "'" + user_id + "'");
                }
                else if (AutoGetDate.Contains(ky))
                {
                    sbInsValue.AppendLine((orStr == "" ? "" : ",") + "getdate()");
                }
                else if (IsColType_String(dtType, ky) || IsColType_Datetime(dtType, ky))
                {

                    sbInsValue.AppendLine((orStr == "" ? "" : ",") + "'" + value + "'");
                }
                else
                {
                    sbInsValue.AppendLine((orStr == "" ? "" : ",") + "'" + value + "'");
                }

                if (orStr == "") orStr = " OR ";

            }

            if (idx % 100 == 0 || idx == updData.Count)
            {
                string sql;
                if (isOnlyIns)
                {
                    sql = sbInsHeader.ToString() + "\n" + sbInsValue.ToString();
                }
                else
                {
                    sql = sbDelHeader.ToString() + "\n" + sbDelWhere.ToString()
                             + "\n" + sbInsHeader.ToString() + "\n" + sbInsValue.ToString();
                }

                msServ.ExecuteNonQuery(sql.ToString(), CommandType.Text, null);

                sbDelWhere.Length = 0;
                sbInsValue.Length = 0;
                orStr = "";
                //run Sql
            }

        }

        return "OK";

    }

    /* ------------------------------------------------------------------
     * InsRows —— 新增行插入（【追加100空白行】/ 粘贴多出来的行，保存时用）
     *   insData: [{ 列名: 值, ... }, ...]  —— 直接“列名→值”，不像 UpdRows 需要 key/value 包装
     *   为什么不复用 UpdRows 的 INSERT 分支（它的 key 全空时也会 INSERT）：
     *     · 那套是把整行按“位置”拼进 INSERT INTO t SELECT ...，依赖列顺序；
     *     · 空值一律拼 ''，往 datetime / int 列塞 '' 直接转换失败；
     *     · identity / computed / rowversion 列会被一起写进去，必然报错。
     *   这里改成：显式列名 + 参数化、空值写 NULL、自动列（ins_user/upd_user/ins_date/upd_date）
     *   与 UpdRows 同样处理、identity/computed/rowversion 跳过、整批一个事务（失败全回滚）。
     *   返回 "OK" 或 "NG: 原因"（前端直接把原因弹给用户）。
     * ------------------------------------------------------------------ */
    [WebMethod]
    public string InsRows(string user_id, string DbKey, string tableName, List<object> insData)
    {
        if (string.IsNullOrEmpty(tableName))
        {
            return "NG: tableName 不能为空";
        }
        if (insData == null || insData.Count == 0)
        {
            return "OK";
        }

        string connText = GetConn(DbKey);
        if (string.IsNullOrEmpty(connText))
        {
            return "NG: DbKey[" + DbKey + "] 没有登录连接串";
        }

        MsSqlserver msServ = new MsSqlserver(connText);
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);
        if (dtType == null || dtType.Rows.Count == 0)
        {
            return "NG: 取不到表 " + tableName + " 的列信息（表名 / DbKey 是否正确？）";
        }

        // identity / computed / rowversion：值由 DB 生成，前端传什么都不写
        HashSet<string> skipCols = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        try
        {
            string schemaForCols, objForCols;
            SplitTableName(tableName, out schemaForCols, out objForCols);

            DataTable dtExtra = msServ.ExecuteDataTable(
                "SELECT c.name AS ColumnName, c.is_identity AS IsIdentity, c.is_computed AS IsComputed, ty.name AS DataType "
                + "FROM sys.columns c "
                + "INNER JOIN sys.objects o ON c.object_id = o.object_id "
                + "INNER JOIN sys.types ty ON c.user_type_id = ty.user_type_id "
                + "WHERE o.name = '" + objForCols.Replace("'", "''") + "'"
                + (schemaForCols != "" ? " AND SCHEMA_NAME(o.schema_id) = '" + schemaForCols.Replace("'", "''") + "'" : ""),
                CommandType.Text, null);

            for (int i = 0; i <= dtExtra.Rows.Count - 1; i++)
            {
                string cn = dtExtra.Rows[i]["ColumnName"].ToString();
                string tp = dtExtra.Rows[i]["DataType"].ToString().ToLower();
                string idn = dtExtra.Rows[i]["IsIdentity"].ToString().ToLower();
                string cmp = dtExtra.Rows[i]["IsComputed"].ToString().ToLower();

                if (idn == "1" || idn == "true" || cmp == "1" || cmp == "true"
                    || tp == "timestamp" || tp == "rowversion")
                {
                    skipCols.Add(cn);
                }
            }
        }
        catch (Exception exExtra)
        {
            MsSqlserver.WriteLog("InsRows 取列属性失败：" + exExtra.Message + "\r\n表=" + tableName);
        }

        string sqlTable = QuoteTableName(tableName);
        int done = 0;

        using (SqlConnection conn = new SqlConnection(connText))
        {
            conn.Open();
            using (SqlTransaction tran = conn.BeginTransaction())
            {
                try
                {
                    for (int ii = 0; ii <= insData.Count - 1; ii++)
                    {
                        var dict = (IDictionary<string, object>)insData[ii];

                        List<string> colNames = new List<string>();
                        List<string> valExprs = new List<string>();
                        List<SqlParameter> pars = new List<SqlParameter>();

                        foreach (var kv in dict)
                        {
                            string colName = kv.Key == null ? "" : kv.Key.ToString();
                            if (colName == "") continue;
                            if (skipCols.Contains(colName)) continue;          // identity / computed / rowversion
                            if (!InsRowsColExists(dtType, colName)) continue;  // 前端多传的列直接忽略

                            string val = kv.Value == null ? "" : kv.Value.ToString();
                            colNames.Add("[" + colName + "]");

                            if (AutoUserId.Contains(colName))
                            {
                                // 与 UpdRows 一致：ins_user / upd_user 一律写当前登录者
                                string pn = "@p" + pars.Count;
                                pars.Add(new SqlParameter(pn, (object)(user_id == null ? "" : user_id)));
                                valExprs.Add(pn);
                            }
                            else if (AutoGetDate.Contains(colName))
                            {
                                // 与 UpdRows 一致：ins_date / upd_date 由 DB 取当前时间
                                valExprs.Add("getdate()");
                            }
                            else if (val == "")
                            {
                                // 空值：字符串列且 NOT NULL 时写 ''（免得只因为一个空串就被约束拦下），其它一律 NULL
                                object pv = (IsColType_String(dtType, colName) && !InsRowsColNullable(dtType, colName))
                                    ? (object)"" : DBNull.Value;
                                string pn = "@p" + pars.Count;
                                pars.Add(new SqlParameter(pn, pv));
                                valExprs.Add(pn);
                            }
                            else
                            {
                                object pv = val;
                                string low = val.ToLower();
                                if (IsColType_Datetime(dtType, colName))
                                {
                                    DateTime dtv;
                                    if (DateTime.TryParse(val, out dtv)) pv = dtv;
                                }
                                else if ((low == "true" || low == "false") && InsRowsColIsBit(dtType, colName))
                                {
                                    // 前端粘贴 / 编辑时 bit 列允许 true / false（validateValue 的口径），DB 只认 1 / 0
                                    pv = (low == "true") ? 1 : 0;
                                }
                                string pn = "@p" + pars.Count;
                                pars.Add(new SqlParameter(pn, pv));
                                valExprs.Add(pn);
                            }
                        }

                        string sql = colNames.Count == 0
                            ? "INSERT INTO " + sqlTable + " DEFAULT VALUES"
                            : "INSERT INTO " + sqlTable + " (" + string.Join(",", colNames.ToArray())
                                + ") VALUES (" + string.Join(",", valExprs.ToArray()) + ")";

                        using (SqlCommand cmd = new SqlCommand(sql, conn, tran))
                        {
                            if (pars.Count > 0) cmd.Parameters.AddRange(pars.ToArray());
                            cmd.ExecuteNonQuery();
                        }
                        done++;
                    }

                    tran.Commit();
                }
                catch (Exception ex)
                {
                    try { tran.Rollback(); } catch { }
                    return "NG: 第 " + (done + 1) + " 行写入失败：" + ex.Message;
                }
            }
        }

        return "OK";
    }

    bool InsRowsColExists(DataTable dtType, string colName)
    {
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() == colName.ToLower())
            {
                return true;
            }
        }
        return false;
    }

    bool InsRowsColIsBit(DataTable dtType, string colName)
    {
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() == colName.ToLower())
            {
                return dtType.Rows[i]["DataType"].ToString().ToLower() == "bit";
            }
        }
        return false;
    }

    bool InsRowsColNullable(DataTable dtType, string colName)
    {
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() == colName.ToLower())
            {
                object v = dtType.Rows[i]["IsNullable"];
                if (v == null || v == DBNull.Value) return true;
                string s = v.ToString().ToLower();
                return s == "1" || s == "true";
            }
        }
        return true;
    }


    //bool IsKey(DataTable dtType, string colName)
    //{

    //}


    bool IsColType_String(DataTable dtType, string colName)
    {
        string[] textTypes = { "char", "varchar", "nchar", "nvarchar", "text", "ntext", "xml" };

        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() == colName.ToLower())
            {
                if (textTypes.Contains(dtType.Rows[i]["DataType"].ToString().ToLower()))
                {
                    return true;
                }
                //if(dtType.Rows[i]["ColumnName"].ToString().ToLower().Contains("text"))
            }
        }
        return false;
    }

    bool IsColType_Text(DataTable dtType, string colName)
    {
        string[] textTypes = { "text", "text", "ntext" };

        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() == colName.ToLower())
            {
                if (textTypes.Contains(dtType.Rows[i]["DataType"].ToString().ToLower()))
                {
                    return true;
                }
                //if(dtType.Rows[i]["ColumnName"].ToString().ToLower().Contains("text"))
            }
        }
        return false;
    }

    bool IsColType_N(DataTable dtType, string colName)
    {
        string[] textTypes = { "nchar", "nvarchar", "ntext" };

        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() == colName.ToLower())
            {
                if (textTypes.Contains(dtType.Rows[i]["DataType"].ToString().ToLower()))
                {
                    return true;
                }
                //if(dtType.Rows[i]["ColumnName"].ToString().ToLower().Contains("text"))
            }
        }
        return false;
    }

    bool IsColType_Datetime(DataTable dtType, string colName)
    {
        string[] textTypes = { "datetime", "datetime2" };

        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["ColumnName"].ToString().ToLower() == colName.ToLower())
            {
                if (textTypes.Contains(dtType.Rows[i]["DataType"].ToString().ToLower()))
                {
                    return true;
                }
                //if(dtType.Rows[i]["ColumnName"].ToString().ToLower().Contains("text"))
            }
        }
        return false;
    }

    string GetKeysColsStr(DataTable dtType)
    {

        List<string> keys = new List<string>();
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (dtType.Rows[i]["IsPrimaryKey"] != DBNull.Value &&
                (dtType.Rows[i]["IsPrimaryKey"].ToString() == "1"
                || dtType.Rows[i]["IsPrimaryKey"].ToString() == "True")
                )
            {
                keys.Add(dtType.Rows[i]["ColumnName"].ToString());
            }
        }
        return string.Join(",", keys);
    }

    //特寸型番取得
    Dictionary<string, string> TeCunXingfanDic = new Dictionary<string, string>();

    List<string> listNoChange = new List<string>();//不进行改板运算的纸箱

    const int toleranceMin = -5;
    const int toleranceMax = 10;

    //特寸型番取得
    private void GetTeCunXingfanDic()
    {
        TeCunXingfanDic.Add("WDDDCHCZKMGAAAXX", "");
        TeCunXingfanDic.Add("WDDDCHCZKW3AAAXX", "");
        TeCunXingfanDic.Add("WDDDCHCZKW3ACAXL", "");
        TeCunXingfanDic.Add("WDDDCHCZKW3ACAXR", "");
        TeCunXingfanDic.Add("WDDDCHCZNW3AABA", "");
        TeCunXingfanDic.Add("WDDDCHFZLW3AABHL", "");
        TeCunXingfanDic.Add("WDDDCHFZLW3AABHR", "");
        TeCunXingfanDic.Add("WDDDCHFZLW3AABXZ", "");
        TeCunXingfanDic.Add("WDDDCHFZRMAAABXX", "");
        TeCunXingfanDic.Add("WDDDCHFZUW3AABHL", "");
        TeCunXingfanDic.Add("WDDDCHFZUW3AABHR", "");
        TeCunXingfanDic.Add("WDDDCHFZUW3AABXZ", "");
        TeCunXingfanDic.Add("WDDDDLCZKT2A", "");
        TeCunXingfanDic.Add("WDDDDLCZKT2BL", "");
        TeCunXingfanDic.Add("WDDDDLCZKT2BR", "");
        TeCunXingfanDic.Add("WDDDDLCZKW4A", "");
        TeCunXingfanDic.Add("WDDDDLCZKW4BL", "");
        TeCunXingfanDic.Add("WDDDDLCZKW4BR", "");
        TeCunXingfanDic.Add("WDDDDLJZDW31AAYL", "");
        TeCunXingfanDic.Add("WDDDDLJZDW32AAYL", "");
        TeCunXingfanDic.Add("WDDDDLJZLW1AAL", "");
        TeCunXingfanDic.Add("WDDDDLJZQW31AAYL", "");
        TeCunXingfanDic.Add("WDDDDLJZQW32AAYL", "");
        TeCunXingfanDic.Add("WDDDDLJZRMKBAA", "");
        TeCunXingfanDic.Add("WDDDDLJZRW1CB", "");
        TeCunXingfanDic.Add("WDDDDLJZRW1DBL", "");
        TeCunXingfanDic.Add("WDDDDLJZRW1DBR", "");
        TeCunXingfanDic.Add("WDDDDLJZSW1AAL", "");
        TeCunXingfanDic.Add("WDDDDLJZSW1AAR", "");
        TeCunXingfanDic.Add("WDDDDLJZUW1AA", "");
        TeCunXingfanDic.Add("WDDDDLJZC4FAAAA", "");
        TeCunXingfanDic.Add("WDDDDLJZDM3FAABA", "");
        TeCunXingfanDic.Add("WDDDDLJZDM4FAAAA", "");
        TeCunXingfanDic.Add("WDDDDLJZDM4FAABA", "");
        TeCunXingfanDic.Add("WDDDDLJZLMFAABYB", "");
        TeCunXingfanDic.Add("WDDDDL6ZDM3MAAB", "");
        TeCunXingfanDic.Add("WDDDDL6ZLMMAAB", "");
        TeCunXingfanDic.Add("WDDDCHAZCMFAAAXX", "");
        TeCunXingfanDic.Add("WDDDCHAZCMFAABXX", "");
        TeCunXingfanDic.Add("WDDDCHAZDMFAAAXX", "");
        TeCunXingfanDic.Add("WDDDCHAZQMFAAAXX", "");
        TeCunXingfanDic.Add("WDDDCHAZQMFAABXX", "");
        TeCunXingfanDic.Add("WDDDCHCZNMYCAAXX", "");
        TeCunXingfanDic.Add("WDDDCHCZNMYCABXX", "");
        TeCunXingfanDic.Add("WDDDCHFZLMAAABXX", "");
        TeCunXingfanDic.Add("WDDDDLJZLMFAABYA", "");
        TeCunXingfanDic.Add("WDDDCHHZAMAAAA", "");
        TeCunXingfanDic.Add("WDDDCHHZAMAAAB", "");
        TeCunXingfanDic.Add("WDDDCHHZDMAAAA", "");
        TeCunXingfanDic.Add("WDDDCHHZDMAAAB", "");
        TeCunXingfanDic.Add("WDDDCHHZFMAAAA", "");
        TeCunXingfanDic.Add("WDDDCHHZFMAAAB", "");
        TeCunXingfanDic.Add("WDDDCHLZUMKKAA", "");
        TeCunXingfanDic.Add("WDDDCHLZUMKKAB", "");
        TeCunXingfanDic.Add("WDDDCHLZDW1BAA", "");
        TeCunXingfanDic.Add("WDDDCHLZDW1BAB", "");
        TeCunXingfanDic.Add("WDDDCHLZDW2BAA", "");
        TeCunXingfanDic.Add("WDDDCHLZDW2BAB", "");
        TeCunXingfanDic.Add("WDDDCHLZUW3BAB", "");
        TeCunXingfanDic.Add("WDDDCHMZYUU3BB", "");
        TeCunXingfanDic.Add("WDDDCHHZAW5AAA", "");
        TeCunXingfanDic.Add("WDDDCHHZAW5AABL", "");
        TeCunXingfanDic.Add("WDDDCHHZAW5AABR", "");
        TeCunXingfanDic.Add("WDDDCHHZBW5AAAL", "");
        TeCunXingfanDic.Add("WDDDCHHZBW5AAAR", "");
        TeCunXingfanDic.Add("WDDDCHHZBW6AAAL", "");
        TeCunXingfanDic.Add("WDDDCHHZBW6AAAR", "");
        TeCunXingfanDic.Add("WDDDCHHZWW7AAX", "");
        TeCunXingfanDic.Add("WDDDCHHZAW5NAA", "");
        TeCunXingfanDic.Add("WDDDCHHZAW5NABL", "");
        TeCunXingfanDic.Add("WDDDCHHZAW5NABR", "");
        TeCunXingfanDic.Add("WDDDCHHZBW5NABL", "");
        TeCunXingfanDic.Add("WDDDCHHZBW5NABR", "");
        TeCunXingfanDic.Add("WDDDCHAZRMFAABXX", "");
        TeCunXingfanDic.Add("WDDDCHAZZW3AAAXL", "");
        TeCunXingfanDic.Add("WDDDCHAZZW3AAAXR", "");
        TeCunXingfanDic.Add("WDDDCHAZZH6EABXL", "");
        TeCunXingfanDic.Add("WDDDCHAZZH6EABXR", "");
        TeCunXingfanDic.Add("WDDDCHAZZH1EABXL", "");
        TeCunXingfanDic.Add("WDDDCHAZZH1EABXR", "");
        TeCunXingfanDic.Add("WDDDCHAZZH5EABXL", "");
        TeCunXingfanDic.Add("WDDDCHAZZH5EABXR", "");
        TeCunXingfanDic.Add("WDDDCHAZRH7EBBXL", "");
        TeCunXingfanDic.Add("WDDDCHAZRH7EBBXR", "");
        TeCunXingfanDic.Add("WDDDCHAZXW3AACXL", "");
        TeCunXingfanDic.Add("WDDDCHAZXW3AACXR", "");
        TeCunXingfanDic.Add("WDDDCHAZYW3AACXL", "");
        TeCunXingfanDic.Add("WDDDCHAZYW3AACXR", "");
        TeCunXingfanDic.Add("WDDDCHAZDH3CACXL", "");
        TeCunXingfanDic.Add("WDDDCHAZDW1AACXL", "");
        TeCunXingfanDic.Add("WDDDCHAZDW1AACXR", "");
        TeCunXingfanDic.Add("WDDDCHAZDW2AACXL", "");
        TeCunXingfanDic.Add("WDDDCHAZDW2AACXR", "");
        TeCunXingfanDic.Add("WDDDCHAZGW1AABXT", "");
        TeCunXingfanDic.Add("WDDDCHAZXMFKACYA", "");
        TeCunXingfanDic.Add("WDDDCHAZDMFAACXD", "");
    }

    private bool ConDecimal(object ob, out decimal d)
    {
        d = 0;
        try
        {
            if (ob == null)
                return true;
            else if (string.IsNullOrEmpty(ob.ToString().Trim()))
                return true;
            else
            { d = Convert.ToDecimal(ob.ToString().Trim()); return true; }
        }
        catch
        {
            return false;
        }
    }

    private bool ConIntl(object ob, out int i)
    {
        i = 0;
        try
        {
            if (ob == null)
                return true;
            else if (string.IsNullOrEmpty(ob.ToString().Trim()))
                return true;
            else
            {
                i = Convert.ToInt16(ob.ToString().Trim());
                return true;
            }
        }
        catch
        {
            return false;
        }
    }

    private int _getCanProductAmount(DataRow zb, DataRow pl)
    {
        int wA = 0;
        int lA = 0;

        decimal zb_w = Convert.ToDecimal(zb["W"]);
        decimal zb_l = Convert.ToDecimal(zb["L"]);

        decimal pl_q_w = Convert.ToDecimal(pl["q_w"]);
        decimal pl_q_l = Convert.ToDecimal(pl["q_l"]);

        wA = (int)Math.Floor(zb_w / (pl_q_w + toleranceMin));
        lA = (int)Math.Floor(zb_l / (pl_q_l + toleranceMin));

        if (wA <= lA)
            return wA;
        else
            return lA;
    }

    private bool _conditionCheck(string caCondition, ref DataTable planDt, int i)
    {

        string dw = planDt.Rows[i]["dw"].ToString();
        string dh = planDt.Rows[i]["dh"].ToString();
        string h = planDt.Rows[i]["h"].ToString();
        string w = planDt.Rows[i]["w"].ToString();
        string l = planDt.Rows[i]["l"].ToString();

        //{DW}+22   {DH}+120
        string formula = caCondition.Replace("DW", dw.ToString());
        formula = formula.Replace("DH", dh.ToString());
        formula = formula.Replace("h", h.ToString());
        formula = formula.Replace("w", w.ToString());
        formula = formula.Replace("l", l.ToString());

        formula = formula.Replace(" ", "");
        //formula = caFormula.Replace("{DW}", dw.ToString());
        //if(1900 >= 1800 && 1900 <= 2023)
        //{

        //}
        //formula = "724+202<1860";
        object result = new DataTable().Compute(formula, "");

        return (bool)result;
    }

    private void _ca(string caFormula, string sizeType, ref DataTable planDt, int i)
    {
        string dw = planDt.Rows[i]["dw"].ToString();
        string dh = planDt.Rows[i]["dh"].ToString();
        string h = planDt.Rows[i]["h"].ToString();
        string w = planDt.Rows[i]["w"].ToString();
        string l = planDt.Rows[i]["l"].ToString();

        string formula = caFormula;

        for (int j = 0; j <= 9; j++)
        {
            formula = formula.Replace(j + "DH", j + "*DH");
            formula = formula.Replace(j + "DW", j + "*DW");
            formula = formula.Replace(j + "h", j + "*h");
            formula = formula.Replace(j + "w", j + "*w");
            formula = formula.Replace(j + "l", j + "*l");
        }

        formula = formula.Replace("DW", dw.ToString());
        formula = formula.Replace("DH", dh.ToString());
        formula = formula.Replace("h", h.ToString());
        formula = formula.Replace("w", w.ToString());
        formula = formula.Replace("l", l.ToString());

        object result = new DataTable().Compute(formula, "");
        decimal re = 0;
        re = decimal.Parse(result + "");
        switch (sizeType)
        {
            case "neiL":
                planDt.Rows[i]["l"] = re;
                break;
            case "neiH":
                planDt.Rows[i]["h"] = re;
                break;
            case "neiW":
                planDt.Rows[i]["w"] = re;
                break;
            case "q_w":
                planDt.Rows[i]["q_w"] = re;
                break;
            case "q_l":
                planDt.Rows[i]["q_l"] = re;
                break;
        }


    }


    public Dictionary<string, int> Getm_pj_everyday_max_suu(string DbKey)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable("SELECT * FROM m_pj_everyday_max_suu;", CommandType.Text, null);

        Dictionary<string, int> dicHbscMaxSuu = new Dictionary<string, int>();
        for (int i = 0; i <= dt.Rows.Count - 1; i++)
        {
            if (dicHbscMaxSuu.ContainsKey(dt.Rows[i]["PJ_NAME"].ToString()))
            {

            }
            else
            {
                dicHbscMaxSuu.Add(dt.Rows[i]["PJ_NAME"].ToString(), Convert.ToInt32(dt.Rows[i]["MAX_SUU_EVERYDAY"].ToString()));
            }
        }


        return dicHbscMaxSuu;
    }

    public bool IsEqPreRow(DataTable planDt, int i, string name)
    {
        if (planDt.Rows[i][name].ToString() == planDt.Rows[i - 1][name].ToString())
        {
            return true;
        }
        return false;
    }






    [WebMethod]
    public string GetPlanHan(string DbKey)
    {
        //特寸型番取得
        GetTeCunXingfanDic();

        //不进行改板计算的纸箱CODE
        listNoChange = HanCalCom.Getm_noChange();


        DataTable M_sizeCaculateDt = HanCalCom.GetM_sizeCaculate();
        DataTable M_zhibanForChange = HanCalCom.GetM_zhibanForChange();



        DataTable planDt = HanCalCom.GetPlanData();
        planDt.Columns.Add("msg");
        planDt.Columns.Add("msgChange");

        for (int i = 0; i < planDt.Rows.Count; i++)
        {
            decimal d = 0;
            int ii = 0;
            bool bl = false;
            bl = ConDecimal(planDt.Rows[i]["dh"], out d);
            if (bl) //&& d != 0)
                planDt.Rows[i]["dh"] = d;
            else
            {
                planDt.Rows[i]["msg"] = "尺寸 {dh} 转换时发生错误，不是数字，或无法转换";
            }

            bl = ConDecimal(planDt.Rows[i]["dw"], out d);
            if (bl) //&& d != 0)
                planDt.Rows[i]["dw"] = d;
            else
            {
                planDt.Rows[i]["msg"] = "尺寸 {dw} 转换时发生错误，不是数字，或无法转换";
            }

            #region 20220302 改板用
            bl = ConIntl(planDt.Rows[i]["suu"], out ii);
            planDt.Rows[i]["suu"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {suu} 转换时发生错误，不是数字，或无法转换";


            bl = ConIntl(planDt.Rows[i]["ding_suu"], out ii);
            planDt.Rows[i]["ding_suu"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {ding_suu} 转换时发生错误，不是数字，或无法转换";

            bl = ConIntl(planDt.Rows[i]["zb_suu"], out ii);
            planDt.Rows[i]["zb_suu"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {zb_suu} 转换时发生错误，不是数字，或无法转换";

            bl = ConIntl(planDt.Rows[i]["t"], out ii);
            planDt.Rows[i]["t"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {t} 转换时发生错误，不是数字，或无法转换";

            #endregion

            if (TeCunXingfanDic.ContainsKey(planDt.Rows[i]["xingfan"].ToString()))
            {

                planDt.Rows[i]["q_l"] = "";
                planDt.Rows[i]["q_w"] = "";
                planDt.Rows[i]["h"] = "";
                planDt.Rows[i]["l"] = "";
                planDt.Rows[i]["w"] = "";

            }

            //_caculate("neiL");
            //_caculate("neiH");
            //_caculate("neiW");
            ///*20210113追加*/
            //_caculate("q_w");
            //_caculate("q_l");



            if (Convert.ToDecimal(planDt.Rows[i]["dh"]) > 0 && Convert.ToDecimal(planDt.Rows[i]["dw"]) > 0)
            {
                DataRow[] rs = M_sizeCaculateDt.Select("sapxingfan='" + planDt.Rows[i]["xingfan"].ToString() + "'");

                DataTable dt = new DataTable();
                //rs.CopyToDataTable(dt);
                //dt.Rows.Add(rs.ToArray());

                if (rs.Length > 0)
                {

                    DataTable resultTable = M_sizeCaculateDt.Clone(); // 克隆结构
                    foreach (DataRow row in rs)
                    {
                        resultTable.ImportRow(row); // 导入行
                    }

                    foreach (string sizeType in ("neiL,neiH,neiW,q_w,q_l").Split(new char[] { ',' }))
                    {

                        DataRow[] rs2 = resultTable.Select("sizeType='" + sizeType + "'");


                        if (rs2.Length == 1)
                        {
                            //caculateCondition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    

                            if (rs2[0]["caculateCondition"] == null || rs2[0]["caculateCondition"].ToString() == "")
                            {
                                _ca(rs2[0]["CaculateFormlua"].ToString(), sizeType, ref planDt, i);
                            }


                        }
                        else
                        {
                            foreach (DataRow row in rs2)
                            {
                                if (row["caculateCondition"] == null || row["caculateCondition"].ToString() == "")
                                {
                                    _ca(row["CaculateFormlua"].ToString(), sizeType, ref planDt, i);
                                    continue;
                                }

                                if (_conditionCheck(row["caculateCondition"].ToString(), ref planDt, i))
                                {
                                    _ca(row["CaculateFormlua"].ToString(), sizeType, ref planDt, i);
                                    continue;
                                }

                            }

                        }



                    }


                    //for (int iii = 0; iii <= rs.Length - 1; iii++)
                    //{
                    //    string formula = rs[iii]["CaculateFormlua"].ToString();
                    //}



                }
                else
                {
                    planDt.Rows[i]["msg"] = "没有找到对应的公式设置";
                }
            }


        }

        // M_zhibanForChange
        for (int i = 0; i < planDt.Rows.Count; i++)
        {

            if (Convert.ToInt32(planDt.Rows[i]["zb_suu"]) < 16 && planDt.Rows[i]["msgChange"].ToString() == "")
            {
                if (listNoChange.Contains(planDt.Rows[i]["xingfan"]))
                {
                    planDt.Rows[i]["msgChange"] = "在设定不改板的范围内，不进行改板计算";
                    continue;
                }

            }

            planDt.Rows[i]["q_l"] = planDt.Rows[i]["q_l2"];
            planDt.Rows[i]["q_w"] = planDt.Rows[i]["q_w2"];

            if (Convert.ToDecimal(planDt.Rows[i]["q_l"]) < 0 || Convert.ToDecimal(planDt.Rows[i]["q_w"]) < 0)
            {
                planDt.Rows[i]["msgChange"] = "q_w 或 q_l 在不可计算范围内，跳过";
            }


            DataRow[] M_zhibanForChangeDrs = M_zhibanForChange.Select("T = " + planDt.Rows[i]["t"]
                + " AND W>=" + (Convert.ToDecimal(planDt.Rows[i]["q_w2"]) + toleranceMin)
                + " AND L>=" + (Convert.ToDecimal(planDt.Rows[i]["q_l2"]) + toleranceMin)
                + "");

            if (M_zhibanForChangeDrs.Length <= 0)
            {
                planDt.Rows[i]["msgChange"] = "没有找到适合的改板数据";
                continue;
            }


            int new_ding_suu = 0;
            int new_zb_suu = 0;
            string new_syouhin_cd = "";
            decimal new_y_l = 0;
            decimal new_y_w = 0;
            decimal remainArea = 9999999999999999;

            foreach (DataRow zb in M_zhibanForChangeDrs)
            {
                //1.1算出每个板可以生产出几张纸箱
                int _new_ding_suu = _getCanProductAmount(zb, planDt.Rows[i]);
                if (_new_ding_suu == 0)
                {
                    int iiiiiii = 0;
                    _new_ding_suu = 1;
                }

                int tmpSuu = Convert.ToInt32(planDt.Rows[i]["suu"].ToString());
                //1.2计算可用几张纸板
                int _new_zb_suu = (int)Math.Ceiling(Convert.ToDecimal(tmpSuu / _new_ding_suu));

                //1.3计算纸板剩余面积 纸板长*宽*使用数量   - 纸箱长*宽*数量
                decimal _remainArea = Convert.ToDecimal(zb["L"]) * Convert.ToDecimal(zb["W"])
                    * _new_zb_suu - Convert.ToDecimal(planDt.Rows[i]["suu"])
                    * (Convert.ToDecimal(planDt.Rows[i]["q_l2"]) + +toleranceMin) * (Convert.ToDecimal(planDt.Rows[i]["q_w2"]) + +toleranceMin);

                //1.4如果剩作面积小于，即此纸板更优
                if (_remainArea < remainArea)
                {
                    remainArea = _remainArea;

                    new_ding_suu = _new_ding_suu;
                    //new_ding_suu = _new_zb_suu;//作为
                    new_zb_suu = _new_zb_suu;
                    new_syouhin_cd = zb["zhibanCD"].ToString();
                    new_y_l = Convert.ToDecimal(zb["L"]);
                    new_y_w = Convert.ToDecimal(zb["W"]);
                }

            }
            if (new_syouhin_cd != "")
            {
                planDt.Rows[i]["msgChange"] = "OK_原 纸板" + planDt.Rows[i]["syouhin_cd"]
                    + " 丁数" + planDt.Rows[i]["ding_suu"] + " 纸板数" + planDt.Rows[i]["zb_suu"] + " ，变更后 纸板" + new_syouhin_cd + " 丁数" + new_ding_suu + " 纸板数" + new_zb_suu + "";
                planDt.Rows[i]["ding_suu"] = new_ding_suu;
                planDt.Rows[i]["zb_suu"] = new_zb_suu;
                planDt.Rows[i]["syouhin_cd"] = new_syouhin_cd;
                planDt.Rows[i]["y_l"] = new_y_l;
                planDt.Rows[i]["y_w"] = new_y_w;
            }
        }

        DataView view = new DataView(planDt);
        view.Sort = "sakusei_date ASC,xingfan ASC,shengchan_pj ASC,line_no ASC,q_w ASC,q_l ASC,h ASC,w ASC,l ASC,y_w ASC,y_l ASC,dh ASC,dw ASC"; // 根据ColumnName升序排序
        planDt = view.ToTable();



        // 记录每个PJ 每日生产数量
        Dictionary<string, int> hbscKindSuu = new Dictionary<string, int>();
        for (int i = 0; i < planDt.Rows.Count; i++)
        {
            string ky = planDt.Rows[i]["shengchan_pj"].ToString() + planDt.Rows[i]["sakusei_date"].ToString();

            if (hbscKindSuu.ContainsKey(ky))
            {
                //hbscKindSuu[ky] = hbscKindSuu[ky] + Convert.ToInt32(planDt.Rows[i]["suu"]);
            }
            else
            {
                //hbscKindSuu.Add(ky, Convert.ToInt32(planDt.Rows[i]["suu"]));

                hbscKindSuu.Add(ky, 0);
            }
        }

        //    Dim oldXingfan As String
        //Dim oldGCKbn As String
        //Dim oldMakeNo As String
        //Dim oldYmd As String
        //Dim oldYmdSC As String
        //Dim xingfan As String

        string oldXingfan = planDt.Rows[0]["xingfan"].ToString();
        string oldGCKbn = planDt.Rows[0]["shengchan_pj"].ToString();
        string oldMakeNo = planDt.Rows[0]["make_no"].ToString();
        string oldYmd = planDt.Rows[0]["sakusei_date"].ToString();



        string oldYmdSC = planDt.Rows[0]["plan_sc_date"].ToString();

        Dictionary<string, int> dicHbscMaxSuu = Getm_pj_everyday_max_suu("");
        Dictionary<string, string> dicYmd = new Dictionary<string, string>();


        //i=1
        //从第二行开始计算
        for (int i = 1; i < planDt.Rows.Count; i++)
        {
            string ky = planDt.Rows[i]["shengchan_pj"].ToString() + planDt.Rows[i]["sakusei_date"].ToString();
            string gcKbn = planDt.Rows[i]["shengchan_pj"].ToString();
            int count = Convert.ToInt32(planDt.Rows[i]["suu"].ToString());
            string ymd = planDt.Rows[i]["sakusei_date"].ToString();
            string xingfan = planDt.Rows[i]["xingfan"].ToString();


            if (gcKbn == "BC" && oldXingfan == xingfan)
            {
                ymd = planDt.Rows[i]["sakusei_date"].ToString();
            }

            if (IsEqPreRow(planDt, i, "sakusei_date")
                && IsEqPreRow(planDt, i, "q_w")
                && IsEqPreRow(planDt, i, "q_l")
                && IsEqPreRow(planDt, i, "h")
                && IsEqPreRow(planDt, i, "w")
                && IsEqPreRow(planDt, i, "l")
                && IsEqPreRow(planDt, i, "line_no")
                && IsEqPreRow(planDt, i, "xingfan")
                && hbscKindSuu[ky] + count < dicHbscMaxSuu[gcKbn]
                )
            {
                hbscKindSuu[ky] = hbscKindSuu[ky] + Convert.ToInt32(planDt.Rows[i]["suu"]);

                planDt.Rows[i - 0]["hbsc"] = oldMakeNo;
                planDt.Rows[i - 0]["plan_sc_date"] = oldYmdSC;
                planDt.Rows[i - 1]["hbsc"] = oldMakeNo;
                planDt.Rows[i - 1]["plan_sc_date"] = oldYmdSC;

            }
            else
            {
                if (oldYmdSC == "") oldYmdSC = oldYmd;

                oldXingfan = planDt.Rows[i]["xingfan"].ToString();
                oldGCKbn = planDt.Rows[i]["shengchan_pj"].ToString();
                oldMakeNo = planDt.Rows[i]["make_no"].ToString();
                oldYmd = planDt.Rows[i]["sakusei_date"].ToString();
                oldYmdSC = planDt.Rows[i]["plan_sc_date"].ToString();

            }

            //没用上
            if (!dicYmd.ContainsKey(planDt.Rows[i]["plan_sc_date"].ToString())) dicYmd.Add(planDt.Rows[i]["plan_sc_date"].ToString(), "");


        }



        string tableName = "m_chk_plan_gnfm_new_kari";
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);

        DataTable cntDt = new DataTable();
        cntDt.Columns.Add(new DataColumn("cnt", typeof(int)));
        DataRow dr = cntDt.NewRow();
        dr["cnt"] = planDt.Rows.Count;
        cntDt.Rows.Add(dr);

        DataSet ds = new DataSet();
        dtType.TableName = "Table0";
        planDt.TableName = "Table1";
        cntDt.TableName = "Table2";

        ds.Tables.Add(dtType);
        ds.Tables.Add(planDt);
        ds.Tables.Add(cntDt);


        msServ.ExecuteNonQuery("TRUNCATE TABLE m_chk_plan_gnfm_new_kari", CommandType.Text);
        System.Data.SqlClient.SqlBulkCopy bCopy = new SqlBulkCopy(GetConn(DbKey));

        bCopy.BulkCopyTimeout = 30;
        bCopy.DestinationTableName = "m_chk_plan_gnfm_new_kari";
        bCopy.WriteToServer(planDt);


        return JsonConvert.SerializeObject(ds);

    }


    [WebMethod]
    public string SetKariToRealPlan(string DbKey, string user_id)
    {

        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        StringBuilder sb = new StringBuilder();
        sb.AppendLine("DELETE FROM m_chk_plan_gnfm_new WHERE make_no in(select make_no from m_chk_plan_gnfm_new_kari)");

        sb.AppendLine("insert into m_chk_plan_gnfm_new select ");
        sb.AppendLine("[make_no]");
        sb.AppendLine(",[shunwei]");
        sb.AppendLine(",[xingfan]");
        sb.AppendLine(",[sakusei_date]");
        sb.AppendLine(",[plan_sc_date]");
        sb.AppendLine(",[suu]");
        sb.AppendLine(",[ding_suu]");
        sb.AppendLine(",[zb_suu]");
        sb.AppendLine(",[hbsc]");
        sb.AppendLine(",[xiangxing]");
        sb.AppendLine(",[q_w]");
        sb.AppendLine(",[q_l]");
        sb.AppendLine(",[syouhin_cd]");
        sb.AppendLine(",[shengchan_pj]");
        sb.AppendLine(",[y_w]");
        sb.AppendLine(",[y_l]");
        sb.AppendLine(",[dh]");
        sb.AppendLine(",[dw]");
        sb.AppendLine(",[h]");
        sb.AppendLine(",[w]");
        sb.AppendLine(",[l]");
        sb.AppendLine(",[line]");
        sb.AppendLine(",[line_no]");
        sb.AppendLine(",[t]");
        sb.AppendLine(",[mark]");
        sb.AppendLine(",'" + user_id + "'");
        sb.AppendLine(",getdate()");
        sb.AppendLine(",'" + user_id + "'");
        sb.AppendLine(",getdate()");
        sb.AppendLine("");

        sb.AppendLine("from m_chk_plan_gnfm_new_kari");

        msServ.ExecuteNonQuery(sb.ToString(), CommandType.Text);
        return "";

    }

}


