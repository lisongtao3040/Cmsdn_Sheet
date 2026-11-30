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
    public partial class frm_SizeCaculate : Form
    {
        public frm_SizeCaculate()
        {
            InitializeComponent();
        }

        private void lkl_FilePath_Click(object sender, EventArgs e)
        {
            string filePath = SelectFile(" Excel文件|*.*");
            if (string.IsNullOrEmpty(filePath))
            {
                MessageBox.Show("请选择EXCEL文件", "提示");
                return;
            }
            this.lkl_FilePath.Text = filePath;
        }

        /// <summary>
        /// 选择一个文件
        /// </summary>
        /// <param name="filter">如果需要筛选txt文件（"Files (*.txt)|*.txt"）</param>
        /// <returns></returns>
        public static string SelectFile(string filter = null)
        {
            string path = string.Empty;
            OpenFileDialog openFileDialog = new OpenFileDialog();
            if (filter == null)
            {
                filter = "Files (*.*)|*.*";//如果需要筛选txt文件（"Files (*.txt)|*.txt"）
            };
            if (filter != null)
            {
                openFileDialog.Filter = filter;
            }
            var result = openFileDialog.ShowDialog();
            if (result == DialogResult.OK)
            {
                path = openFileDialog.FileName;
            }
            return path;
        }

        private void btn_Start_Click(object sender, EventArgs e)
        {
            if (this.lkl_FilePath.Text == "" || this.lkl_FilePath.Text == "请选择计划文件")
            { MessageBox.Show("请先选择计划文件", "提示"); return; }

            clsExcel cls= new clsExcel();
            cls.ca(this.lkl_FilePath.Text);
            MessageBox.Show("处理OK","提示");
        }

        private void btn_Manage_Click(object sender, EventArgs e)
        {
            frm_CaculateFormlaManage frm = new frm_CaculateFormlaManage();
            frm.ShowDialog();
        }
    }
}
