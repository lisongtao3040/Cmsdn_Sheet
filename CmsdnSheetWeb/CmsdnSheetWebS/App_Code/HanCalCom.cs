using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Web;
using Newtonsoft.Json;

/// <summary>
/// HanCalCom 的摘要说明
/// </summary>
public class HanCalCom
{
    public HanCalCom()
    {
        //
        // TODO: 在此处添加构造函数逻辑
        //
    }
    public static List<string> Getm_noChange(string DbKey = "")
    {
        MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn(DbKey));
        DataTable dt = msServ.ExecuteDataTable("SELECT [m_noChange].[zhixiangCD] AS [zhixiangCD] FROM [dbo].[m_noChange] AS [m_noChange]", CommandType.Text, null);

        List<string> list = new List<string>();
        for (int i = 0; i <= dt.Rows.Count - 1; i++)
        {
            list.Add(dt.Rows[i][0].ToString());
        }
        return list;
    }


    public static DataTable GetPlanData(string DbKey = "")
    {
        MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn(DbKey));

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("SELECT ");
        sb.AppendLine("	a.make_no ");
        sb.AppendLine("	,a.shunwei	");
        sb.AppendLine("	,a.xingfan	");
        sb.AppendLine("	,CONVERT(varchar(100),a.sakusei_date,23) sakusei_date");
        sb.AppendLine("	,a.suu");
        sb.AppendLine("	,b.[ding_suu]	--需要检查丁数是0 ，那么不让");
        sb.AppendLine("	,cast(a.[suu] as int)/ b.[ding_suu] AS zb_suu");
        sb.AppendLine("	,'' hbsc --未做成");
        sb.AppendLine("	,b.[xiangxing]");
        sb.AppendLine("	,b.q_w");
        sb.AppendLine("	,b.q_l");
        sb.AppendLine("	,a.xingfan as syouhin_cd --b.sap_cd");
        sb.AppendLine("	,b.[gnfm_kbn] as shengchan_pj");
        sb.AppendLine("	,b.y_w");
        sb.AppendLine("	,b.y_l");
        sb.AppendLine("	,a.dh	");
        sb.AppendLine("	,a.dw");
        sb.AppendLine("	,b.h");
        sb.AppendLine("	,b.w");
        sb.AppendLine("	,b.l");
        sb.AppendLine("	,b.line");
        sb.AppendLine("	,a.line_no	");
        sb.AppendLine("	,CONVERT(varchar(100),isnull(a.sakusei_date,''),23) plan_sc_date --GetSCRI(E18) 需要令写 空白");
        sb.AppendLine("	,b.t");
        sb.AppendLine("	,'' mark");
        sb.AppendLine("	,b.q_w q_w2");
        sb.AppendLine("	,b.q_l q_l2");
        sb.AppendLine("--GetLaihuori  Weekday(Split(inV, )(0), 2) = 1，那么 -4天  如果周2减掉4天，其他剪掉两天");
        sb.AppendLine("--AddValueFromF27");
        sb.AppendLine("FROM      [m_plan_sap]   a");
        sb.AppendLine("LEFT JOIN [m_data_cn_jp] b");
        sb.AppendLine("ON a.xingfan = b.sap_cd");
        sb.AppendLine("");
        sb.AppendLine("ORDER BY ");
        sb.AppendLine("	 a.sakusei_date");
        sb.AppendLine("	,a.xingfan");
        sb.AppendLine("	,b.[gnfm_kbn]");
        sb.AppendLine("	,a.line_no	");
        sb.AppendLine("	,b.q_w");
        sb.AppendLine("	,b.q_l");
        sb.AppendLine("	,b.h");
        sb.AppendLine("	,b.w");
        sb.AppendLine("	,b.l");
        sb.AppendLine("	,b.y_w");
        sb.AppendLine("	,b.y_l");
        sb.AppendLine("	,a.dh	");
        sb.AppendLine("	,a.dw");



        //GetSCRI

        DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);

        for(int i=0;i<= dt.Rows.Count - 1; i++)
        {
            dt.Rows[i]["plan_sc_date"] = GetSCRI(dt.Rows[i]["sakusei_date"].ToString());
        }

        return dt;
    }
    public static string GetSCRI(string sakusei_date)
    {
        DateTime now = Convert.ToDateTime(sakusei_date);
        switch (now.DayOfWeek)
        {
            case DayOfWeek.Sunday:
                return now.AddDays(-1).ToString("yyyy-MM-dd");
            case DayOfWeek.Monday:
                return now.AddDays(-3).ToString("yyyy-MM-dd");
            case DayOfWeek.Tuesday:
                return now.AddDays(-1).ToString("yyyy-MM-dd");
            case DayOfWeek.Wednesday:
                return now.AddDays(-1).ToString("yyyy-MM-dd");
            case DayOfWeek.Thursday:
                return now.AddDays(-1).ToString("yyyy-MM-dd");
            case DayOfWeek.Friday:
                return now.AddDays(-1).ToString("yyyy-MM-dd");
            case DayOfWeek.Saturday:
                return now.AddDays(-1).ToString("yyyy-MM-dd");
        }
        return now.AddDays(-1).ToString("yyyy-MM-dd");
    }



    public static DataTable GetM_sizeCaculate(string DbKey = "")
    {
        MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn(DbKey));

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("SELECT [xingfan]");
        sb.AppendLine("      ,[sapxingfan]");
        sb.AppendLine("      ,[sizeType]");
        sb.AppendLine("      ,[caculateIndexNo]");
        sb.AppendLine("      ,[caculateCondition]");
        sb.AppendLine("      ,[CaculateFormlua]");
        sb.AppendLine("      ,[updateDate]");
        sb.AppendLine("      ,[deleteFlag]");
        sb.AppendLine("  FROM [M_sizeCaculate]");
        sb.AppendLine("  WHERE [deleteFlag] <> '1'");

        DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);

        return dt;
    }

    public static DataTable GetM_zhibanForChange(string DbKey = "")
    {
        MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn(DbKey));

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("SELECT [chID]");
        sb.AppendLine("      ,[yezhe]");
        sb.AppendLine("      ,[zhibanCD]");
        sb.AppendLine("      ,[W]");
        sb.AppendLine("      ,[L]");
        sb.AppendLine("      ,[T]");
        sb.AppendLine("      ,[sortID]");
        sb.AppendLine("      ,[deleteflag]");
        sb.AppendLine("  FROM [M_zhibanForChange]");
        sb.AppendLine("  WHERE [deleteflag] = '0'");

        DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);

        return dt;
    }

}