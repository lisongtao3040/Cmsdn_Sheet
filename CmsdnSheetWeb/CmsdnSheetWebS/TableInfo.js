const G_Tables_Kanji_Name = {
    m_user: '用户MS',
    t_cd_temp_relation_new: '关联商品与模板',
    m_templete: '模版M',
    t_check: '检查一览',
    m_plan_sap: 'SAP计划录入',
    m_chk_plan_gnfm_new_kari: '假计划',
    m_chk_plan_gnfm_new: '计划',
    m_templete_reference: '参考值MS',
    m_rolation: '型番与模版关系',
    m_cd_xingfan: 'CD与型番关系',
    m_templete_ms: '部品模版',
    m_templete_ms_sheet: 'Sheet模版',
    m_templete_ms_mzc: '木资材模版',

}

const G_Column_Kanji_Name = {
    kbn: "区分",
    xingfan: "纸箱型番",
    temp_id: "模板ID",
    ins_user: "登録者",
    ins_date: "登録日",
    upd_user: "更新者",
    upd_date: "更新日",
    chk_id: "检查ID",
    temp_id: "模板ID",
    shengchan_pj: "工程",
    xingfan: "型番",
    color: "颜色",
    l: "长度",
    syouhin_cd: "商品",
    make_no: "作番",
    chk_date: "检查日",
    suu: "纸箱数量",
    chk_sya_cd: "检查者",
    chk_sya_name: "检查者名",
    status: "状态",
    result: "检查结果",
    chk_kaisuu: "检查回数",

    sakusei_date: "作成日",
    ding_suu: "丁数",
    zb_suu: "纸板数",
    xiangxing: "箱型",
    shunwei: "顺位",
    plan_sc_date: "计划生产日",
    department: "部门",
    yezhe: "业者",
    temp_name: "模版名",
    row_no: "行号",
    project: "工程",
    chk_kind: "检查种类",
    chk_km: "检查项目",
    sign: "符号",
    descript: "描述",
    chu_kbn: "初检",
    zhong_kbn: "终检",
    yichang_kbn: "异常检",
    chou_kbn: "抽检",
    pic_name: "图片",
    tools_ma: "治具码",
    k_type: "基准类型",
    k1: "基准值1",
    k2: "基准值2",
    k3: "基准值3",
    chk_fs: "检查方式",
    chk_fmt: "公式",
    chk_ff: '检查方法',
    yezhe_cd: '业者CD',
    record_id: '记录号',
    chk_kind_name: '检查种类名',
    chk_km_name: '检查项目',
    chk_kj_name:'检查基准',
    chk_equipment: '检查器具',
    tool_id: '治具ID',
    scan_flg: '扫码区分',
    pic_id: '图片ID',
    chk_kj_id: '检查基准ID',
    kj_0: '基准值0',
    kj_1: '基准值1',
    kj_2: '基准值2',













}
const datetime_style = {
    "text-align": "center",
}
const user_style = {
    "text-align": "center",
}

const num_style = {
    "text-align": "right",
}


const G_Column = {

    ins_date: {
        type: "datetime",
        style: datetime_style
    },
    upd_date: {
        type: "datetime",
        style: datetime_style
    },

    ins_user: {
        type: "user",
        style: user_style
    },
    upd_user: {
        type: "user",
        style: user_style
    },
    y: {
        type: "num",
        style: num_style
    },
    q_w: {
        type: "num",
        style: num_style
    },
    q_l: {
        type: "num",
        style: num_style
    },
    ding_suu: {
        type: "num",
        style: num_style
    },
    y_w: {
        type: "num",
        style: num_style
    },
    y_l: {
        type: "num",
        style: num_style
    },
    h: {
        type: "num",
        style: num_style
    },
    w: {
        type: "num",
        style: num_style
    },
    l: {
        type: "num",
        style: num_style
    },
    t: {
        type: "num",
        style: num_style
    },
    tk_w: {
        type: "num",
        style: num_style
    },
    tk_l: {
        type: "num",
        style: num_style
    },

}

function GetTableKanjiNameByEn(table_name_en) {
    if (G_Tables_Kanji_Name[table_name_en] == undefined) {
        return table_name_en;
    } else {
        return G_Tables_Kanji_Name[table_name_en];
    }
}

function GetColKanjiNameByEn(name_en) {
    if (G_Column_Kanji_Name[name_en] == undefined) {
        return name_en;
    } else {
        return G_Column_Kanji_Name[name_en];
    }
}