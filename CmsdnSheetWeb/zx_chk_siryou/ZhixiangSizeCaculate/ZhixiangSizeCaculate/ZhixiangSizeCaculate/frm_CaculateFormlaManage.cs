using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Linq;
using System.Text;
using System.Windows.Forms;

namespace ZhixiangSizeCaculate
{
    public partial class frm_CaculateFormlaManage : Form
    {
        clsManage cls = new clsManage();
        public frm_CaculateFormlaManage()
        {
            InitializeComponent();
        }

        private void frm_CaculateFormlaManage_Load(object sender, EventArgs e)
        {
            dataBind();
        }


        private void dataBind()
        {
            cls.getCaAll();
            var q = cls.listCa.Take(0);

            if (!string.IsNullOrEmpty(this.txt_Xingfan.Text.Trim()))
                q = cls.listCa.Where(r => r.xingfan.Contains(this.txt_Xingfan.Text.Trim())).ToList();
            else
                q = cls.listCa;

            this.dgv.DataSource = q.OrderBy(r => r.xingfan).ToList() ;
            this.lbl_Infor.Text = $"共检出数据 {q.Count()} 条";
        }

        private void btn_Search_Click(object sender, EventArgs e)
        {
            dataBind();
        }

        private void dgv_CellClick(object sender, DataGridViewCellEventArgs e)
        {

        }

        private void dgv_CellDoubleClick(object sender, DataGridViewCellEventArgs e)
        {
            if (e.RowIndex < 0 || e.ColumnIndex < 0)
                return;

            frm_CaculateFormla_Dialog ca = new frm_CaculateFormla_Dialog();
            ca.xingfan = dgv.Rows[e.RowIndex].Cells["Colxingfan"].Value.ToString();
            ca.sapXingfan = dgv.Rows[e.RowIndex].Cells["Colsapxingfan"].Value.ToString();
            ca.sizeType = dgv.Rows[e.RowIndex].Cells["ColsizeType"].Value.ToString();
            ca.caculateIndexNo = dgv.Rows[e.RowIndex].Cells["ColcaculateIndexNo"].Value.ToString();
            ca.caculateCondition = dgv.Rows[e.RowIndex].Cells["ColcaculateCondition"].Value.ToString();
            ca.CaculateFormlua = dgv.Rows[e.RowIndex].Cells["ColCaculateFormlua"].Value.ToString();
            ca.ShowDialog();



            dataBind();
        }

        private void btn_NewSizeCa_Click(object sender, EventArgs e)
        {
            frm_CaculateFormla_Dialog frm = new frm_CaculateFormla_Dialog();
            frm.ShowDialog();

            dataBind();
        }
    }
}
