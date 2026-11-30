using System;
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
    protected void Page_Load(object sender, EventArgs e)
    {

        // DataTable dt = Get_t_check("", "", "", "2023/07/06", "");

        // Sel("CP20211116000184", "", "", "", "");
        if (!IsPostBack)
        {
            //Sel("CP20211116000184", "", "", "", "");
        }

    }

    void Sel(string make_no, string key_syouhin_cd, string kari_make_no, string stDate, string edDate)
    {

        divPanel.InnerHtml = "";
        lblMsg.Text = "";

        if (make_no == "" && key_syouhin_cd == "" && kari_make_no == "" && stDate == "" && edDate == "")
        {
            return;
        }



        DataTable dt = Get_t_check(make_no, key_syouhin_cd, kari_make_no, stDate, edDate);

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

        MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn("ZX_CHK_114"));
        DataTable dtMs = msServ.ExecuteDataTable("SELECT * from t_check_ms where chk_id = " + t_check_row["chk_id"].ToString() + "order by no", CommandType.Text, null);

        byte[] bt = null;
        string pic = null;
        for (int i = 0; i <= dtMs.Rows.Count - 1; i++)
        {
            if (dtMs.Rows[i]["pic_id"].ToString() != "")
            {
                pic = GetPic(dtMs.Rows[i]["pic_id"].ToString());
                //using (MemoryStream ms = new MemoryStream())
                //{
                //    BinaryFormatter formatter = new BinaryFormatter();
                //    //formatter.Serialize(ms, GetPic(dtMs.Rows[i]["pic_id"].ToString()));
                //    pic = GetPic("000000001");
                //    formatter.Serialize(ms, pic);
                //    bt = ms.ToArray();
                //    break;
                //}

            }
        }


        sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px'>");
        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th colspan='8' style='background-color:#ccc;'>");
        sb.AppendLine(" 検査表");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");
        sb.AppendLine(" <tr>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 商品");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine(t_check_row["syouhin_cd"].ToString());
        sb.AppendLine(" </td>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 作番");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine(t_check_row["make_no"].ToString());
        sb.AppendLine(" </td>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 仮作番");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine(t_check_row["shunwei"].ToString());
        sb.AppendLine(" </td>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 検査日");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine(Convert.ToDateTime(t_check_row["chk_date"]).ToString("yyyy/MM/dd"));
        sb.AppendLine(" </td>");

        sb.AppendLine(" </tr>");




        sb.AppendLine(" <tr>");
        sb.AppendLine(" <th colspan='8' style='background-color:#ccc;'>");
        sb.AppendLine(" &nbsp;");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");


        sb.AppendLine(" <tr>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" &nbsp;");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine("&nbsp;");
        sb.AppendLine(" </td>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" &nbsp;");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine("&nbsp;");
        sb.AppendLine(" </td>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 検査回数");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine(t_check_row["chk_kaisuu"].ToString());
        sb.AppendLine(" </td>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 検査者");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <td>");
        sb.AppendLine(t_check_row["chk_sya_name"].ToString());
        sb.AppendLine(" </td>");

        sb.AppendLine(" </tr>");

        sb.AppendLine("</table>");


        //http://10.160.192.114/ZX_CHK/Img.aspx
        // string str = new string((byte[])pic);

        sb.AppendLine("<div style='width:900px; border:1px solid #ccc;font-size:12px'>");
        sb.AppendLine("<img src=\"data:image/jpeg;base64," + pic + "\" alt='my img'>");
        sb.AppendLine("</div>");
        sb.AppendLine("<table style='width:900px; border:1px solid #ccc;font-size:12px'>");
        sb.AppendLine(" <tr>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" no");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 工程");
        sb.AppendLine(" </th>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 検査項目");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 検査基準");
        sb.AppendLine(" </th>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 検査機器");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 次数");
        sb.AppendLine(" </th>");

        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 输入值");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 检查结果");
        sb.AppendLine(" </th>");
        sb.AppendLine(" <th style='background-color:#ccc;'>");
        sb.AppendLine(" 备考");
        sb.AppendLine(" </th>");
        sb.AppendLine(" </tr>");



        for (int i = 0; i < dtMs.Rows.Count; i++)
        {
            sb.AppendLine(" <tr>");
            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["no"].ToString());
            sb.AppendLine(" </td>");
            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["project_name"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["chk_name"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["describe"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["chk_machine_name"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["kaisuu"].ToString());
            sb.AppendLine(" </td>");

            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["in_1"].ToString());
            sb.AppendLine(" </td>");

            if (dtMs.Rows[i]["result"].ToString() == "OK")
            {
                sb.AppendLine(" <td  style='background-color:#b6ff00;'>");
                sb.AppendLine(dtMs.Rows[i]["result"].ToString());
                sb.AppendLine(" </td>");
            }
            else
            {
                sb.AppendLine(" <td>");
                sb.AppendLine(dtMs.Rows[i]["result"].ToString());
                sb.AppendLine(" </td>");
            }






            sb.AppendLine(" <td>");
            sb.AppendLine(dtMs.Rows[i]["mark"].ToString());
            sb.AppendLine(" </td>");


            sb.AppendLine(" <tr>");
        }

        sb.AppendLine("</table>");

        sb.AppendLine("<br>");
        sb.AppendLine("<hr>");
        return sb.ToString();

    }

    string GetPic(string pic_id)
    {
        StringBuilder sb = new StringBuilder();
        MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn("ZX_CHK_114"));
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

    DataTable Get_t_check(string make_no, string key_syouhin_cd, string kari_make_no, string stDate, string edDate)
    {
        string sql = "SELECT * from t_check where 1=1 ";

        if (kari_make_no != "")
        {
            sql = sql + " and shunwei='" + kari_make_no + "'";
        }
        if (key_syouhin_cd != "")
        {
            sql = sql + " and syouhin_cd='" + key_syouhin_cd + "'";
        }
        if (make_no != "")
        {
            sql = sql + " and make_no='" + make_no + "'";
        }

        if (stDate != "")
        {
            sql = sql + " and CONVERT(varchar(100), chk_date, 111)>='" + Convert.ToDateTime(stDate).ToString("yyyy/MM/dd") + "'";
        }

        if (edDate != "")
        {
            sql = sql + " and CONVERT(varchar(100), chk_date, 111)<='" + Convert.ToDateTime(edDate).ToString("yyyy/MM/dd") + "'";
        }

        MsSqlserver msServ = new MsSqlserver(WebService_MsSqlserver.GetConn("ZX_CHK_114"));
        DataTable dt = msServ.ExecuteDataTable(sql, CommandType.Text, null);

        return dt;


    }

    protected void btnSyuxturyoku_Click(object sender, EventArgs e)
    {
        Sel(this.tbxMake_no.Text, this.tbxSyouhinCd.Text, this.tbxKariMake_no.Text, tbxStDate.Text, tbxEdDate.Text);
    }
}