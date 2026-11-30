using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace ZhixiangSizeCaculate
{
    public class dalAll
    {

        /// <summary>
        /// 更新计算公式
        /// </summary>
        /// <param name="el"></param>
        /// <returns></returns>
        public int updateCaculate(M_sizeCaculate el)
        {
            using (GKL_SHEETEntities db = new GKL_SHEETEntities())
            {
                var q = db.M_sizeCaculate.Where(r => r.sapxingfan == el.sapxingfan && r.caculateIndexNo == el.caculateIndexNo && r.sizeType == el.sizeType).ToList();
                if (q.Count < 1)
                {
                    el.updateDate = DateTime.Now;
                    el.deleteFlag = "";
                    db.M_sizeCaculate.Add(el);
                    db.SaveChanges();
                    return 1;
                }
                else
                {
                    q.FirstOrDefault().xingfan = el.xingfan;
                    q.FirstOrDefault().caculateCondition = el.caculateCondition;
                    q.FirstOrDefault().CaculateFormlua = el.CaculateFormlua;
                    q.FirstOrDefault().updateDate = DateTime.Now;
                    q.FirstOrDefault().deleteFlag = "";
                    db.SaveChanges();
                    return 1;
                }
            }
        }


        /// <summary>
        /// 取得不进行改板计算的纸箱一览
        /// </summary>
        /// <returns></returns>
        public List<string>getNoChangeList()
        {
            using (GKL_SHEETEntities db = new GKL_SHEETEntities())
            {
                return db.m_noChange.Select(r => r.zhixiangCD.ToString()).ToList();
            }
        }

    }
}
