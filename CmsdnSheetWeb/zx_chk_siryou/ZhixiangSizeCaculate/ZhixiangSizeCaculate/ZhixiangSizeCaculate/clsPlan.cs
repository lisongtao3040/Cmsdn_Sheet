using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;

namespace ZhixiangSizeCaculate
{
    public class clsPlan
    {
        public List<M_sizeCaculate> listCa = new List<M_sizeCaculate>();

        public clsPlan()
        {
            q_w = 0;
            q_l = 0;
            dh = 0;
            dw = 0;
            h = 0;
            w = 0;
            l = 0;
            suu = 0;
            ding_suu = 0;
            zb_suu = 0;
            t = 0;
        }

        public int row { get; set; }


        /// <summary>
        /// 报工号（作番）
        /// </summary>
        public string make_no { get; set; }




        /// <summary>
        /// SAP纸箱CD
        /// </summary>
        public string xingfan { get; set; }

        /// <summary>
        /// 切斷/展開W
        /// </summary>
        public decimal q_w { get; set; }


        /// <summary>
        /// 切斷/展開L
        /// </summary>
        public decimal q_l { get; set; }

        /// <summary>
        /// dh
        /// </summary>
        public decimal dh { get; set; }

        /// <summary>
        /// dw
        /// </summary>
        public decimal dw { get; set; }

        /// <summary>
        /// 內寸ｈ
        /// </summary>
        public decimal h { get; set; }

        /// <summary>
        /// 內寸w
        /// </summary>
        public decimal w { get; set; }

        /// <summary>
        /// 內寸l
        /// </summary>
        public decimal l { get; set; }

        /// <summary>
        /// 记录处理结果用
        /// </summary>
        public string msg { get; set; }


        /*20220302对应改板*/
        /// <summary>
        /// 纸箱数量
        /// </summary>
        public int suu { get; set; }

        /// <summary>
        /// 丁数
        /// </summary>
        public int ding_suu { get; set; }

        /// <summary>
        /// 纸板数量
        /// </summary>
        public int zb_suu { get; set; }

        /// <summary>
        /// 厚度
        /// </summary>
        public int t { get; set; }

        /// <summary>
        /// SAP纸板(+RK)
        /// </summary>
        public string syouhin_cd { get; set; }

        public decimal y_w { get; set; }
        public decimal y_l { get; set; }

        /// <summary>
        /// 记录改板处理结果用
        /// </summary>
        public string msgChange { get; set; }



        public void Caculate()
        {
            //int i;
            //if (this.xingfan == "WDDDCHAZZW3AAAXL")
            //    i = 1;

            try
            {
                _caculate("neiL");
                _caculate("neiH");
                _caculate("neiW");
                /*20210113追加*/
                _caculate("q_w");
                _caculate("q_l");
                this.msg = "OK";
            }
            catch
            {
                this.msg = "计算时发生不可预知的错误";
            }

        }

        private  void _caculate(string sizeType)
        {
            var q = listCa.Where(r => r.sizeType == sizeType).ToList();
            if (!q.Any())
                return;

            else if(q.Count==1)
            {
                //没有条件,直接计算
                if (string.IsNullOrEmpty(q.FirstOrDefault().caculateCondition))
                {
                    _ca(q.FirstOrDefault().CaculateFormlua,sizeType); 
                }

            }
            else
            {
                foreach(M_sizeCaculate el in q)
                {
                    if(string.IsNullOrEmpty(el.caculateCondition))
                    {
                        _ca(el.CaculateFormlua, sizeType);
                        return;
                    }
                    if (_conditionCheck(el.caculateCondition))
                    {
                        _ca(el.CaculateFormlua, sizeType);
                        return;
                    }
                }
            }
        }

        private  void _ca(string caFormula, string sizeType )
        {
            decimal re = 0;
            //{DW}+22   {DH}+120
            string formula = caFormula;

            for (int i = 0; i <= 9; i++)
            {
                formula = formula.Replace(i + "DH", i + "*DH");
                formula = formula.Replace(i + "DW", i + "*DW");
                formula = formula.Replace(i + "h", i + "*h");
                formula = formula.Replace(i + "w", i + "*w");
                formula = formula.Replace(i + "l", i + "*l");


            }




            formula= formula.Replace("DW", dw.ToString());
            formula = formula.Replace("DH", dh.ToString());
            formula = formula.Replace("h", h.ToString());
            formula = formula.Replace("w", w.ToString());
            formula = formula.Replace("l", l.ToString());
            //formula = caFormula.Replace("{DW}", dw.ToString());
            object result = new DataTable().Compute(formula, "");
            re= decimal.Parse(result + "");
            switch (sizeType)
            {
                case "neiL":
                    this.l = re;
                    break;
                case "neiH":
                    this.h = re;
                    break;
                case "neiW":
                    this.w = re;
                    break;
                case "q_w":
                    this.q_w = re;
                    break;
                case "q_l":
                    this.q_l = re;
                    break;
            }
        }

        private  bool _conditionCheck(string caCondition)
        {
            //{DW}+22   {DH}+120
            string formula = caCondition.Replace("DW", dw.ToString());
            formula = formula.Replace("DH", dh.ToString());
            formula = formula.Replace("h", h.ToString());
            formula = formula.Replace("w", w.ToString());
            formula = formula.Replace("l", l.ToString());
            //formula = caFormula.Replace("{DW}", dw.ToString());
            //if(1900 >= 1800 && 1900 <= 2023)
            //{

            //}
            //formula = "724+202<1860";
            object result = new DataTable().Compute(formula, "");
            
            return (bool)result;
        }



    }
}
