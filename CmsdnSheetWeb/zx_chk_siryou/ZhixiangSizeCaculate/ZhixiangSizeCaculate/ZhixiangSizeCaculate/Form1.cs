using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace ZhixiangSizeCaculate
{
    public partial class Form1 : Form
    {
        public Form1()
        {
            InitializeComponent();
        }

        private void button1_Click(object sender, EventArgs e)
        {
            clsCaculate cls = new clsCaculate();
           // cls.getCa();
            cls.MakePlan();
            cls.Start();

            //clsPlan pp = new clsPlan();
            //pp.MakePlan();
            //ca("3>4");



        }


        public decimal ca(string caFormula)
        {
            decimal re = 0;
            //{DW}+22   {DH}+120
            //string formula = caFormula.Replace("{DW}", dw.ToString());
            //formula = caFormula.Replace("{DH}", dh.ToString());
            //formula = caFormula.Replace("{DW}", dw.ToString());
            object result = new DataTable().Compute(caFormula, "");
            re = decimal.Parse(result + "");
            return re;
        }


    }
}
