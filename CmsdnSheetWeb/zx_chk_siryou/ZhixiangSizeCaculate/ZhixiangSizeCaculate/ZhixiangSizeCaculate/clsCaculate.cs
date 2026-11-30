using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace ZhixiangSizeCaculate
{
    public class clsCaculate
    {
        List<M_sizeCaculate> listMod = new List<M_sizeCaculate>();
        List<clsPlan> listPlan = new List<clsPlan>();

        /// <summary>
        /// 取得所有公式
        /// </summary>



        public void MakePlan()
        {
            /*neiH	1		105
                neiW	1		128
                neiL	1	{DW}+342>={DH}	{DW}+388

                neiL	2	{DW}+342<{DH}	{DH}+46
                654+342<1985  1985+46=2031
            */
            listPlan = new List<clsPlan>();
            clsPlan el = new clsPlan();
            el.xingfan = "WDDDCHFZLW3AABHL";
            el.make_no = "CP20211209000562";
            el.q_w = 726;
            el.q_l = 2145;
            el.dh = 1985;
            el.dw = 654;
            el.listCa = listMod.Where(r => r.sapxingfan == el.xingfan).ToList();
            listPlan.Add(el);
            //el.caculate("neiL");


        }

        public void Start()
        {
            foreach(clsPlan pl in listPlan)
            {
                pl.Caculate();
            }
        }

    }
}
