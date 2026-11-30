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
        else if (DbKey == "ZX_CHK_2SYS_39")
        {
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

    private string GetTableInfoSql(string DbKey, string tableName)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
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
        sb.AppendLine("WHERE  obj. NAME = '" + tableName + "' ");
        return sb.ToString();
    }


    private string GetTableDataSql(string DbKey, string tableName, int pageNumber, int pageSize, string whereStr, string sortStr)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);

        DataTable dt = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("SELECT * FROM (");
        sb.AppendLine("SELECT ");
        sb.AppendLine("ROW_NUMBER() OVER (ORDER BY ");
        if (sortStr.Trim() != "")
        {
            sb.AppendLine(sortStr + ",");
        }
        sb.AppendLine(GetKeysColsStr(dtType));
        sb.AppendLine(") AS RowNum");
        for (int i = 0; i <= dtType.Rows.Count - 1; i++)
        {
            if (IsColType_Datetime(dtType, dtType.Rows[i]["ColumnName"].ToString()))
            {
                sb.AppendLine(",  CONVERT(varchar(100)," + dtType.Rows[i]["ColumnName"].ToString() + ",120) AS " + dtType.Rows[i]["ColumnName"].ToString());
            }
            else
            {
                sb.AppendLine(",  " + dtType.Rows[i]["ColumnName"].ToString() + "");
            }
            //GetKeysColsStr
        }
        sb.AppendLine("FROM   " + tableName + "");

        if (whereStr != "")
        {
            sb.AppendLine("WHERE   " + whereStr + "");
        }

        sb.AppendLine(") a ");

        if (pageSize > 0)
        {
            int startRow = (pageNumber - 1) * pageSize + 1;
            int endRow = pageNumber * pageSize;
            sb.AppendLine("WHERE RowNum BETWEEN " + startRow.ToString() + " AND " + endRow.ToString());
        }


        // 计算开始和结束行数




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



    [WebMethod]
    public string GetTableInfoAndData(string DbKey, string tableName, int pageNumber, int pageSize, List<List<string>> whereObjs, string sortStr)
    {

        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dtType = msServ.ExecuteDataTable(GetTableInfoSql(DbKey, tableName), CommandType.Text, null);


        StringBuilder whereSb = new StringBuilder();
        string orStr = "";
        foreach (var item in whereObjs)
        {
            string ky = item[0];
            string txt = item[1].Replace("\r", "").Replace("\n", "");
            string mk = " = ";

            if (txt.Contains("%"))
            {
                mk = " like ";
            }

            if (tableName == "m_templete" && DbKey.Contains("RW_CHK") && ky=="line_cd")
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


        DataSet ds = msServ.ExecuteDataSet(GetTableInfoSql(DbKey, tableName)
        + GetTableDataSql(DbKey, tableName, pageNumber, pageSize, whereSb.ToString(), sortStr)
        + "select count(*) as cnt from " + tableName + " " + (whereSb.ToString() != "" ? "where " + whereSb.ToString() : "")
        , CommandType.Text, null);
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


