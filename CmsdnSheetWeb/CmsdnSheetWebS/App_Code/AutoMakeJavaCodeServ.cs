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
/// AutoMakeJavaCodeServ 的摘要说明
/// </summary>
[WebService(Namespace = "http://tempuri.org/")]
[WebServiceBinding(ConformsTo = WsiProfiles.BasicProfile1_1)]
[System.ComponentModel.ToolboxItem(false)]
// 若要允许使用 ASP.NET AJAX 从脚本中调用此 Web 服务，请取消注释以下行。 
[System.Web.Script.Services.ScriptService]
public class AutoMakeJavaCodeServ : System.Web.Services.WebService
{

    public AutoMakeJavaCodeServ()
    {

        //如果使用设计的组件，请取消注释以下行 
        //InitializeComponent(); 
    }

    //const string conn = "Data Source=10.160.200.39; Initial Catalog=ACHKDB;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
    //MsSqlserver msServ = new MsSqlserver(conn);

    [WebMethod]
    public static string GetConn(string DbKey = "")
    {
        if (DbKey == "sapfront_if_cooperation_39")
        {
            return "Data Source=10.160.200.39; Initial Catalog=sapfront_if_cooperation;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        }
        return "";//VVLABSLWRKWOYPR  DESKTOP-5KODNLV WIN-20240915IDC
    }

    [WebMethod]
    public string GetEncnInfo(string DbKey)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable("select * from t_encn", CommandType.Text, null);
        return JsonConvert.SerializeObject(dt);
    }


    [WebMethod]
    public string GetEncnInfoTable(string DbKey, string tableName)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable("select en,cn from t_encn_new where table_nm='" + tableName + "'", CommandType.Text, null);
        return JsonConvert.SerializeObject(dt);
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
        DataTable dt = msServ.ExecuteDataTable("SELECT TABLE_NAME,TABLE_CATALOG FROM [" + databaseName + "].INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' and TABLE_CATALOG = '" + databaseName + "' order by TABLE_NAME", CommandType.Text, null);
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


    //[WebMethod]
    //public string GetEncnInfo(string DbKey)
    //{
    //    MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
    //    DataTable dt = msServ.ExecuteDataTable("select * from t_encn", CommandType.Text, null);
    //    return JsonConvert.SerializeObject(dt);
    //}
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

            if (tableName == "m_templete" && DbKey.Contains("RW_CHK") && ky == "line_cd")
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



    [WebMethod]
    public string RunSql(string DbKey, string sql)
    {
        MsSqlserver msServ = new MsSqlserver(GetConn(DbKey));
        msServ.ExecuteNonQuery(sql.ToString(), CommandType.Text, null);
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







}
