using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace ZhixiangSizeCaculate
{
    public class clsManage
    {
        public List<M_sizeCaculate> listCa = new List<M_sizeCaculate>();


        public void getCaAll()
        {
            listCa = new List<M_sizeCaculate>();
            using (GKL_SHEETEntities db = new GKL_SHEETEntities())
            {
                listCa = db.M_sizeCaculate.Where(r => r.deleteFlag != "1").ToList();
            }
        }




    }
}
