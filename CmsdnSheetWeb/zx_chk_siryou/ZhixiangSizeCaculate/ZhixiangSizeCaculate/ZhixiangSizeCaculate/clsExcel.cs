using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using OfficeOpenXml;
using System.Data;
using System.IO;
using System.Collections;


namespace ZhixiangSizeCaculate
{
    public class clsExcel
    {

        dalAll dal = new dalAll();

        const int toleranceMin = -5;
        const int toleranceMax = 10;

        Hashtable hsCol = new Hashtable();
        List<M_sizeCaculate> listCa = new List<M_sizeCaculate>();
        List<clsPlan> listPlan = new List<clsPlan>();
        List<M_zhibanForChange> listChange = new List<M_zhibanForChange>();
        List<clsDATACnJp> listZx = new List<clsDATACnJp>();
        List<string> listNoChange = new List<string>();//不进行改板运算的纸箱

        int dataStartRow = 16;
        string sheetName = "CheckPlan";
        string sheetDATACnJp = "DATACnJp";

        public void ca(string fileFullName)
        {
            hsColSet();
            getCa();
            ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
            FileInfo file = new FileInfo(fileFullName);
            using (ExcelPackage package = new ExcelPackage(file))
            {
                //特寸型番取得
                GetTeCunXingfanDic();

                //不进行改板计算的纸箱CODE
                listNoChange = dal.getNoChangeList();


                ExcelWorksheet sh = package.Workbook.Worksheets[sheetName];
                ExcelWorksheet shDATACnJp = package.Workbook.Worksheets[sheetDATACnJp];
                #region getPlan
                _getPlan(sh);
                _getDATACnJp(shDATACnJp);
                #endregion

                //设定尺寸计算公式
                setCa();

                #region 计算尺寸
                _StartCaculate();
                #endregion

                #region 改板
                _getZhibanForChange();
                _ChangeZhiban();
                #endregion

                #region output
                _output(sh);
                #endregion

                package.Save();
            }
        }

        #region 数据读取

        private void hsColSet()
        {
            hsCol = new Hashtable();
            hsCol.Add("make_no", 2);
            hsCol.Add("xingfan", 4);
            hsCol.Add("q_w", 11);
            hsCol.Add("q_l", 12);
            hsCol.Add("dh", 17);
            hsCol.Add("dw", 18);
            hsCol.Add("h", 19);
            hsCol.Add("w", 20);
            hsCol.Add("l", 21);
            hsCol.Add("msg", 32);


            //20220302 追加  
            hsCol.Add("suu", 6);
            hsCol.Add("ding_suu", 7);
            hsCol.Add("zb_suu", 8);
            hsCol.Add("syouhin_cd", 13);
            hsCol.Add("y_w", 15);
            hsCol.Add("y_l", 16);

            hsCol.Add("t", 25);
            hsCol.Add("msgChange", 33);

            //DATACnJp
            hsCol.Add("zxCD", 3);//SAP纸箱CD
            hsCol.Add("zxq_w", 4);//纸箱W
            hsCol.Add("zxq_l", 5);//纸箱L


        }

        Dictionary<string, string> TeCunXingfanDic = new Dictionary<string, string>();
        private void GetTeCunXingfanDic()
        {
            TeCunXingfanDic.Add("WDDDCHCZKMGAAAXX", "");
            TeCunXingfanDic.Add("WDDDCHCZKW3AAAXX", "");
            TeCunXingfanDic.Add("WDDDCHCZKW3ACAXL", "");
            TeCunXingfanDic.Add("WDDDCHCZKW3ACAXR", "");
            TeCunXingfanDic.Add("WDDDCHCZNW3AABA", "");
            TeCunXingfanDic.Add("WDDDCHFZLW3AABHL", "");
            TeCunXingfanDic.Add("WDDDCHFZLW3AABHR", "");
            TeCunXingfanDic.Add("WDDDCHFZLW3AABXZ", "");
            TeCunXingfanDic.Add("WDDDCHFZRMAAABXX", "");
            TeCunXingfanDic.Add("WDDDCHFZUW3AABHL", "");
            TeCunXingfanDic.Add("WDDDCHFZUW3AABHR", "");
            TeCunXingfanDic.Add("WDDDCHFZUW3AABXZ", "");
            TeCunXingfanDic.Add("WDDDDLCZKT2A", "");
            TeCunXingfanDic.Add("WDDDDLCZKT2BL", "");
            TeCunXingfanDic.Add("WDDDDLCZKT2BR", "");
            TeCunXingfanDic.Add("WDDDDLCZKW4A", "");
            TeCunXingfanDic.Add("WDDDDLCZKW4BL", "");
            TeCunXingfanDic.Add("WDDDDLCZKW4BR", "");
            TeCunXingfanDic.Add("WDDDDLJZDW31AAYL", "");
            TeCunXingfanDic.Add("WDDDDLJZDW32AAYL", "");
            TeCunXingfanDic.Add("WDDDDLJZLW1AAL", "");
            TeCunXingfanDic.Add("WDDDDLJZQW31AAYL", "");
            TeCunXingfanDic.Add("WDDDDLJZQW32AAYL", "");
            TeCunXingfanDic.Add("WDDDDLJZRMKBAA", "");
            TeCunXingfanDic.Add("WDDDDLJZRW1CB", "");
            TeCunXingfanDic.Add("WDDDDLJZRW1DBL", "");
            TeCunXingfanDic.Add("WDDDDLJZRW1DBR", "");
            TeCunXingfanDic.Add("WDDDDLJZSW1AAL", "");
            TeCunXingfanDic.Add("WDDDDLJZSW1AAR", "");
            TeCunXingfanDic.Add("WDDDDLJZUW1AA", "");
            TeCunXingfanDic.Add("WDDDDLJZC4FAAAA", "");
            TeCunXingfanDic.Add("WDDDDLJZDM3FAABA", "");
            TeCunXingfanDic.Add("WDDDDLJZDM4FAAAA", "");
            TeCunXingfanDic.Add("WDDDDLJZDM4FAABA", "");
            TeCunXingfanDic.Add("WDDDDLJZLMFAABYB", "");
            TeCunXingfanDic.Add("WDDDDL6ZDM3MAAB", "");
            TeCunXingfanDic.Add("WDDDDL6ZLMMAAB", "");
            TeCunXingfanDic.Add("WDDDCHAZCMFAAAXX", "");
            TeCunXingfanDic.Add("WDDDCHAZCMFAABXX", "");
            TeCunXingfanDic.Add("WDDDCHAZDMFAAAXX", "");
            TeCunXingfanDic.Add("WDDDCHAZQMFAAAXX", "");
            TeCunXingfanDic.Add("WDDDCHAZQMFAABXX", "");
            TeCunXingfanDic.Add("WDDDCHCZNMYCAAXX", "");
            TeCunXingfanDic.Add("WDDDCHCZNMYCABXX", "");
            TeCunXingfanDic.Add("WDDDCHFZLMAAABXX", "");
            TeCunXingfanDic.Add("WDDDDLJZLMFAABYA", "");
            TeCunXingfanDic.Add("WDDDCHHZAMAAAA", "");
            TeCunXingfanDic.Add("WDDDCHHZAMAAAB", "");
            TeCunXingfanDic.Add("WDDDCHHZDMAAAA", "");
            TeCunXingfanDic.Add("WDDDCHHZDMAAAB", "");
            TeCunXingfanDic.Add("WDDDCHHZFMAAAA", "");
            TeCunXingfanDic.Add("WDDDCHHZFMAAAB", "");
            TeCunXingfanDic.Add("WDDDCHLZUMKKAA", "");
            TeCunXingfanDic.Add("WDDDCHLZUMKKAB", "");
            TeCunXingfanDic.Add("WDDDCHLZDW1BAA", "");
            TeCunXingfanDic.Add("WDDDCHLZDW1BAB", "");
            TeCunXingfanDic.Add("WDDDCHLZDW2BAA", "");
            TeCunXingfanDic.Add("WDDDCHLZDW2BAB", "");
            TeCunXingfanDic.Add("WDDDCHLZUW3BAB", "");
            TeCunXingfanDic.Add("WDDDCHMZYUU3BB", "");
            TeCunXingfanDic.Add("WDDDCHHZAW5AAA", "");
            TeCunXingfanDic.Add("WDDDCHHZAW5AABL", "");
            TeCunXingfanDic.Add("WDDDCHHZAW5AABR", "");
            TeCunXingfanDic.Add("WDDDCHHZBW5AAAL", "");
            TeCunXingfanDic.Add("WDDDCHHZBW5AAAR", "");
            TeCunXingfanDic.Add("WDDDCHHZBW6AAAL", "");
            TeCunXingfanDic.Add("WDDDCHHZBW6AAAR", "");
            TeCunXingfanDic.Add("WDDDCHHZWW7AAX", "");
            TeCunXingfanDic.Add("WDDDCHHZAW5NAA", "");
            TeCunXingfanDic.Add("WDDDCHHZAW5NABL", "");
            TeCunXingfanDic.Add("WDDDCHHZAW5NABR", "");
            TeCunXingfanDic.Add("WDDDCHHZBW5NABL", "");
            TeCunXingfanDic.Add("WDDDCHHZBW5NABR", "");
            TeCunXingfanDic.Add("WDDDCHAZRMFAABXX", "");
            TeCunXingfanDic.Add("WDDDCHAZZW3AAAXL", "");
            TeCunXingfanDic.Add("WDDDCHAZZW3AAAXR", "");
            TeCunXingfanDic.Add("WDDDCHAZZH6EABXL", "");
            TeCunXingfanDic.Add("WDDDCHAZZH6EABXR", "");
            TeCunXingfanDic.Add("WDDDCHAZZH1EABXL", "");
            TeCunXingfanDic.Add("WDDDCHAZZH1EABXR", "");
            TeCunXingfanDic.Add("WDDDCHAZZH5EABXL", "");
            TeCunXingfanDic.Add("WDDDCHAZZH5EABXR", "");
            TeCunXingfanDic.Add("WDDDCHAZRH7EBBXL", "");
            TeCunXingfanDic.Add("WDDDCHAZRH7EBBXR", "");
            TeCunXingfanDic.Add("WDDDCHAZXW3AACXL", "");
            TeCunXingfanDic.Add("WDDDCHAZXW3AACXR", "");
            TeCunXingfanDic.Add("WDDDCHAZYW3AACXL", "");
            TeCunXingfanDic.Add("WDDDCHAZYW3AACXR", "");
            TeCunXingfanDic.Add("WDDDCHAZDH3CACXL", "");
            TeCunXingfanDic.Add("WDDDCHAZDW1AACXL", "");
            TeCunXingfanDic.Add("WDDDCHAZDW1AACXR", "");
            TeCunXingfanDic.Add("WDDDCHAZDW2AACXL", "");
            TeCunXingfanDic.Add("WDDDCHAZDW2AACXR", "");
            TeCunXingfanDic.Add("WDDDCHAZGW1AABXT", "");
            TeCunXingfanDic.Add("WDDDCHAZXMFKACYA", "");
            TeCunXingfanDic.Add("WDDDCHAZDMFAACXD", "");


        }


        private void _getPlan(ExcelWorksheet sh)
        {
            int row = dataStartRow;
            //型番列不为空
            while (!string.IsNullOrEmpty(sh.Cells[row, (int)hsCol["xingfan"]].Text))
            {
                clsPlan plan = new clsPlan();
                plan.msg = "";
                decimal d = 0;
                int i = 0;
                bool bl = false;




                /*先判断DH DW,如果无法转换或为为，或者空，跳过 20220302 注*/
                //if (string.IsNullOrEmpty(sh.Cells[row, (int)hsCol["dh"]].Text) || sh.Cells[row, (int)hsCol["dh"]].Value.ToString().Trim() == "0")
                //{ row++; continue; }
                //if (string.IsNullOrEmpty(sh.Cells[row, (int)hsCol["dw"]].Text) || sh.Cells[row, (int)hsCol["dw"]].Value.ToString().Trim() == "0")
                //{ row++; continue; }
                /*先判断DH DW,如果无法转换或为为，或者空，跳过*/


                bl = ConDecimal(sh.Cells[row, (int)hsCol["dh"]].Value, out d);
                if (bl) //&& d != 0)
                    plan.dh = d;
                else
                {
                    plan.msg = "尺寸 {dh} 转换时发生错误，不是数字，或无法转换";
                    //{ listPlan.Add(plan); row++;
                    //    //continue;
                    //}
                }

                bl = ConDecimal(sh.Cells[row, (int)hsCol["dw"]].Value, out d);
                if (bl )//&& d != 0)
                    plan.dw = d;
                else
                {
                    plan.msg = "尺寸 {dw} 转换时发生错误，不是数字，或无法转换";
                    //{ listPlan.Add(plan); row++;
                    //    //continue;
                    //}
                }

                plan.row = row;
                plan.make_no = sh.Cells[row, (int)hsCol["make_no"]].Value.ToString().Trim();

                plan.xingfan = sh.Cells[row, (int)hsCol["xingfan"]].Value.ToString().Trim();

               

                #region 20220302 改板用
                //suu   ding_suu    zb_suu   t
                bl = ConIntl(sh.Cells[row, (int)hsCol["suu"]].Value, out i);
                plan.suu = i;
                if (!bl )
                    plan.msgChange = "尺寸 {suu} 转换时发生错误，不是数字，或无法转换";

                bl = ConIntl(sh.Cells[row, (int)hsCol["ding_suu"]].Value, out i);
                plan.ding_suu = i;
                if (!bl)
                    plan.msgChange = "尺寸 {ding_suu} 转换时发生错误，不是数字，或无法转换";

                bl = ConIntl(sh.Cells[row, (int)hsCol["zb_suu"]].Value, out i);
                plan.zb_suu = i;
                if (!bl)
                    plan.msgChange = "尺寸 {zb_suu} 转换时发生错误，不是数字，或无法转换";

                bl = ConIntl(sh.Cells[row, (int)hsCol["t"]].Value, out i);
                plan.t = i;
                if (!bl)
                    plan.msgChange = "尺寸 {t} 转换时发生错误，不是数字，或无法转换";

                plan.syouhin_cd = sh.Cells[row, (int)hsCol["syouhin_cd"]].Text;
                #endregion




                /*20220113 事先清空表中的数值*/

                //lis6 20220316 只有特寸品 才设置空
                //if (string.IsNullOrEmpty(sh.Cells[row, (int)hsCol["dh"]].Text) || sh.Cells[row, (int)hsCol["dh"]].Value.ToString().Trim() == "0" || string.IsNullOrEmpty(sh.Cells[row, (int)hsCol["dw"]].Text) || sh.Cells[row, (int)hsCol["dw"]].Value.ToString().Trim() == "0")
                //{ }
                //else { 
                //    sh.Cells[row, (int)hsCol["q_l"]].Value = "";
                //    sh.Cells[row, (int)hsCol["q_w"]].Value = "";
                //    sh.Cells[row, (int)hsCol["h"]].Value = "";
                //    sh.Cells[row, (int)hsCol["l"]].Value = "";
                //    sh.Cells[row, (int)hsCol["w"]].Value = "";

                //}
                if (TeCunXingfanDic.ContainsKey(sh.Cells[row, (int)hsCol["xingfan"]].Value.ToString()))
                {
                    sh.Cells[row, (int)hsCol["q_l"]].Value = "";
                    sh.Cells[row, (int)hsCol["q_w"]].Value = "";
                    sh.Cells[row, (int)hsCol["h"]].Value = "";
                    sh.Cells[row, (int)hsCol["l"]].Value = "";
                    sh.Cells[row, (int)hsCol["w"]].Value = "";
                }


                /*20220113 事先清空表中的数值*/

                sh.Cells[row, (int)hsCol["msg"]].Value = "";
                sh.Cells[row, (int)hsCol["msgChange"]].Value = "";

                plan.h = 0;
                plan.w = 0;
                plan.l = 0;
                plan.q_w = 0;
                plan.q_l = 0;
                listPlan .Add(plan);
                row++;
            }
        }

        private void _getDATACnJp(ExcelWorksheet shDATACnJp)
        {
            listZx = new List<clsDATACnJp>();
            clsDATACnJp zxEl = new clsDATACnJp();
            int row = 3;
            //型番列不为空
            while (!string.IsNullOrEmpty(shDATACnJp.Cells[row, (int)hsCol["zxCD"]].Text))
            {
                zxEl = new clsDATACnJp();
                zxEl.zxCD = shDATACnJp.Cells[row, (int)hsCol["zxCD"]].Text;

                decimal ii = 0;
                ConDecimal(shDATACnJp.Cells[row, (int)hsCol["zxq_w"]].Text, out ii);
                zxEl.zxq_w = ii;

                ConDecimal(shDATACnJp.Cells[row, (int)hsCol["zxq_l"]].Text, out ii);
                zxEl.zxq_l = ii;
                listZx.Add(zxEl);
                row++;
            }
        }
        #endregion

        #region 尺寸计算


        private void setCa()
        {
            if (listPlan.Count < 1)
                return;

            var qplan = listPlan.Where(r => r.dh > 0 && r.dw > 0).ToList();

            foreach(clsPlan plan in qplan)
            {
                //取得公式设定
                var q = listCa.Where(r => r.sapxingfan == plan.xingfan).ToList();
                if (q.Count > 0)
                    plan.listCa = q;
                else
                {
                    plan.msg = "没有找到对应的公式设置";
                    //{ listPlan.Add(plan); row++; continue; }
                }
            }


        }

        public void getCa()
        {
            listCa = new List<M_sizeCaculate>();
            using (GKL_SHEETEntities db = new GKL_SHEETEntities())
            {
                listCa = db.M_sizeCaculate.Where(r => r.deleteFlag != "1").ToList();
            }
        }

        private  void _StartCaculate()
        {
            if (listPlan.Count < 1)
                return;

            //只计算有 DW和DH的，且消息中没有
            var qplan = listPlan.Where(r => r.dh > 0 && r.dw > 0 && string.IsNullOrEmpty(r.msg)).ToList();

            var qqqq = listPlan.Where(r => !string.IsNullOrEmpty(r.msg)).ToList();
            foreach (clsPlan pl in qplan)
            {
                pl.Caculate();
            }
        }
        #endregion

        #region 改板

        private void _getZhibanForChange()
        {
            listChange = new List<M_zhibanForChange>();
            using (GKL_SHEETEntities db = new GKL_SHEETEntities())
            {
                listChange= db.M_zhibanForChange.Where(r => r.deleteflag == "0").ToList();
            }
        }

        private void _ChangeZhiban()
        {
            if (listPlan.Count < 1)
                return;

            Decimal tmp_q_l, tmp_q_w;

            //只计算有 使用纸板《16的
            var qplan = listPlan.Where(r => r.zb_suu < 16  && string.IsNullOrEmpty(r.msgChange) ).ToList();
            foreach(clsPlan pl in qplan)
            {
                if (listNoChange.Contains(pl.xingfan))
                {
                    pl.msgChange = "在设定不改板的范围内，不进行改板计算";
                    continue;
                }

                var qzx = listZx.Where(r => r.zxCD == pl.xingfan).ToList();

                tmp_q_l = qzx.FirstOrDefault().zxq_l;
                tmp_q_w = qzx.FirstOrDefault().zxq_w;

                pl.q_l = qzx.FirstOrDefault().zxq_l;
                pl.q_w = qzx.FirstOrDefault().zxq_w;
                //先判断是否有错误
                if (pl.q_l <= 0 || pl.q_w <= 0)
                {
                    pl.msgChange = "q_w 或 q_l 在不可计算范围内，跳过";
                    continue;
                }

                //1.0取得可用的改板
                var qc = listChange.Where(r => r.T == pl.t && r.W  >= (tmp_q_w + toleranceMin) && r.L >= (tmp_q_l + toleranceMin)).ToList();
                if(qc.Count<1)
                {
                    pl.msgChange = "没有找到适合的改板数据";
                    continue;
                }

                int new_ding_suu = 0;
                int new_zb_suu = 0;
                string new_syouhin_cd = "";
                decimal new_y_l = 0;
                decimal new_y_w = 0;
                decimal remainArea = 9999999999999999;
                foreach (M_zhibanForChange zb in qc)
                {
                    //1.1算出每个板可以生产出几张纸箱
                   int _new_ding_suu = _getCanProductAmount(zb, pl);
                    if(_new_ding_suu==0)
                    {
                        int iiiiiii = 0;
                        _new_ding_suu = 1;
                    }
                    //1.2计算可用几张纸板
                    int _new_zb_suu = (int)Math.Ceiling((decimal)pl.suu / _new_ding_suu);
                    //1.3计算纸板剩余面积 纸板长*宽*使用数量   - 纸箱长*宽*数量
                    decimal _remainArea  = zb.L * zb.W * _new_zb_suu - pl.suu * (tmp_q_l + +toleranceMin) * (tmp_q_w + +toleranceMin);
                    //1.4如果剩作面积小于，即此纸板更优
                    if(_remainArea< remainArea)
                    {
                        remainArea = _remainArea;

                        new_ding_suu = _new_ding_suu;
                        //new_ding_suu = _new_zb_suu;//作为
                        new_zb_suu = _new_zb_suu;
                        new_syouhin_cd = zb.zhibanCD;
                        new_y_l = zb.L;
                        new_y_w = zb.W;
                    }
                }
                if(new_syouhin_cd!="")
                {
                    pl.msgChange = $"OK_原 纸板{ pl.syouhin_cd} 丁数{pl.ding_suu} 纸板数{pl.zb_suu } ，变更后 纸板{ new_syouhin_cd} 丁数{new_ding_suu} 纸板数{new_zb_suu}";
                    pl.ding_suu = new_ding_suu;
                    pl.zb_suu = new_zb_suu;
                    pl.syouhin_cd = new_syouhin_cd;
                    pl.y_l = new_y_l;
                    pl.y_w = new_y_w;
                }



                
            }


        }

        /// <summary>
        /// 计算可加工几张纸箱
        /// </summary>
        /// <param name="zb"></param>
        /// <param name="pl"></param>
        /// <returns></returns>
        private int _getCanProductAmount(M_zhibanForChange zb,clsPlan pl)
        {
            int wA = 0;
            int lA = 0;

            wA =(int) Math.Floor(zb.W / (pl.q_w + toleranceMin));
            lA= (int)Math.Floor(zb.L / (pl.q_l + toleranceMin));
            if (wA <= lA)
                return wA;
            else
                return lA;
        }
        #endregion




        private void _output(ExcelWorksheet sh)
        {
            foreach(clsPlan el in listPlan)
            {
                //如果特注消不为0，需要出力相关特注消息
                if(!string.IsNullOrEmpty(el.msg))
                {
                    if (el.msg != "OK")
                    {
                        sh.Cells[el.row, (int)hsCol["msg"]].Value = el.msg;
                    }
                    else
                    {
                        sh.Cells[el.row, (int)hsCol["h"]].Value = el.h;
                        sh.Cells[el.row, (int)hsCol["w"]].Value = el.w;
                        sh.Cells[el.row, (int)hsCol["l"]].Value = el.l;
                        sh.Cells[el.row, (int)hsCol["q_w"]].Value = el.q_w;
                        sh.Cells[el.row, (int)hsCol["q_l"]].Value = el.q_l;
                        sh.Cells[el.row, (int)hsCol["msg"]].Value = el.msg;
                    }
                }

                //如果改板消息不为空，则有过改板的计算
                if(!string.IsNullOrEmpty(el.msgChange))
                {
                    if (el.msgChange.Substring(0,2) != "OK")
                    {
                        sh.Cells[el.row, (int)hsCol["msgChange"]].Value = el.msgChange;
                    }
                    else
                    {
                        sh.Cells[el.row, (int)hsCol["suu"]].Value = el.suu;
                        sh.Cells[el.row, (int)hsCol["ding_suu"]].Value = el.ding_suu;
                        sh.Cells[el.row, (int)hsCol["zb_suu"]].Value = el.zb_suu;
                        sh.Cells[el.row, (int)hsCol["syouhin_cd"]].Value = el.syouhin_cd;
                        sh.Cells[el.row, (int)hsCol["y_w"]].Value = el.y_w;
                        sh.Cells[el.row, (int)hsCol["y_l"]].Value = el.y_l;
                        sh.Cells[el.row, (int)hsCol["msgChange"]].Value = el.msgChange;
                    }
                }

            }
        }


        #region common
        private bool ConDecimal(object ob, out decimal d)
        {
            d = 0;
            try
            {
                if (ob == null)
                    return true;
               else  if (string.IsNullOrEmpty(ob.ToString().Trim()))
                    return true;
                else
                { d = Convert.ToDecimal(ob.ToString().Trim()); return true; }
            }
            catch
            {
                return false;
            }
        }

        private bool ConIntl(object ob, out int i)
        {
            i = 0;
            try
            {
                if (ob == null)
                    return true;
                else if (string.IsNullOrEmpty(ob.ToString().Trim()))
                    return true;
                else
                { i = Convert.ToInt16(ob.ToString().Trim());
                    return true; }
            }
            catch
            {
                return false;
            }
        }
        #endregion


    }
}
