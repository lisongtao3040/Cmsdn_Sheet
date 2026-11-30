using System.Data.SqlClient;
using System.Data;
using System.IO;
using System;


public class MsSqlserver
{

    public string ConnectionText = "";

    public MsSqlserver(string connectionText = "")
    {
        if (connectionText != "")
        {
            ConnectionText = connectionText;
        }
    }

    public int ExecuteNonQuery(string commandText, CommandType commandType, params SqlParameter[] parameters)
    {
        using (SqlConnection connection = new SqlConnection(ConnectionText))
        {
            using (SqlCommand command = new SqlCommand(commandText, connection))
            {
                command.CommandType = commandType;
                if (parameters != null)
                    command.Parameters.AddRange(parameters);
                connection.Open();
                return command.ExecuteNonQuery();
            }
        }
    }

    public object ExecuteScalar(string commandText, CommandType commandType, params SqlParameter[] parameters)
    {
        using (SqlConnection connection = new SqlConnection(ConnectionText))
        {
            using (SqlCommand command = new SqlCommand(commandText, connection))
            {
                command.CommandType = commandType;
                if (parameters != null)
                    command.Parameters.AddRange(parameters);
                connection.Open();
                return command.ExecuteScalar();
            }
        }
    }

    public DataTable ExecuteDataTable(string commandText, CommandType commandType, params SqlParameter[] parameters)
    {
        using (SqlConnection connection = new SqlConnection(ConnectionText))
        {
            using (SqlCommand command = new SqlCommand(commandText, connection))
            {
                command.CommandType = commandType;
                if (parameters != null)
                    command.Parameters.AddRange(parameters);
                using (SqlDataAdapter adapter = new SqlDataAdapter(command))
                {
                    DataTable dataTable = new DataTable();
                    adapter.Fill(dataTable);
                    return dataTable;
                }
            }
        }
    }

    public DataSet ExecuteDataSet(string commandText, CommandType commandType, params SqlParameter[] parameters)
    {
        DataSet dataSet = new DataSet();
        using (SqlConnection connection = new SqlConnection(ConnectionText))
        {
            using (SqlCommand command = new SqlCommand(commandText, connection))
            {
                command.CommandType = commandType;
                if (parameters != null)
                    command.Parameters.AddRange(parameters);
                using (SqlDataAdapter adapter = new SqlDataAdapter(command))
                {
                    adapter.Fill(dataSet);

                    for (int i = 0; i <= dataSet.Tables.Count - 1; i++)
                    {
                        dataSet.Tables[i].TableName = "Table" + i.ToString();
                    }

                    return dataSet;
                }
            }
        }
    }






    public static void WriteLog(string txt, string filePath = "")
    {
        try
        {
            //string strLogFileName = Server.MapPath("~/Logs/") + DateTime.Now.ToString("yyyyMMddHHmmssfff") + ".log"; // 设置上传文件夹的路径
            string gg;// = Directory.GetCurrentDirectory();
            gg = AppDomain.CurrentDomain.BaseDirectory + @"Logs/";

            if (filePath == "") filePath = gg + DateTime.Now.ToString("yyyyMMddHHmmssfff") + ".log"; // 设置上传文件夹的路径

            // 使用 StreamWriter 以追加模式打开文件
            using (StreamWriter writer = new StreamWriter(filePath, true))
            {
                // 写入时间戳和日志消息
                writer.WriteLine(DateTime.Now.ToString("yyyy/MM/dd HH:mm:ss:ffff ") + txt);
            }
        }
        catch
        {

        }


    }


    public string OutLog(string medthodFullName, string className, string fncName, string tableName, string cmdText, SqlParameter[] @params)
    {

        System.Text.StringBuilder log = new System.Text.StringBuilder();

        {
            var withBlock = log;
            withBlock.AppendLine("   从命名空间开始逐项列出:" + medthodFullName);
            withBlock.AppendLine("   类名:" + className);
            withBlock.AppendLine("   函数名:" + fncName);
            withBlock.AppendLine("   参数:");

            withBlock.AppendLine("       tableName:" + tableName);
            //  withBlock.AppendLine("       connectStr:" + Strings.Left(DAM.Connection, 60) + "...");
            withBlock.AppendLine("       cmdText:");

            withBlock.AppendLine("        " + "-----------------------------------------------------");
            withBlock.AppendLine("        " + "SQL:");
            withBlock.AppendLine("        " + "-----------------------------------------------------");
            withBlock.AppendLine("            " + cmdText.Replace("\r\n", "\r\n" + "            "));

            if (@params != null)
            {
                withBlock.AppendLine("        " + "-----------------------------------------------------");
                withBlock.AppendLine("        " + "params:");
                for (int i = 0; i <= @params.Length - 1; i++)
                    withBlock.AppendLine("        " + "   name:" + @params[i].ParameterName + " type:" + @params[i].SqlDbType.ToString() + " size:" + @params[i].Size + " value:" + @params[i].Value);
            }
            withBlock.AppendLine("        " + "-----------------------------------------------------");
        }
        return log.ToString();

    }




    public void CreateSqlTable(DataTable dt, string connectionString, string tableName)
    {
        // 建立连接
        using (SqlConnection connection = new SqlConnection(connectionString))
        {
            connection.Open();

            // 创建表的SQL语句
            string createTableSql = "CREATE TABLE " + tableName + " (";

            // 遍历DataTable中的每一列，获取列名和数据类型
            foreach (DataColumn column in dt.Columns)
            {
                createTableSql += "[" + column.ColumnName + "] ";

                switch (column.DataType.ToString())
                {
                    case "System.Int32":
                        createTableSql += "INT";
                        break;
                    case "System.Decimal":
                        createTableSql += "DECIMAL(18,2)";
                        break;
                    case "System.String":
                        createTableSql += "NVARCHAR(MAX)";
                        break;
                    case "System.DateTime":
                        createTableSql += "DATETIME";
                        break;
                    default:
                        createTableSql += "NVARCHAR(MAX)";
                        break;
                }

                createTableSql += ",";
            }

            // 移除最后一个逗号
            createTableSql = createTableSql.Remove(createTableSql.Length - 1);

            // 添加结束符
            createTableSql += ")";

            // 使用SqlCommand对象执行SQL语句
            SqlCommand command = new SqlCommand(createTableSql, connection);
            command.ExecuteNonQuery();
        }
    }
}
