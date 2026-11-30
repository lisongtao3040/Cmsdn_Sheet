using System;
using System.Activities.Expressions;
using System.Activities.Statements;
using System.Collections;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.Serialization.Formatters.Binary;
using System.Text;
using System.Web;
using System.Web.UI;
using System.Web.UI.WebControls;

public partial class ZX_CHK_TYOUHYOU : System.Web.UI.Page
{
    protected void Page_Load(object sender, EventArgs e)
    {

        // DataTable dt = Get_t_check("", "", "", "2023/07/06", "");

        // Sel("CP20211116000184", "", "", "", "");
        if (!IsPostBack)
        {
            Sel("9010771761", "SRM1322A");
            //Sel("9017564910", "SRM1241A");
        }

    }

    void Sel(string make_no, string line_id)
    {

        divPanel.InnerHtml = "";
        lblMsg.Text = "";

        if (make_no == "" && line_id == "")
        {
            return;
        }

        string sql = "";
        sql = sql + " SELECT a.*,b.* FROM t_check_result a";
        sql = sql + " LEFT JOIN  m_line b on a.line_id=b.line_cd";
        sql = sql + " WHERE a.make_no = '" + make_no + "'";
        if (line_id != "")
        {
            sql = sql + " and a.line_id = '" + line_id + "'";
        }


        DataTable dtTitle = msServ.ExecuteDataTable(sql, CommandType.Text, null);

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < dtTitle.Rows.Count; i++)
        {
            DataTable dt = Get_t_check(dtTitle.Rows[i]["chk_no"].ToString());


            if (dt.Rows.Count == 0)
            {
                divPanel.InnerHtml = "没有找到数据！";
            }
            else
            {
                string html = GetHtml(make_no, dt, dtTitle.Rows[i]);
                sb.Append(html);

            }
        }


        divPanel.InnerHtml = sb.ToString();








    }
    DataTable GetLinePic(string line_cd)
    {
        StringBuilder sb = new StringBuilder();

        sb.AppendLine("SELECT * FROM m_line WHERE line_cd = '" + line_cd + "'");
        DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);

        return dt;

    }


    string GetHtml(string make_no, DataTable dtMs, DataRow dtTitleR)
    {
        StringBuilder sb = new StringBuilder();


        // DataTable dtTitle = msServ.ExecuteDataTable("SELECT a.*,(a.suu/100+1) kscj,0 all_chk_suu FROM t_result a WHERE a.xpp_no = '" + t_check_row["xpp_no"].ToString() + "'", CommandType.Text, null);


        byte[] bt = null;
        string pic = null;
        //for (int i = 0; i <= dtMs.Rows.Count - 1; i++)
        //{
        //    if (dtMs.Rows[i]["pic_id"].ToString() != "")
        //    {
        //        pic = GetPic(dtMs.Rows[i]["pic_id"].ToString());
        //        //using (MemoryStream ms = new MemoryStream())
        //        //{
        //        //    BinaryFormatter formatter = new BinaryFormatter();
        //        //    //formatter.Serialize(ms, GetPic(dtMs.Rows[i]["pic_id"].ToString()));
        //        //    pic = GetPic("000000001");
        //        //    formatter.Serialize(ms, pic);
        //        //    bt = ms.ToArray();
        //        //    break;
        //        //}

        //    }
        //}
        DataTable dtLinePic = GetLinePic(dtMs.Rows[0]["line_id"].ToString());


        sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px'>");


        sb.AppendLine(" <tr>");

        sb.AppendLine(" <th colspan='9' style='background-color:#ccc;'>");

        sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px'>");
        sb.AppendLine(" <th colspan='7' style='background-color:#ccc;'>");
        sb.AppendLine(" 基本");
        sb.AppendLine(" </th>");
        //sb.AppendLine(" <th style='background-color:#ccc;'>");
        //sb.AppendLine(" 承认");
        //sb.AppendLine(" </th>");
        //sb.AppendLine(" <th style='background-color:#ccc;'>");
        //sb.AppendLine(" 审查");
        //sb.AppendLine(" </th>");
        //sb.AppendLine(" <th style='background-color:#ccc;'>");
        //sb.AppendLine(" 确认");
        //sb.AppendLine(" </th>");
        //sb.AppendLine(" <th style='background-color:#ccc;'>");
        //sb.AppendLine(" 起案");
        //sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" ");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");


        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th colspan='7' style='background-color:yellow;text-align: center;'>");

        sb.AppendLine("    生产线:" + dtMs.Rows[0]["line_id"].ToString() +
            "&nbsp;&nbsp;&nbsp;&nbsp;检查者:" + dtMs.Rows[0]["userInfo"].ToString() +
            "<br>检查开始日:" + dtMs.Rows[0]["chk_start_date"].ToString() +
            "&nbsp;&nbsp;&nbsp;&nbsp;检查终了日:" + dtMs.Rows[0]["chk_end_date"].ToString());
        sb.AppendLine(" </th>");



        //sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        //if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["chengren"] is DBNull))
        //{
        //    sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["chengren"]) + "\" alt='my img'>");
        //}

        //sb.AppendLine(" </th>");

        //sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        //if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["shencha"] is DBNull))
        //{
        //    sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["shencha"]) + "\" alt='my img'>");
        //}

        //sb.AppendLine(" </th>");

        //sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        //if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["queren"] is DBNull))
        //{
        //    sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["queren"]) + "\" alt='my img'>");
        //}

        //sb.AppendLine(" </th>");



        //sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        //if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["qian"] is DBNull))
        //{
        //    sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["qian"]) + "\" alt='my img'>");
        //}
        //else if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["qian"] is DBNull))
        //{
        //    sb.AppendLine(dtLinePic.Rows[0]["qianTxt"].ToString());
        //}

        //sb.AppendLine(" </th>");



        sb.AppendLine(" </tr>");

        sb.AppendLine(" </table>");

        sb.AppendLine(" </th>");


        sb.AppendLine(" </tr>");




        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th colspan='9' style='border:3px solid #333;font-size:14px;'>");
        sb.AppendLine("    生产线:" + dtMs.Rows[0]["line_id"].ToString() +
            "&nbsp;&nbsp;&nbsp;&nbsp;检查者:" + dtMs.Rows[0]["userInfo"].ToString() +
            "&nbsp;&nbsp;&nbsp;&nbsp;检查开始日:" + dtMs.Rows[0]["chk_start_date"].ToString() +
            "&nbsp;&nbsp;&nbsp;&nbsp;检查终了日:" + dtMs.Rows[0]["chk_end_date"].ToString());
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");

        sb.AppendLine(" <tr>");

        sb.AppendLine(" <th colspan='3' style='background-color:#ccc;'>");
        sb.AppendLine(" 作番");
        sb.AppendLine(" </th>");

        sb.AppendLine(" <th colspan='3' style='background-color:#ccc;'>");
        sb.AppendLine(" コード");
        sb.AppendLine(" </th>");


        sb.AppendLine(" <th colspan='3' style='background-color:#ccc;'>");
        sb.AppendLine(" 数量");
        sb.AppendLine(" </th>");

        sb.AppendLine(" </tr>");
        sb.AppendLine(" <tr>");



        sb.AppendLine(" <td  colspan='3'>");
        sb.AppendLine(make_no);
        sb.AppendLine(" </td>");

        sb.AppendLine(" <td colspan='3'>");
        sb.AppendLine(dtMs.Rows[0]["code"].ToString());
        sb.AppendLine(" </td>");

        sb.AppendLine(" <td  colspan='3'>");
        sb.AppendLine(dtMs.Rows[0]["suu"].ToString());
        sb.AppendLine(" </td>");

        sb.AppendLine(" </tr>");






        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 工程名");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th colspan='2' style='background-color:#ccc;'>");
        sb.AppendLine(" 图片");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 检查项目");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 标记");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 基准");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 实测值");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 判断");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");




        string old_pj_name = "-9999";
        string old_pic_name = "-9999";

        for (int i = 0; i < dtMs.Rows.Count; i++)
        {
            sb.AppendLine(" <tr>");

            string pj = "";
            int rowspan1 = 0;
            if (old_pj_name != dtMs.Rows[i]["project_name"].ToString())
            {
                pj = dtMs.Rows[i]["project_name"].ToString();
                for (int j = i; j <= dtMs.Rows.Count - 1; j++)
                {
                    if (pj == dtMs.Rows[j]["project_name"].ToString())
                    {
                        rowspan1++;
                    }
                    else
                    {
                        break;
                    }
                }
                sb.AppendLine(" <td rowspan='" + rowspan1.ToString() + "' style='background-color:#fff;'>");
                sb.AppendLine(dtMs.Rows[i]["project_name"].ToString());
                sb.AppendLine(" </td>");
            }


            int rowspan2 = 0;
            if (old_pic_name != dtMs.Rows[i]["pic_id"].ToString())
            {
                string img = "";

                img = dtMs.Rows[i]["pic_id"].ToString();
                for (int j = i; j <= dtMs.Rows.Count - 1; j++)
                {

                    if (img == dtMs.Rows[j]["pic_id"].ToString())
                    {
                        rowspan2++;
                    }
                    else
                    {
                        break;
                    }
                }


                pic = GetPic(dtMs.Rows[i]["pic_id"].ToString(), dtMs.Rows[i]["line_id"].ToString());

                sb.AppendLine(" <td rowspan='" + rowspan2.ToString() + "' colspan='2' style='background-color:#fff;'>");
                //sb.AppendLine(" <th rowspan='" + rowspan1.ToString() + "' style='background-color:#fff;'>");
                //sb.AppendLine(dtMs.Rows[i]["pic_id"].ToString());
                if (pic.Trim() != "")
                {
                    sb.AppendLine("<img style=\"width:400px;\" src=\"data:image/jpeg;base64," + pic + "\" alt='my img'>");
                }

                sb.AppendLine(" </td>");
            }
            //sb.AppendLine(" <td>");
            //sb.AppendLine(dtMs.Rows[i]["project_name"].ToString());
            //sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["chk_km_name"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["pic_sign"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["kj_explain_Expr"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["in_1"].ToString());
            sb.AppendLine(" </td>");



            if (dtMs.Rows[i]["chk_result"].ToString() == "OK")
            {
                sb.AppendLine(" <td  style='background-color:#b6ff00;'>");
                sb.AppendLine("合");
                sb.AppendLine(" </td>");
            }
            else
            {
                sb.AppendLine(" <td>");
                sb.AppendLine("否");
                sb.AppendLine(" </td>");
            }






            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["mark"].ToString());
            sb.AppendLine(" </td>");


            sb.AppendLine(" </tr>");

            old_pj_name = dtMs.Rows[i]["project_name"].ToString();
            old_pic_name = dtMs.Rows[i]["pic_id"].ToString();

            if (i == dtMs.Rows.Count - 1)
            {
                List<Byte[]> pics = GetPic2(dtMs.Rows[i]["chk_no"].ToString(), dtMs.Rows[i]["line_id"].ToString());
                for (int j = 0; j <= pics.Count - 1; j++)
                {
                    sb.AppendLine(" <tr>");
                    sb.AppendLine(" <td colspan='9' style='background-color:#fff;'>");
                    if (pics[j].ToString().Trim() != "")
                    {
                        sb.AppendLine("<img style=\"width:400px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String(pics[j]) + "\" alt='my img'>");
                    }
                    sb.AppendLine(" </td>");

                    sb.AppendLine(" </tr>");
                }

            }
        }




        sb.AppendLine("</table>");

        sb.AppendLine("<br>");
        sb.AppendLine("<hr>");
        return sb.ToString();

    }
    MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn("GKL_CHK_114"));

    string GetPic(string pic_id, string lineId_key)
    {
        StringBuilder sb = new StringBuilder();

        sb.AppendLine("SELECT * FROM m_picture WHERE pic_id = '" + pic_id + "'");
        sb.AppendLine("and line_id = '" + lineId_key + "'");
        sb.AppendLine("ORDER BY line_id,pic_id");

        DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);
        if (dt.Rows.Count > 0)
        {
            string str = Convert.ToBase64String((byte[])dt.Rows[0]["pic_conn"]);
            return str;
            //return Convert.ToString(dt.Rows[0]["pic_conn"]);
        }
        else
        {
            return "";
        }
    }

    List<Byte[]> GetPic2(string chkNo_key, string lineId_key)
    {
        StringBuilder sb = new StringBuilder();

        sb.AppendLine("SELECT * FROM m_snap WHERE chk_no = '" + chkNo_key + "'");
        //sb.AppendLine("and line_id = '" + lineId_key + "'");

        DataTable dt2 = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);

        List<Byte[]> list = new List<Byte[]>();

        for (int i = 0; i < dt2.Rows.Count; i++)
        {
            string picPath = dt2.Rows[i]["picPath"].ToString();

            if (File.Exists(picPath))
            {

            }
            else
            {
                picPath = picPath.Replace("G:\\GKL2020_IMG\\", "\\\\10.160.192.114\\gkl2020_img2\\");
            }

            FileStream fs = new FileStream(picPath, FileMode.Open, FileAccess.Read);
            BinaryReader br = new BinaryReader(fs);
            Byte[] byTmp = br.ReadBytes((int)fs.Length);
            list.Add(byTmp);
            br.Close();
            fs.Close();
            fs.Dispose();
        }
        return list;


        //if (dt.Rows.Count > 0)
        //{
        //    string str = Convert.ToBase64String((byte[])dt.Rows[0]["pic_conn"]);
        //    return str;
        //    //return Convert.ToString(dt.Rows[0]["pic_conn"]);
        //}
        //else
        //{
        //    return "";
        //}
    }

    DataTable Get_t_check(string chk_no)
    {


        StringBuilder sql = new StringBuilder();
        sql.AppendLine("SELECT t_check_ms.chk_no, ");
        sql.AppendLine("       t_check_result.code, ");
        sql.AppendLine("       t_check_result.suu, ");
        sql.AppendLine("       t_check_result.chk_user + '(' + m_user.user_name + ')' as userInfo, ");
        sql.AppendLine("       t_check_result.chk_start_date, ");
        sql.AppendLine("       t_check_result.chk_end_date, ");
        sql.AppendLine("       t_check_ms.chk_method_id, ");
        sql.AppendLine("       t_check_ms.chk_flg, ");
        sql.AppendLine("       t_check_ms.in_1, ");
        sql.AppendLine("       t_check_ms.in_2, ");
        sql.AppendLine("       t_check_ms.chk_result, ");
        sql.AppendLine("       t_check_ms.mark, ");
        sql.AppendLine("       t_check_ms.kj_0, ");
        sql.AppendLine("       t_check_ms.kj_1, ");
        sql.AppendLine("       t_check_ms.kj_2, ");
        sql.AppendLine("       t_check_ms.kj_explain, ");
        sql.AppendLine("       t_check_ms.ins_user, ");
        sql.AppendLine("       t_check_ms.ins_date, ");
        sql.AppendLine("       m_temp.project_name, ");
        sql.AppendLine("       m_temp.pic_id, ");
        sql.AppendLine("       m_temp.pic_name, ");
        sql.AppendLine("       m_temp.chk_km_name, ");
        sql.AppendLine("       m_temp.chk_name, ");
        sql.AppendLine("       m_temp.tool_id, ");
        sql.AppendLine("       m_temp.pic_sign AS pic_sign, ");
        sql.AppendLine("       m_temp.kj_0 AS kj_0_Expr, ");
        sql.AppendLine("       m_temp.kj_1 AS kj_1_Expr, ");
        sql.AppendLine("       m_temp.kj_2 AS kj_2_Expr, ");
        sql.AppendLine("       m_temp.kj_explain AS kj_explain_Expr, ");
        sql.AppendLine("       t_check_result.line_id, ");
        sql.AppendLine("       m_temp.temp_id, ");
        sql.AppendLine("       m_temp.chk_id, ");
        sql.AppendLine("       m_check_method.chk_method, ");
        sql.AppendLine("       m_check_method.chk_formula, ");
        sql.AppendLine("       ISNULL(m_tools.tool_name, m_check_method.verify_method_explain) AS verify_method_explain ");
        sql.AppendLine("FROM   t_check_ms ");
        sql.AppendLine("      INNER JOIN t_check_result ");
        sql.AppendLine("          ON t_check_ms.line_id = t_check_result.line_id ");
        sql.AppendLine("          AND t_check_ms.chk_no = t_check_result.chk_no ");
        sql.AppendLine("       LEFT JOIN m_temp ");
        sql.AppendLine("               ON t_check_ms.chk_method_id = m_temp.chk_method_id ");
        sql.AppendLine("               AND t_check_ms.line_id = m_temp.line_id ");
        sql.AppendLine("               AND t_check_result.temp_id = m_temp.temp_id ");
        sql.AppendLine("       LEFT JOIN m_check_method ");
        sql.AppendLine("               ON m_temp.chk_id = m_check_method.chk_id ");
        sql.AppendLine("       LEFT JOIN m_tools ");
        sql.AppendLine("               ON m_temp.tool_id = m_tools.tool_id ");
        sql.AppendLine("                  AND m_temp.line_id = m_tools.line_id ");
        sql.AppendLine("       LEFT JOIN m_user ");
        sql.AppendLine("                  ON m_user.user_cd = t_check_result.chk_user ");
        sql.AppendLine("WHERE ");
        sql.AppendLine("   t_check_result.chk_no = '" + chk_no + "' ");
        sql.AppendLine("ORDER BY t_check_ms.chk_no, m_temp.chk_method_id ");





        DataTable dt = msServ.ExecuteDataTable(sql.ToString(), CommandType.Text, null);

        return dt;


    }


    //DataTable Get_t_check(string make_no, string line_id)
    //{


    //    StringBuilder sql = new StringBuilder();
    //    sql.AppendLine("SELECT t_check_ms.chk_no, ");
    //    sql.AppendLine("       t_check_result.code, ");
    //    sql.AppendLine("       t_check_result.suu, ");
    //    sql.AppendLine("       t_check_result.chk_user + '(' + m_user.user_name + ')' as userInfo, ");
    //    sql.AppendLine("       t_check_result.chk_start_date, ");
    //    sql.AppendLine("       t_check_result.chk_end_date, ");
    //    sql.AppendLine("       t_check_ms.chk_method_id, ");
    //    sql.AppendLine("       t_check_ms.chk_flg, ");
    //    sql.AppendLine("       t_check_ms.in_1, ");
    //    sql.AppendLine("       t_check_ms.in_2, ");
    //    sql.AppendLine("       t_check_ms.chk_result, ");
    //    sql.AppendLine("       t_check_ms.mark, ");
    //    sql.AppendLine("       t_check_ms.kj_0, ");
    //    sql.AppendLine("       t_check_ms.kj_1, ");
    //    sql.AppendLine("       t_check_ms.kj_2, ");
    //    sql.AppendLine("       t_check_ms.kj_explain, ");
    //    sql.AppendLine("       t_check_ms.ins_user, ");
    //    sql.AppendLine("       t_check_ms.ins_date, ");
    //    sql.AppendLine("       m_temp.project_name, ");
    //    sql.AppendLine("       m_temp.pic_id, ");
    //    sql.AppendLine("       m_temp.pic_name, ");
    //    sql.AppendLine("       m_temp.chk_km_name, ");
    //    sql.AppendLine("       m_temp.chk_name, ");
    //    sql.AppendLine("       m_temp.tool_id, ");
    //    sql.AppendLine("       m_temp.pic_sign AS pic_sign, ");
    //    sql.AppendLine("       m_temp.kj_0 AS kj_0_Expr, ");
    //    sql.AppendLine("       m_temp.kj_1 AS kj_1_Expr, ");
    //    sql.AppendLine("       m_temp.kj_2 AS kj_2_Expr, ");
    //    sql.AppendLine("       m_temp.kj_explain AS kj_explain_Expr, ");
    //    sql.AppendLine("       m_temp.line_id, ");
    //    sql.AppendLine("       m_temp.temp_id, ");
    //    sql.AppendLine("       m_temp.chk_id, ");
    //    sql.AppendLine("       m_check_method.chk_method, ");
    //    sql.AppendLine("       m_check_method.chk_formula, ");
    //    sql.AppendLine("       ISNULL(m_tools.tool_name, m_check_method.verify_method_explain) AS verify_method_explain ");
    //    sql.AppendLine("FROM   t_check_ms ");
    //    sql.AppendLine("      INNER JOIN t_check_result ");
    //    sql.AppendLine("          ON t_check_ms.line_id = t_check_result.line_id ");
    //    sql.AppendLine("          AND t_check_ms.chk_no = t_check_result.chk_no ");
    //    sql.AppendLine("       LEFT JOIN m_temp ");
    //    sql.AppendLine("               ON t_check_ms.chk_method_id = m_temp.chk_method_id ");
    //    sql.AppendLine("               AND t_check_ms.line_id = m_temp.line_id ");
    //    sql.AppendLine("               AND t_check_result.temp_id = m_temp.temp_id ");
    //    sql.AppendLine("       LEFT JOIN m_check_method ");
    //    sql.AppendLine("               ON m_temp.chk_id = m_check_method.chk_id ");
    //    sql.AppendLine("       LEFT JOIN m_tools ");
    //    sql.AppendLine("               ON m_temp.tool_id = m_tools.tool_id ");
    //    sql.AppendLine("                  AND m_temp.line_id = m_tools.line_id ");
    //    sql.AppendLine("       LEFT JOIN m_user ");
    //    sql.AppendLine("                  ON m_user.user_cd = t_check_result.chk_user ");
    //    sql.AppendLine("WHERE ");
    //    sql.AppendLine("   t_check_result.make_no = '" + make_no + "' ");
    //    sql.AppendLine("   AND m_temp.line_id = '" + line_id + "' ");
    //    sql.AppendLine("ORDER BY t_check_ms.chk_no, m_temp.chk_method_id ");




    //    //string sql = "SELECT * from t_check where 1=1 ";

    //    //if (kari_make_no != "")
    //    //{
    //    //    sql = sql + " and shunwei='" + kari_make_no + "'";
    //    //}
    //    //if (key_syouhin_cd != "")
    //    //{
    //    //    sql = sql + " and syouhin_cd='" + key_syouhin_cd + "'";
    //    //}
    //    //if (make_no != "")
    //    //{
    //    //    sql = sql + " and make_no='" + make_no + "'";
    //    //}

    //    //if (stDate != "")
    //    //{
    //    //    sql = sql + " and CONVERT(varchar(100), chk_date, 111)>='" + Convert.ToDateTime(stDate).ToString("yyyy/MM/dd") + "'";
    //    //}

    //    //if (edDate != "")
    //    //{
    //    //    sql = sql + " and CONVERT(varchar(100), chk_date, 111)<='" + Convert.ToDateTime(edDate).ToString("yyyy/MM/dd") + "'";
    //    //}


    //    DataTable dt = msServ.ExecuteDataTable(sql.ToString(), CommandType.Text, null);

    //    return dt;


    //}

    protected void btnSyuxturyoku_Click(object sender, EventArgs e)
    {
        Sel(this.tbxMake_no.Text.Trim(), this.tbxLine.Text.Trim());
    }
}