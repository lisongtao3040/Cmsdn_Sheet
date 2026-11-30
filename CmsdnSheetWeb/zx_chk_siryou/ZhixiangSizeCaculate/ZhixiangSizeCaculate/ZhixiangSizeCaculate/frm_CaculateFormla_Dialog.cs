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
    public partial class frm_CaculateFormla_Dialog : Form
    {

        public string xingfan { get; set; }
        public string sapXingfan { get; set; }
        public string sizeType { get; set; }
        public string caculateIndexNo { get; set; }
        public string caculateCondition { get; set; }
        public string CaculateFormlua { get; set; }


        dalAll dal = new dalAll();

        public frm_CaculateFormla_Dialog()
        {
            InitializeComponent();


        }

        private void btn_Search_Click(object sender, EventArgs e)
        {
            if(string.IsNullOrEmpty(txt_CaculateFormula.Text.Trim()))
            {
                MessageBox.Show("公式不可以为空");
                return;
            }

            if (string.IsNullOrEmpty(txt_Xingfan.Text.Trim()))
            {
                MessageBox.Show("型番不可以为空");
                return;
            }
            if (string.IsNullOrEmpty(txt_Sapxingfan.Text.Trim()))
            {
                MessageBox.Show("SAP型番不可以为空");
                return;
            }


            M_sizeCaculate el = new M_sizeCaculate();
            el.xingfan = this.txt_Xingfan.Text.Trim();
            el.sapxingfan = this.txt_Sapxingfan.Text.Trim();
            el.sizeType = this.cbox_SizeType.Text.Trim();
            el.caculateIndexNo = Convert.ToInt16(this.txt_IndexNo.Text.Trim());
            el.caculateCondition = this.txt_CacuCondition.Text.Trim();
            el.CaculateFormlua = this.txt_CaculateFormula.Text.Trim();


            if (dal.updateCaculate(el) == 1)
                MessageBox.Show("OK");
            else
                MessageBox.Show("some wrong oc");
            

        }

        private void frm_CaculateFormla_Dialog_Load(object sender, EventArgs e)
        {
            if(string.IsNullOrEmpty(sapXingfan))
            {

            }
            else
            {
                this.txt_Xingfan.Text = xingfan;
                this.txt_Sapxingfan.Text = sapXingfan;
                this.txt_IndexNo.Text = caculateIndexNo;
                this.txt_CacuCondition.Text = caculateCondition;
                this.txt_CaculateFormula.Text = CaculateFormlua;

                this.cbox_SizeType.Text = sizeType;

                this.txt_Sapxingfan.Enabled = false;
                this.txt_IndexNo.Enabled = false;
                this.cbox_SizeType.Enabled = false;
            }




        }
    }
}
