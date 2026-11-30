using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using System.Linq;
using System.Text;
using System.Web;
using System.Web.UI;
using System.Web.UI.WebControls;

public partial class RW_LINE : System.Web.UI.Page
{

    // var string connectionString = "Data Source=10.160.200.39; Initial Catalog=RW_CHK_NEW;Persist Security Info=True;User ID=sa;Password=lixil@2014;";
    string connectionString = WebService_MsSqlserver.GetConn("GKL_CHK_114");


    protected void Page_Load(object sender, EventArgs e)
    {
        if (!IsPostBack)
        {
            BindMs();
        }
    }


    void BindMs()
    {
        string line_cd = Request.QueryString["line_cd"];
        MsSqlserver msServ = new MsSqlserver(connectionString);
        DataTable dt = msServ.ExecuteDataTable("SELECT* FROM m_line where line_cd='" + line_cd + "'", CommandType.Text, null);
        gvMs.DataSource = dt;
        gvMs.DataBind();

        for (int i = 0; i <= dt.Rows.Count - 1; i++)
        {
            Image tbxqian = (Image)gvMs.Rows[i].FindControl("tbxqian");
            if (dt.Rows[i]["qian"] != null && !(dt.Rows[i]["qian"] is DBNull))
            {
                // 获取当前行的数据
                byte[] imageData = (byte[])dt.Rows[i]["qian"];
                // 将二进制数据转为 Base64 字符串
                string base64String = Convert.ToBase64String(imageData);
                tbxqian.ImageUrl = "data:image/jpeg;base64," + base64String; // 根据实际格式调
            }



            Image tbxchengren = (Image)gvMs.Rows[i].FindControl("tbxchengren");
            if (dt.Rows[i]["chengren"] != null && !(dt.Rows[i]["chengren"] is DBNull))
            {
                // 获取当前行的数据
                byte[] imageData = (byte[])dt.Rows[i]["chengren"];
                // 将二进制数据转为 Base64 字符串
                string base64String = Convert.ToBase64String(imageData);
                tbxchengren.ImageUrl = "data:image/jpeg;base64," + base64String; // 根据实际格式调
            }


            Image tbxshencha = (Image)gvMs.Rows[i].FindControl("tbxshencha");
            if (dt.Rows[i]["shencha"] != null && !(dt.Rows[i]["shencha"] is DBNull))
            {
                // 获取当前行的数据
                byte[] imageData = (byte[])dt.Rows[i]["shencha"];
                // 将二进制数据转为 Base64 字符串
                string base64String = Convert.ToBase64String(imageData);
                tbxshencha.ImageUrl = "data:image/jpeg;base64," + base64String; // 根据实际格式调
            }



            Image tbxqueren = (Image)gvMs.Rows[i].FindControl("tbxqueren");
            if (dt.Rows[i]["queren"] != null && !(dt.Rows[i]["queren"] is DBNull))
            {
                // 获取当前行的数据
                byte[] imageData = (byte[])dt.Rows[i]["queren"];
                // 将二进制数据转为 Base64 字符串
                string base64String = Convert.ToBase64String(imageData);
                tbxqueren.ImageUrl = "data:image/jpeg;base64," + base64String; // 根据实际格式调
            }
        }
    }



    protected void btnUpdate_Click(object sender, EventArgs e)
    {
        try
        {


            MsSqlserver msServ = new MsSqlserver(connectionString);
            StringBuilder sb = new StringBuilder();
            sb.AppendLine("UPDATE m_line SET ");
            sb.AppendLine("cj_suu = " + this.tbxcj_suu.Text + "");
            sb.AppendLine(",qianTxt = '" + this.tbxqianTxt.Text + "'");

            if (flqian.HasFiles) sb.AppendLine(", qian = @qian");
            if (flchengren.HasFiles) sb.AppendLine(", chengren = @chengren");
            if (flshencha.HasFiles) sb.AppendLine(", shencha = @shencha");
            if (flqueren.HasFiles) sb.AppendLine(", queren = @queren");

            sb.AppendLine(", upd_user = '" + this.tbxUserId.Text + "'");
            sb.AppendLine(", upd_date = getdate()");
            //sb.AppendLine(", ins_user = '" + this.tbxUserId.Text + "'");
            //sb.AppendLine(", ins_date = getdate()");
            sb.AppendLine("WHERE 1=1");
            sb.AppendLine("AND line_cd = '" + this.tbxline_cd.Text + "' ");
            //sb.AppendLine("AND line_name = '" + this.tbxline_name.Text + "' ");
            //sb.AppendLine("AND department_cd = '" + this.tbxdepartment_cd.Text + "' ");

            using (SqlConnection conn = new SqlConnection(connectionString))
            {
                string query = sb.ToString();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    if (flqian.HasFiles) cmd.Parameters.AddWithValue("@qian", flqian.FileBytes);
                    if (flchengren.HasFiles) cmd.Parameters.AddWithValue("@chengren", flchengren.FileBytes);
                    if (flshencha.HasFiles) cmd.Parameters.AddWithValue("@shencha", flshencha.FileBytes);
                    if (flqueren.HasFiles) cmd.Parameters.AddWithValue("@queren", flqueren.FileBytes);

                    conn.Open();
                    cmd.ExecuteNonQuery();
                }
            }


            BindMs();

        }
        catch (Exception e1)
        {
            Response.Write(e1.Message);
        }


    }

    protected void btnInsert_Click(object sender, EventArgs e)
    {
        try
        {
            MsSqlserver msServ = new MsSqlserver(connectionString);
            StringBuilder sb = new StringBuilder();
            sb.AppendLine("INSERT INTO m_line  ");
            sb.AppendLine("([line_cd]");
            sb.AppendLine(",[line_name]");
            sb.AppendLine(",[department_cd]");
            sb.AppendLine(",[cj_suu]");
            sb.AppendLine(",[qianTxt]");
            if (flqian.HasFiles) sb.AppendLine(",[qian]");
            if (flchengren.HasFiles) sb.AppendLine(",[chengren]");
            if (flshencha.HasFiles) sb.AppendLine(",[shencha]");
            if (flqueren.HasFiles) sb.AppendLine(",[queren]");
            sb.AppendLine(",[upd_user]");
            sb.AppendLine(",[upd_date]");
            sb.AppendLine(",[ins_user]");
            sb.AppendLine(",[ins_date])");
            sb.AppendLine("VALUES(");

            sb.AppendLine("'" + this.tbxline_cd.Text + "'");
            sb.AppendLine(",'" + this.tbxline_name.Text + "'");
            sb.AppendLine(",'" + this.tbxdepartment_cd.Text + "'");
            sb.AppendLine("," + this.tbxcj_suu.Text + "");
            sb.AppendLine(",'" + this.tbxqianTxt.Text + "'");
            if (flqian.HasFiles) sb.AppendLine(",  @qian");
            if (flchengren.HasFiles) sb.AppendLine(",  @chengren");
            if (flshencha.HasFiles) sb.AppendLine(",  @shencha");
            if (flqueren.HasFiles) sb.AppendLine(",  @queren");
            sb.AppendLine(",'" + this.tbxUserId.Text + "'");
            sb.AppendLine(", getdate()");
            sb.AppendLine(",'" + this.tbxUserId.Text + "'");
            sb.AppendLine(", getdate()");

            sb.AppendLine(")");



            using (SqlConnection conn = new SqlConnection(connectionString))
            {
                string query = sb.ToString();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    if (flqian.HasFiles) cmd.Parameters.AddWithValue("@qian", flqian.FileBytes);
                    if (flchengren.HasFiles) cmd.Parameters.AddWithValue("@chengren", flchengren.FileBytes);
                    if (flshencha.HasFiles) cmd.Parameters.AddWithValue("@shencha", flshencha.FileBytes);
                    if (flqueren.HasFiles) cmd.Parameters.AddWithValue("@queren", flqueren.FileBytes);

                    conn.Open();
                    cmd.ExecuteNonQuery();
                }
            }
            BindMs();
        }
        catch (Exception e1)
        {
            Response.Write(e1.Message);
        }

    }

    protected void btnDelete_Click(object sender, EventArgs e)
    {
        try
        {
            string line_cd = this.tbxline_cd.Text;
            string line_name = this.tbxline_name.Text;
            string department_cd = this.tbxdepartment_cd.Text;

            StringBuilder sb = new StringBuilder();
            sb.AppendLine("DELETE FROM m_line ");
            sb.AppendLine("WHERE 1=1");
            sb.AppendLine("AND line_cd = '" + this.tbxline_cd.Text + "' ");
            sb.AppendLine("AND line_name = '" + this.tbxline_name.Text + "' ");
            sb.AppendLine("AND department_cd = '" + this.tbxdepartment_cd.Text + "' ");


            string query = sb.ToString();
            using (SqlConnection conn = new SqlConnection(connectionString))
            {
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    conn.Open();
                    cmd.ExecuteNonQuery();
                }
            }

            BindMs();

        }
        catch (Exception e1)
        {
            Response.Write(e1.Message);
        }

    }

}