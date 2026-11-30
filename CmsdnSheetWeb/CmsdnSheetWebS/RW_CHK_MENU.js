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


    let user_id = urlParams.get('user_id');
    let user_name = urlParams.get('user_name');
    let line_cd = urlParams.get('line_cd');
    var G_user_id = user_id ? user_id : '999999';
    var G_user_name = user_name ? user_name : '未知';
    var G_DbKey = "RW_CHK_114";


    var target = {
        DbKey: G_DbKey,
        G_user_id: G_user_id,
        G_line_cd: G_line_cd,
        G_IsNoUpd: false,
        G_pageSize: 100,
        G_SHOW_COLS: [],
        G_o_columns: {},
        G_FixWhere: []
    }

    for (const key in source) {
        if (source.hasOwnProperty(key)) { // 仅拷贝对象自身的属性
            target[key] = source[key]; // 赋值给目标对象
        }
    }

    ParentMenuMainParam = [target];
    return target;
}


function OpenDataPage(MainParam) {
    const childWindow = window.open('SheetDemoForTable.html?line_cd=' + G_line_cd + '&guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
    // 确保子窗口已加载
    childWindow.addEventListener('load', function () {
        // 发送数据到子窗口
        childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
    });

}

function OpenDataPage2(url, MainParam) {
    const childWindow = window.open(url + '?line_cd=' + G_line_cd + '&guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
    // 确保子窗口已加载
    childWindow.addEventListener('load', function () {
        // 发送数据到子窗口
        childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
    });
}

$(document).ready(function () {

    //m_line
    $("#m_line").click(function () {
        OpenDataPage2('RW_LINE.aspx', JSON.stringify([
            GetParam({
                G_DB_TABLE_NAME: 'm_line',
            })
        ])
        );
    });



    //模板M
    $("#m_templete").click(function () {
        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 'm_templete',
                    G_FixWhere: [{ name: "temp_id", value: '%'+G_line_cd+'%' }]
                })
            ])
        );
    });

    $("#m_templete_reference").click(function () {
        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 'm_templete_reference',
                })
            ])
        );
    });

    // 开始写 jQuery 代码...
    //关联商品与模板
    $("#m_rolation").click(function () {
        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 'm_rolation',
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
                    },
                    G_FixWhere: [{ name: "line_cd", value: G_line_cd }]
                })
            ])
        );
    });

    $("#m_cd_xingfan").click(function () {
        OpenDataPage(JSON.stringify(
            [
                GetParam({
                    G_DB_TABLE_NAME: 'm_cd_xingfan',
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
                    },
                    G_FixWhere: [{ name: "line_cd", value: G_line_cd }]
                })
            ])
        );
    });

    $("#t_tyouhyou").click(function () {
        const childWindow = window.open('RW_CHK_TYOUHYOU.aspx', '_blank'); // child.html 是要打开的子页面的路径
    });

    // 使用 searchParams 获取 flg 参数
    const flgParam = new URL(window.location.href).searchParams.get('flg');
    if (flgParam == "1") {
        $("#m_templete").click();
        //setTimeout(function () {
        //    window.opener = null; window.open('', '_self'); window.close()
        //},1000);

    } else if (flgParam == "2") {
        $("#m_templete_reference").click();
        //setTimeout(function () {
        //    window.close();
        //}, 1000);
    } else if (flgParam == "3") {
        $("#m_rolation").click();
        //setTimeout(function () {
        //    window.close();
        //}, 1000);
    } else if (flgParam == "4") {
        $("#m_cd_xingfan").click();
        //setTimeout(function () {
        //    window.close();
        //}, 1000);
    } else if (flgParam == "5") {
        $("#t_tyouhyou").click();
        //setTimeout(function () {
        //    window.close();
        //}, 1000);
    }

});