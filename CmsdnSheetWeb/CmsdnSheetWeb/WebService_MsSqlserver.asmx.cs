using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Web;
using System.Web.Services;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
namespace CmsdnSheetWeb
{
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
        const string conn = "Data Source=10.160.200.39; Initial Catalog=ACHKDB;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
        MsSqlserver msServ = new MsSqlserver(conn);

        [WebMethod]
        public string HelloWorld()
        {
            return "Hello World";
        }


        [WebMethod]
        public string GetDataBasesName()
        {
                   DataTable dt = msServ.ExecuteDataTable("SELECT name,collation_name FROM sys.databases;", CommandType.Text, null);
            return JsonConvert.SerializeObject(dt);
        }


        [WebMethod]
        public string GetTablesName(string databaseName)
        {
                 DataTable dt = msServ.ExecuteDataTable("SELECT TABLE_NAME,TABLE_CATALOG FROM ["+ databaseName + "].INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' and TABLE_CATALOG = '" + databaseName + "'", CommandType.Text, null);
            return JsonConvert.SerializeObject(dt);
        }


        [WebMethod]
        public string GetTableInfo(string tableName)
        {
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
            sb.AppendLine($"WHERE  obj. NAME = '{tableName}' ");
            DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);
            return JsonConvert.SerializeObject(dt);
        }
    }
}
