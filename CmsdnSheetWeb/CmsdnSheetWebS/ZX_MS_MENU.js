//获得GUID
function generateGUID() {
    const array = new Uint32Array(4);
    window.crypto.getRandomValues(array);
    const timestamp = getFormattedTimestamp();
    const encryptedTimestamp = encryptTimestamp(timestamp);
    //return encryptedTimestamp;
    return encryptedTimestamp + '-' + array[0].toString(16).padStart(8, '0');
}
//获得时间戳
function getFormattedTimestamp() {
    const now = new Date();

    const year = String(now.getFullYear()).slice(-2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const milliseconds = String(now.getMilliseconds()).padStart(3, '0');
    return `${hours}${minutes}${seconds}${milliseconds}`;
    return `${year}${month}${day}${hours}${minutes}${seconds}${milliseconds}`;
}
//时间戳加密
function encryptTimestamp(timestamp) {
    const mapping = {
        '0': 'a', '1': 's', '2': 'd', '3': 'g', '4': 'u',
        '5': '1', '6': '3', '7': '4', '8': '5', '9': '0'
    };

    // 将每个字符替换为对应的字母
    let encrypted = '';
    for (let char of timestamp) {
        encrypted += mapping[char];
    }
    return encrypted;
}

function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') {
        return obj; // 基础类型直接返回
    }

    if (Array.isArray(obj)) {
        return obj.map(item => deepClone(item)); // 处理数组
    }

    const copy = {}; // 创建一个新对象
    for (const key in obj) {
        copy[key] = deepClone(obj[key]); // 递归拷贝每个属性
    }
    return copy;
}

function GetParam(source) {
    //var G_DbKey = "WIN-20240915IDC";
    var G_DbKey = "";
    var G_user_id = "test";

    var target = {
        DbKey: G_DbKey,
        G_user_id: G_user_id,
        G_IsNoUpd: false,
        G_pageSize: 100,
        G_SHOW_COLS: [],
        G_o_columns: {

        }
    }

    for (const key in source) {
        if (source.hasOwnProperty(key)) { // 仅拷贝对象自身的属性
            target[key] = source[key]; // 赋值给目标对象
        }
    }
    return target;
}

function OpenDataPage(MainParam) {
    const childWindow = window.open('SheetDemoForTable.html?guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
    // 确保子窗口已加载
    childWindow.addEventListener('load', function () {
        // 发送数据到子窗口
        childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
    });
}

$(document).ready(function () {

    // 开始写 jQuery 代码...
    //关联商品与模板
    $("#t_cd_temp_relation_new").click(function () {
        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 't_cd_temp_relation_new',
                    G_o_columns: {
                        kbn: {
                            attr: {
                                readonly: true,
                            },
                            style: {
                                color: 'brown',
                                'font-weight': 'bold'
                            }
                        }
                    }
                })
            ])
        );
    });

    //color: brown;
    //font - weight: bold;

    //模板M
    $("#m_templete").click(function () {
        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 'm_templete',
                })
            ])
        );
    });

    //检查一览
    $("#t_check").click(function () {

        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 't_check',
                    G_IsNoUpd: true,
                    G_SHOW_COLS: ['chk_id', 'temp_id', 'shengchan_pj', 'xingfan', 'syouhin_cd', 'make_no', 'chk_date', 'suu', 'chk_sya_cd', 'chk_sya_name', 'status', 'result', 'chk_kaisuu']
                })
            ])
        );
    });

    //计划
    $("#t_plan").click(function () {

        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 'm_data_cn_jp',
                    G_IsNoUpd: false,
                    G_SHOW_COLS: [],
                    G_DelAll_DB_Data_Btn: true,//【删除DB所有数据】 按钮
                    G_pageSize: 30,
                }),
                GetParam({
                    G_DB_TABLE_NAME: 'm_plan_sap',
                    G_IsNoUpd: false,
                    G_SHOW_COLS: [],
                    G_DelAll_DB_Data_Btn: true,//【删除DB所有数据】 按钮
                    G_Ikkatu_All: false,
                    btnMakeKariPlan: true,
                    G_pageSize: 30,
                }),
                GetParam({
                    G_DB_TABLE_NAME: 'm_chk_plan_gnfm_new_kari',
                    G_IsNoUpd: false,
                    G_SHOW_COLS: [],
                    G_DelAll_DB_Data_Btn: true,//【删除DB所有数据】 按钮
                    btnKariPlanToRealPlan: true,
                    G_pageSize: 0
                }),
                GetParam({
                    G_DB_TABLE_NAME: 'm_chk_plan_gnfm_new',
                    G_IsNoUpd: false,
                    G_DelAll_DB_Data_Btn: false,//【删除DB所有数据】 按钮
                    G_SHOW_COLS: [],
                    G_pageSize: 1000
                })

            ])
        );
    });

    $("#t_tyouhyou").click(function () {
        const childWindow = window.open('ZX_CHK_TYOUHYOU.aspx', '_blank'); // child.html 是要打开的子页面的路径
    });
});