using System;
using System.Collections;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Web;
using System.Web.DynamicData;
using System.Web.UI;
using System.Web.UI.WebControls;

public partial class HanCal : System.Web.UI.Page
{
    public string dbKye = "";
    //特寸型番取得
    Dictionary<string, string> TeCunXingfanDic = new Dictionary<string, string>();

    List<string> listNoChange = new List<string>();//不进行改板运算的纸箱

    const int toleranceMin = -5;
    const int toleranceMax = 10;

    //特寸型番取得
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

    private bool ConDecimal(object ob, out decimal d)
    {
        d = 0;
        try
        {
            if (ob == null)
                return true;
            else if (string.IsNullOrEmpty(ob.ToString().Trim()))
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
            {
                i = Convert.ToInt16(ob.ToString().Trim());
                return true;
            }
        }
        catch
        {
            return false;
        }
    }


    private int _getCanProductAmount(DataRow zb, DataRow pl)
    {
        int wA = 0;
        int lA = 0;

        decimal zb_w = Convert.ToDecimal(zb["W"]);
        decimal zb_l = Convert.ToDecimal(zb["L"]);

        decimal pl_q_w = Convert.ToDecimal(pl["q_w"]);
        decimal pl_q_l = Convert.ToDecimal(pl["q_l"]);

        wA = (int)Math.Floor(zb_w / (pl_q_w + toleranceMin));
        lA = (int)Math.Floor(zb_l / (pl_q_l + toleranceMin));

        if (wA <= lA)
            return wA;
        else
            return lA;
    }

    private bool _conditionCheck(string caCondition, ref DataTable planDt, int i)
    {

        string dw = planDt.Rows[i]["dw"].ToString();
        string dh = planDt.Rows[i]["dh"].ToString();
        string h = planDt.Rows[i]["h"].ToString();
        string w = planDt.Rows[i]["w"].ToString();
        string l = planDt.Rows[i]["l"].ToString();

        //{DW}+22   {DH}+120
        string formula = caCondition.Replace("DW", dw.ToString());
        formula = formula.Replace("DH", dh.ToString());
        formula = formula.Replace("h", h.ToString());
        formula = formula.Replace("w", w.ToString());
        formula = formula.Replace("l", l.ToString());

        formula = formula.Replace(" ", "");
        //formula = caFormula.Replace("{DW}", dw.ToString());
        //if(1900 >= 1800 && 1900 <= 2023)
        //{

        //}
        //formula = "724+202<1860";
        object result = new DataTable().Compute(formula, "");

        return (bool)result;
    }

    private void _ca(string caFormula, string sizeType, ref DataTable planDt, int i)
    {
        string dw = planDt.Rows[i]["dw"].ToString();
        string dh = planDt.Rows[i]["dh"].ToString();
        string h = planDt.Rows[i]["h"].ToString();
        string w = planDt.Rows[i]["w"].ToString();
        string l = planDt.Rows[i]["l"].ToString();

        string formula = caFormula;

        for (int j = 0; j <= 9; j++)
        {
            formula = formula.Replace(j + "DH", j + "*DH");
            formula = formula.Replace(j + "DW", j + "*DW");
            formula = formula.Replace(j + "h", j + "*h");
            formula = formula.Replace(j + "w", j + "*w");
            formula = formula.Replace(j + "l", j + "*l");
        }

        formula = formula.Replace("DW", dw.ToString());
        formula = formula.Replace("DH", dh.ToString());
        formula = formula.Replace("h", h.ToString());
        formula = formula.Replace("w", w.ToString());
        formula = formula.Replace("l", l.ToString());

        object result = new DataTable().Compute(formula, "");
        decimal re = 0;
        re = decimal.Parse(result + "");
        switch (sizeType)
        {
            case "neiL":
                planDt.Rows[i]["l"] = re;
                break;
            case "neiH":
                planDt.Rows[i]["h"] = re;
                break;
            case "neiW":
                planDt.Rows[i]["w"] = re;
                break;
            case "q_w":
                planDt.Rows[i]["q_w"] = re;
                break;
            case "q_l":
                planDt.Rows[i]["q_l"] = re;
                break;
        }


    }


    protected void Page_Load(object sender, EventArgs e)
    {
        //特寸型番取得
        GetTeCunXingfanDic();

        //不进行改板计算的纸箱CODE
        listNoChange = HanCalCom.Getm_noChange();


        DataTable M_sizeCaculateDt = HanCalCom.GetM_sizeCaculate();
        DataTable M_zhibanForChange = HanCalCom.GetM_zhibanForChange();



        DataTable planDt = HanCalCom.GetPlanData();
        planDt.Columns.Add("msg");
        planDt.Columns.Add("msgChange");

        for (int i = 0; i < planDt.Rows.Count; i++)
        {
            decimal d = 0;
            int ii = 0;
            bool bl = false;
            bl = ConDecimal(planDt.Rows[i]["dh"], out d);
            if (bl) //&& d != 0)
                planDt.Rows[i]["dh"] = d;
            else
            {
                planDt.Rows[i]["msg"] = "尺寸 {dh} 转换时发生错误，不是数字，或无法转换";
            }

            bl = ConDecimal(planDt.Rows[i]["dw"], out d);
            if (bl) //&& d != 0)
                planDt.Rows[i]["dw"] = d;
            else
            {
                planDt.Rows[i]["msg"] = "尺寸 {dw} 转换时发生错误，不是数字，或无法转换";
            }

            #region 20220302 改板用
            bl = ConIntl(planDt.Rows[i]["suu"], out ii);
            planDt.Rows[i]["suu"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {suu} 转换时发生错误，不是数字，或无法转换";


            bl = ConIntl(planDt.Rows[i]["ding_suu"], out ii);
            planDt.Rows[i]["ding_suu"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {ding_suu} 转换时发生错误，不是数字，或无法转换";

            bl = ConIntl(planDt.Rows[i]["zb_suu"], out ii);
            planDt.Rows[i]["zb_suu"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {zb_suu} 转换时发生错误，不是数字，或无法转换";

            bl = ConIntl(planDt.Rows[i]["t"], out ii);
            planDt.Rows[i]["t"] = ii;
            if (!bl)
                planDt.Rows[i]["msgChange"] = "尺寸 {t} 转换时发生错误，不是数字，或无法转换";

            #endregion

            if (TeCunXingfanDic.ContainsKey(planDt.Rows[i]["xingfan"].ToString()))
            {

                planDt.Rows[i]["q_l"] = "";
                planDt.Rows[i]["q_w"] = "";
                planDt.Rows[i]["h"] = "";
                planDt.Rows[i]["l"] = "";
                planDt.Rows[i]["w"] = "";

            }

            //_caculate("neiL");
            //_caculate("neiH");
            //_caculate("neiW");
            ///*20210113追加*/
            //_caculate("q_w");
            //_caculate("q_l");



            if (Convert.ToDecimal(planDt.Rows[i]["dh"]) > 0 && Convert.ToDecimal(planDt.Rows[i]["dw"]) > 0)
            {
                DataRow[] rs = M_sizeCaculateDt.Select("sapxingfan='" + planDt.Rows[i]["xingfan"].ToString() + "'");

                DataTable dt = new DataTable();
                //rs.CopyToDataTable(dt);
                //dt.Rows.Add(rs.ToArray());

                if (rs.Length > 0)
                {

                    DataTable resultTable = M_sizeCaculateDt.Clone(); // 克隆结构
                    foreach (DataRow row in rs)
                    {
                        resultTable.ImportRow(row); // 导入行
                    }

                    foreach (string sizeType in ("neiL,neiH,neiW,q_w,q_l").Split(new char[] { ',' }))
                    {

                        DataRow[] rs2 = resultTable.Select("sizeType='" + sizeType + "'");


                        if (rs2.Length == 1)
                        {
                            //caculateCondition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    

                            if (rs2[0]["caculateCondition"] == null || rs2[0]["caculateCondition"].ToString() == "")
                            {
                                _ca(rs2[0]["CaculateFormlua"].ToString(), sizeType, ref planDt, i);
                            }


                        }
                        else
                        {
                            foreach (DataRow row in rs2)
                            {
                                if (row["caculateCondition"] == null || row["caculateCondition"].ToString() == "")
                                {
                                    _ca(row["CaculateFormlua"].ToString(), sizeType, ref planDt, i);
                                    continue;
                                }

                                if (_conditionCheck(row["caculateCondition"].ToString(), ref planDt, i))
                                {
                                    _ca(row["CaculateFormlua"].ToString(), sizeType, ref planDt, i);
                                    continue;
                                }

                            }

                        }



                    }


                    //for (int iii = 0; iii <= rs.Length - 1; iii++)
                    //{
                    //    string formula = rs[iii]["CaculateFormlua"].ToString();
                    //}



                }
                else
                {
                    planDt.Rows[i]["msg"] = "没有找到对应的公式设置";
                }
            }


        }

        // M_zhibanForChange
        for (int i = 0; i < planDt.Rows.Count; i++)
        {

            if (Convert.ToInt32(planDt.Rows[i]["zb_suu"]) < 16 && planDt.Rows[i]["msgChange"].ToString() == "")
            {
                if (listNoChange.Contains(planDt.Rows[i]["xingfan"]))
                {
                    planDt.Rows[i]["msgChange"] = "在设定不改板的范围内，不进行改板计算";
                    continue;
                }

            }

            planDt.Rows[i]["q_l"] = planDt.Rows[i]["q_l2"];
            planDt.Rows[i]["q_w"] = planDt.Rows[i]["q_w2"];

            if (Convert.ToDecimal(planDt.Rows[i]["q_l"]) < 0 || Convert.ToDecimal(planDt.Rows[i]["q_w"]) < 0)
            {
                planDt.Rows[i]["msgChange"] = "q_w 或 q_l 在不可计算范围内，跳过";
            }


            DataRow[] M_zhibanForChangeDrs = M_zhibanForChange.Select("T = " + planDt.Rows[i]["t"]
                + " AND W>=" + (Convert.ToDecimal(planDt.Rows[i]["q_w2"]) + toleranceMin)
                + " AND L>=" + (Convert.ToDecimal(planDt.Rows[i]["q_l2"]) + toleranceMin)
                + "");

            if (M_zhibanForChangeDrs.Length <= 0)
            {
                planDt.Rows[i]["msgChange"] = "没有找到适合的改板数据";
                continue;
            }


            int new_ding_suu = 0;
            int new_zb_suu = 0;
            string new_syouhin_cd = "";
            decimal new_y_l = 0;
            decimal new_y_w = 0;
            decimal remainArea = 9999999999999999;

            foreach (DataRow zb in M_zhibanForChangeDrs)
            {
                //1.1算出每个板可以生产出几张纸箱
                int _new_ding_suu = _getCanProductAmount(zb, planDt.Rows[i]);
                if (_new_ding_suu == 0)
                {
                    int iiiiiii = 0;
                    _new_ding_suu = 1;
                }

                int tmpSuu = Convert.ToInt32(planDt.Rows[i]["suu"].ToString());
                //1.2计算可用几张纸板
                int _new_zb_suu =(int) Math.Ceiling(Convert.ToDecimal(tmpSuu / _new_ding_suu));

                //1.3计算纸板剩余面积 纸板长*宽*使用数量   - 纸箱长*宽*数量
                decimal _remainArea = Convert.ToDecimal(zb["L"]) * Convert.ToDecimal(zb["W"])
                    * _new_zb_suu - Convert.ToDecimal(planDt.Rows[i]["suu"])
                    * (Convert.ToDecimal(planDt.Rows[i]["q_l2"]) + +toleranceMin) * (Convert.ToDecimal(planDt.Rows[i]["q_w2"]) + +toleranceMin);

                //1.4如果剩作面积小于，即此纸板更优
                if (_remainArea < remainArea)
                {
                    remainArea = _remainArea;

                    new_ding_suu = _new_ding_suu;
                    //new_ding_suu = _new_zb_suu;//作为
                    new_zb_suu = _new_zb_suu;
                    new_syouhin_cd = zb["zhibanCD"].ToString();
                    new_y_l = Convert.ToDecimal(zb["L"]);
                    new_y_w = Convert.ToDecimal(zb["W"]);
                }

            }
            if (new_syouhin_cd != "")
            {
                planDt.Rows[i]["msgChange"] = "OK_原 纸板" + planDt.Rows[i]["sap_cd"]
                    + " 丁数" + planDt.Rows[i]["ding_suu"] + " 纸板数" + planDt.Rows[i]["zb_suu"] + " ，变更后 纸板" + new_syouhin_cd + " 丁数" + new_ding_suu + " 纸板数" + new_zb_suu + "";
                planDt.Rows[i]["ding_suu"] = new_ding_suu;
                planDt.Rows[i]["zb_suu"] = new_zb_suu;
                planDt.Rows[i]["sap_cd"] = new_syouhin_cd;
                planDt.Rows[i]["y_l"] = new_y_l;
                planDt.Rows[i]["y_w"] = new_y_w;
            }


        }

        gv.DataSource = planDt;
        gv.DataBind();


    }



}