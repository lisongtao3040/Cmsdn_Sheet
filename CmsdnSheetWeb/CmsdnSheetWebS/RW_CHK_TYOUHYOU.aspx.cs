using System;
using System.Activities.Statements;
using System.Collections;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Data;
using System.IO;
using System.Linq;
using System.Runtime.Serialization.Formatters.Binary;
using System.Text;
using System.Web;
using System.Web.UI;
using System.Web.UI.WebControls;

public partial class ZX_CHK_TYOUHYOU : System.Web.UI.Page
{

    MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn("RW_CHK_114"));


    protected void Page_Load(object sender, EventArgs e)
    {


        if (!IsPostBack)
        {
            Sel("0085B", "", "123", "2022-07-05", "2022-07-05");
        }

    }

    void Sel(string xingfan, string length, string line_cd, string stDate, string edDate)
    {

        divPanel.InnerHtml = "";
        lblMsg.Text = "";

        if (xingfan == "" && length == "" && line_cd == "")
        {
            return;
        }



        DataTable dt = Get_t_check(xingfan, length, line_cd, stDate, edDate);

        if (dt.Rows.Count > 50)
        {
            lblMsg.Text = "数据过多，请追加检索条件";
            return;
        }



        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < dt.Rows.Count; i++)
        {
            string html = GetHtml(dt.Rows[i]);
            sb.Append(html);
        }

        divPanel.InnerHtml = sb.ToString();

    }


    string GetHtml(DataRow t_check_row)
    {
        StringBuilder sb = new StringBuilder();


        DataTable dtTitle = msServ.ExecuteDataTable("SELECT a.*,(a.suu/100+1) kscj,0 all_chk_suu FROM t_result a WHERE a.xpp_no = '" + t_check_row["xpp_no"].ToString() + "'", CommandType.Text, null);

        //byte[] bt = null;
        //string pic = null;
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
        DataTable dtLinePic = GetLinePic(dtTitle.Rows[0]["line_cd"].ToString());


        sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px;   ' >");


        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th colspan='9' style='background-color:yellow;'>");
        sb.AppendLine(" 検査表");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");


        sb.AppendLine(" <tr>");

        sb.AppendLine(" <th colspan='4' style='background-color:#ccc;'>");
        sb.AppendLine(" 基本");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 承认");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 审查");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 确认");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 起案");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" ");
        sb.AppendLine(" </th>");



        sb.AppendLine(" </tr>");



        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th colspan='4' style='background-color:yellow;text-align: center;'>");

        sb.AppendLine("    生产线:" + dtTitle.Rows[0]["line_cd"].ToString() +
            "    检查者:" + dtTitle.Rows[0]["chk_sya_name"].ToString() +
            "    检查日:" + dtTitle.Rows[0]["chk_date"].ToString() +
            "    班值:" + dtTitle.Rows[0]["banzhi"].ToString());
        sb.AppendLine(" </th>");




        sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["chengren"] is DBNull))
        {
            sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["chengren"]) + "\" alt='my img'>");
        }

        sb.AppendLine(" </th>");

        sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["shencha"] is DBNull))
        {
            sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["shencha"]) + "\" alt='my img'>");
        }

        sb.AppendLine(" </th>");

        sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["queren"] is DBNull))
        {
            sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["queren"]) + "\" alt='my img'>");
        }

        sb.AppendLine(" </th>");



        sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["qian"] is DBNull))
        {
            sb.AppendLine("<img style=\"width:40px;height:40px;\" src=\"data:image/jpeg;base64," + Convert.ToBase64String((byte[])dtLinePic.Rows[0]["qian"]) + "\" alt='my img'>");
        }
        else if (dtLinePic.Rows.Count > 0 && !(dtLinePic.Rows[0]["qian"] is DBNull))
        {
            sb.AppendLine(dtLinePic.Rows[0]["qianTxt"].ToString());
        }

        sb.AppendLine(" </th>");

        sb.AppendLine(" <th colspan='1' style='text-align: center;'>");
        sb.AppendLine(" ");
        sb.AppendLine(" </th>");






        sb.AppendLine(" </tr>");



        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 型番");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th colspan='3' style='background-color:#ccc;'>");
        sb.AppendLine(" 颜色");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 长度");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 数量");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 抽检次数");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 实际抽检次数");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" ");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");


        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th style='background-color:#fff;'>");
        sb.AppendLine(dtTitle.Rows[0]["xingfan"].ToString());
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th colspan='3' style='background-color:#fff;'>");
        sb.AppendLine(dtTitle.Rows[0]["color"].ToString());
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#fff;'>");
        sb.AppendLine(dtTitle.Rows[0]["l"].ToString());
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#fff;'>");
        sb.AppendLine(dtTitle.Rows[0]["suu"].ToString());
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#fff;'>");
        sb.AppendLine((Convert.ToInt32(dtTitle.Rows[0]["suu"].ToString()) / 100 + 1).ToString());
        sb.AppendLine(" </th>");

        DataTable dtXpp_no = msServ.ExecuteDataTable("SELECT distinct xpp_no FROM t_result WHERE chk_kbn = '3' And p_xpp_no= '" + t_check_row["xpp_no"].ToString() + "'", CommandType.Text, null);


        sb.AppendLine(" <th style='background-color:#fff;'>");
        sb.AppendLine(dtXpp_no.Rows.Count.ToString());
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#fff;'>");
        sb.AppendLine(" ");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");




        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 工程名");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th colspan='2' style='background-color:#ccc;'>");
        sb.AppendLine(" 图片");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 检查分类");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 检查项目");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 检查方法");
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






        DataTable dtMs = msServ.ExecuteDataTable("SELECT a.p_xpp_no,a.chk_kbn,a.new_kbn ,b.* FROM t_result a " +
            "  LEFT JOIN [t_result_ms] b   ON a.xpp_no = b.xpp_no " +
            "  WHERE a.p_xpp_no = '" + t_check_row["xpp_no"].ToString() + "' " +

            "", CommandType.Text, null);








        string old_pj_name = "-9999";
        string old_pic_name = "-9999";

        for (int i = 0; i < dtMs.Rows.Count; i++)
        {

            sb.AppendLine(" <tr pic='" + dtMs.Rows[i]["pic_id"].ToString() + "' keytype='" + dtMs.Rows[i]["k_type"].ToString() + "'>");

            string pj = "";
            int rowspan1 = 0;
            if (old_pj_name != dtMs.Rows[i]["project"].ToString())
            {
                pj = dtMs.Rows[i]["project"].ToString();
                for (int j = i; j <= dtMs.Rows.Count - 1; j++)
                {
                    //if (dtMs.Rows[i]["k_type"].ToString() == "A004"
                    //    || dtMs.Rows[i]["k_type"].ToString() == "A005"
                    //    || dtMs.Rows[i]["k_type"].ToString() == "A006"
                    //    || dtMs.Rows[i]["k_type"].ToString() == "A007"
                    //    )
                    //{
                    //    rowspan1++;
                    //}

                    if (pj == dtMs.Rows[j]["project"].ToString())
                    {
                        rowspan1++;
                    }
                    else
                    {
                        break;
                    }
                }
                sb.AppendLine(" <td rowspan='" + rowspan1.ToString() + "' style='background-color:#fff;'>");
                sb.AppendLine(dtMs.Rows[i]["project"].ToString());
                sb.AppendLine(" </td>");
            }




            int rowspan2 = 0;
            if (old_pic_name != dtMs.Rows[i]["pic_id"].ToString())
            {
                string img = "";

                img = dtMs.Rows[i]["pic_id"].ToString();
                for (int j = i; j <= dtMs.Rows.Count - 1; j++)
                {

                    //if (dtMs.Rows[i]["k_type"].ToString() == "A004"
                    //|| dtMs.Rows[i]["k_type"].ToString() == "A005"
                    //|| dtMs.Rows[i]["k_type"].ToString() == "A006"
                    //|| dtMs.Rows[i]["k_type"].ToString() == "A007"
                    //)
                    //                {
                    //    rowspan2++;
                    //                }

                    if (img == dtMs.Rows[j]["pic_id"].ToString())
                    {
                        rowspan2++;
                    }
                    else
                    {
                        break;
                    }
                }

                byte[] bt = null;
                string pic = null;
                pic = GetPic(dtMs.Rows[i]["pic_id"].ToString());

                sb.AppendLine(" <td rowspan='" + rowspan2.ToString() + "' colspan='2' style='background-color:#fff;'>");
                //sb.AppendLine(" <th rowspan='" + rowspan1.ToString() + "' style='background-color:#fff;'>");
                //sb.AppendLine(dtMs.Rows[i]["pic_id"].ToString());
                sb.AppendLine("<img style=\"width:400px;\" src=\"data:image/jpeg;base64," + pic + "\" alt='my img'>");
                sb.AppendLine(" </td>");
            }


            //sb.AppendLine(" 图片");
            //sb.AppendLine(" </th>");
            sb.AppendLine(" <td style='background-color:#fff;'>");
            sb.AppendLine(dtMs.Rows[i]["chk_kind"].ToString());
            sb.AppendLine(" </td>");
            sb.AppendLine(" <td style='background-color:#fff;'>");
            sb.AppendLine(dtMs.Rows[i]["chk_km"].ToString());
            sb.AppendLine(" </td>");
            sb.AppendLine(" <td style='background-color:#fff;'>");
            sb.AppendLine(dtMs.Rows[i]["chk_ff"].ToString());
            sb.AppendLine(" </td>");
            sb.AppendLine(" <td style='background-color:#fff;'>");
            sb.AppendLine(GetKj(dtMs.Rows[i]["k_type"].ToString(),
                dtMs.Rows[i]["k1"].ToString(), dtMs.Rows[i]["k2"].ToString(), dtMs.Rows[i]["k3"].ToString()));

            sb.AppendLine(" </td>");
            sb.AppendLine(" <td style='background-color:#fff;'>");
            sb.AppendLine(dtMs.Rows[i]["in_1"].ToString());
            sb.AppendLine(" </td>");

            if (dtMs.Rows[i]["chk_result"].ToString() == "OK")
            {
                sb.AppendLine(" <td  style='background-color:#b6ff00;'>");
                sb.AppendLine(dtMs.Rows[i]["chk_result"].ToString());
                sb.AppendLine(" </td>");
            }
            else if (dtMs.Rows[i]["chk_result"].ToString() == "NG")
            {
                sb.AppendLine(" <td  style='background-color:#ed8a8a;'>");
                sb.AppendLine(dtMs.Rows[i]["chk_result"].ToString());
                sb.AppendLine(" </td>");
            }
            else
            {
                sb.AppendLine(" <td>");
                sb.AppendLine(dtMs.Rows[i]["chk_result"].ToString());
                sb.AppendLine(" </td>");
            }


            //sb.AppendLine(" <th style='background-color:#fff;'>");
            //sb.AppendLine(dtMs.Rows[i]["chk_result"].ToString());
            //sb.AppendLine(" </th>");
            sb.AppendLine(" </tr>");







            old_pj_name = dtMs.Rows[i]["project"].ToString();
            old_pic_name = dtMs.Rows[i]["pic_id"].ToString();
        }

        sb.AppendLine("</table>");
        sb.AppendLine("<table>");
        for (int i = 0; i < dtMs.Rows.Count; i++)
        {
            if (dtMs.Rows[i]["k_type"].ToString() == "A004")
            {
                sb.AppendLine(" <tr> <td colspan='1'>");
                sb.AppendLine(A004(t_check_row["xpp_no"].ToString(), ""));
                sb.AppendLine("</td> </tr>");
            }
            else if (dtMs.Rows[i]["k_type"].ToString() == "A005")
            {
                sb.AppendLine(" <tr> <td colspan='1'>");
                sb.AppendLine(A005(t_check_row["xpp_no"].ToString()));
                sb.AppendLine("</td> </tr>");
            }
            else if (dtMs.Rows[i]["k_type"].ToString() == "A006")
            {
                sb.AppendLine(" <tr> <td colspan='1'>");
                sb.AppendLine(A006(t_check_row["xpp_no"].ToString(), ""));
                sb.AppendLine("</td> </tr>");
            }
            else if (dtMs.Rows[i]["k_type"].ToString() == "A007")
            {
                sb.AppendLine(" <tr> <td colspan='1'>");
                sb.AppendLine(A007(t_check_row["xpp_no"].ToString(), ""));
                sb.AppendLine("</td> </tr>");
            }
        }
        sb.AppendLine("</table>");
        sb.AppendLine("<br>");
        sb.AppendLine("<hr>");




        return sb.ToString();

    }



    public string A004(string xpp_no, string kbn)
    {
        string sql = "";
        string v = "";


        sql += "SELECT a.*" + Environment.NewLine;
        sql += "FROM t_result_ms_zhou a " + Environment.NewLine;
        sql += "WHERE kbn = '" + kbn + "' AND a.xpp_no = '" + xpp_no + "'" + Environment.NewLine;
        DataTable dt = msServ.ExecuteDataTable(sql, CommandType.Text, null);

        //轴轴 成型加工机轴
        StringBuilder sb = new StringBuilder();



        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("[轴]");
            //sb.AppendLine("<br>");
            //sb.AppendLine("成型加工机轴");
            sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px' >");

            sb.AppendLine(" <tr class='title_tr'>");
            sb.AppendLine(" <td>");
            sb.AppendLine("成型加工机轴");
            sb.AppendLine(" </td>");
            for (int j = 1; j <= 7; j++)
            {
                sb.AppendLine(" <td>");
                sb.AppendLine(j.ToString());
                sb.AppendLine(" </td>");
            }
            sb.AppendLine(" </tr>");


            sb.AppendLine(" <tr class='title_tr'>");
            sb.AppendLine(" <td>");
            sb.AppendLine("刃物（参考）");
            sb.AppendLine(" </td>");
            for (int j = 1; j <= 7; j++)
            {
                sb.AppendLine(" <td>");
                sb.AppendLine(" </td>");
            }
            sb.AppendLine(" </tr>");


            sb.AppendLine(" <tr class='title_tr'>");
            sb.AppendLine(" <td>");
            sb.AppendLine("刃物（参考）");
            sb.AppendLine(" </td>");
            for (int j = 1; j <= 7; j++)
            {
                sb.AppendLine(" <td>");
                sb.AppendLine(" </td>");
            }
            sb.AppendLine(" </tr>");


        }
        for (int i = 0; i < dt.Rows.Count; i++)
        {
            sb.AppendLine(" <tr class='ms_tr'>");
            sb.AppendLine(" <td></td>");
            for (int j = 1; j <= 7; j++)
            {
                sb.AppendLine(" <td>");
                sb.AppendLine(dt.Rows[i]["sj_value" + j].ToString());
                sb.AppendLine(" </td>");
            }
            sb.AppendLine(" </tr>");
        }

        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("</table>");
        }


        return sb.ToString();
    }


    public string A006(string xpp_no, string kbn)
    {
        string sql = "";
        string v = "";


        sql += "SELECT a.*" + Environment.NewLine;
        sql += "FROM t_result_ms_jiao a " + Environment.NewLine;
        sql += "WHERE a.xpp_no = '" + xpp_no + "'" + Environment.NewLine;

        DataTable dt = msServ.ExecuteDataTable(sql, CommandType.Text, null);
        StringBuilder sb = new StringBuilder();

        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("[胶]");
            sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px' >");

            sb.AppendLine(" <tr class='title_tr'>");
            sb.AppendLine(" <td>CD</td>");
            sb.AppendLine(" <td>LOT</td>");
            sb.AppendLine(" <td>数量</td>");
            sb.AppendLine(" <td>计数</td>");
            sb.AppendLine(" <td>计数</td>");
            sb.AppendLine(" <td>计数</td>");
            sb.AppendLine(" <td>计数</td>");

            sb.AppendLine(" </tr>");

        }


        for (int i = 0; i < dt.Rows.Count; i++)
        {
            sb.AppendLine(" <tr class='ms_tr'>");
            sb.AppendLine(" <td>" + dt.Rows[i]["j_cd"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["j_lot"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["suu"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["js1"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["js2"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["js3"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["js4"].ToString() + "</td>");
            sb.AppendLine(" </tr>");
        }

        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("</table>");
        }

        return sb.ToString();
    }



    public string A005(string xpp_no)
    {
        string sql = "";
        string v = "";


        sql += "SELECT a.*" + Environment.NewLine;
        sql += "FROM t_result_ms_mdf a " + Environment.NewLine;
        sql += "WHERE a.xpp_no = '" + xpp_no + "'" + Environment.NewLine;

        DataTable dt = msServ.ExecuteDataTable(sql, CommandType.Text, null);
        StringBuilder sb = new StringBuilder();

        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("[MDF]");
            sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px' >");

            sb.AppendLine(" <tr class='title_tr'>");
            sb.AppendLine(" <td>MDF批号</td>");
            sb.AppendLine(" <td>MDF番号</td>");
            sb.AppendLine(" <td>数量</td>");
            sb.AppendLine(" </tr>");

        }


        for (int i = 0; i < dt.Rows.Count; i++)
        {
            sb.AppendLine(" <tr class='ms_tr'>");
            sb.AppendLine(" <td>" + dt.Rows[i]["mdf_p_no"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["mdf_no"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["suu"].ToString() + "</td>");
            sb.AppendLine(" </tr>");
        }

        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("</table>");
        }

        return sb.ToString();
    }



    public string A007(string xpp_no, string kbn)
    {
        string sql = "";
        string v = "";


        sql += "SELECT a.*" + Environment.NewLine;
        sql += "FROM t_result_ms_mo a " + Environment.NewLine;
        sql += "WHERE a.xpp_no = '" + xpp_no + "'" + Environment.NewLine;

        DataTable dt = msServ.ExecuteDataTable(sql, CommandType.Text, null);
        StringBuilder sb = new StringBuilder();

        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("[膜]");
            sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px' >");

            sb.AppendLine(" <tr class='title_tr'>");
            sb.AppendLine(" <td>No</td>");
            sb.AppendLine(" <td>膜code</td>");
            sb.AppendLine(" <td>膜lot</td>");
            sb.AppendLine(" <td>厚度</td>");
            sb.AppendLine(" <td>颜色</td>");
            sb.AppendLine(" <td>宽度</td>");
            sb.AppendLine(" <td>外观</td>");
            sb.AppendLine(" <td>数量</td>");
            sb.AppendLine(" <td>膜切断日期</td>");
            sb.AppendLine(" </tr>");

        }


        for (int i = 0; i < dt.Rows.Count; i++)
        {
            sb.AppendLine(" <tr class='ms_tr'>");
            sb.AppendLine(" <td>" + dt.Rows[i]["m_cd"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["m_lot"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["m_h"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["m_color"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["m_w"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["m_wg"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["suu"].ToString() + "</td>");
            sb.AppendLine(" <td>" + dt.Rows[i]["ymd"].ToString() + "</td>");
            sb.AppendLine(" </tr>");
        }

        if (dt.Rows.Count > 0)
        {
            sb.AppendLine("</table>");
        }

        return sb.ToString();
    }



    string GetKj(string kj, string v1, string v2, string v3)
    {



        if (kj == "200")
        {
            if (v1 == v2)
            {
                return v1 + "±" + v2;
            }
            else
            {
                return v1 + "\t-" + v2 + "~+" + v3;
            }

        }
        else
        {
            string s = v1;
            if (v2 != "")
            {
                s = 2 + v2;
            }
            if (v3 != "")
            {
                s = 2 + v3;
            }
            return s;
        }

    }

    string GetPic(string pic_id)
    {
        StringBuilder sb = new StringBuilder();

        sb.AppendLine("SELECT * FROM m_picture WHERE pic_id = '" + pic_id + "'");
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

    DataTable GetLinePic(string line_cd)
    {
        StringBuilder sb = new StringBuilder();

        sb.AppendLine("SELECT * FROM m_line WHERE line_cd = '" + line_cd + "'");
        DataTable dt = msServ.ExecuteDataTable(sb.ToString(), CommandType.Text, null);

        return dt;

    }

    DataTable Get_t_check(string xingfan, string length, string line_cd, string stDate, string edDate)
    {
        string sql = "SELECT distinct xpp_no FROM t_result WHERE 1=1  ";

        if (xingfan != "")
        {
            sql = sql + " and xingfan='" + xingfan + "'";
        }
        if (length != "")
        {
            sql = sql + " and length='" + length + "'";
        }
        if (line_cd != "")
        {
            sql = sql + " and line_cd='" + line_cd + "'";
        }


        sql = sql + " AND (";
        sql = sql + "    plan_date_st BETWEEN '" + stDate + "' AND '" + edDate + "'";
        sql = sql + "OR  plan_date_ed BETWEEN '" + stDate + "' AND '" + edDate + "'";
        sql = sql + "OR  (plan_date_st <= '" + stDate + "' AND plan_date_ed>='" + edDate + "')";


        sql = sql + " )";


        DataTable dt = msServ.ExecuteDataTable(sql, CommandType.Text, null);

        return dt;


    }

    protected void btnSyuxturyoku_Click(object sender, EventArgs e)
    {
        Sel(this.tbxXingfan.Text, this.tbxL.Text, this.tbxLine.Text, tbxStDate.Text, tbxEdDate.Text);
    }
}