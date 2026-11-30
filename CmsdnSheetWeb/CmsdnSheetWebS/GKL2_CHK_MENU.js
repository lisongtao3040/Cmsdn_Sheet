//获得GUID
function generateGUID() {
    // 生成随机数的函数
    function getRandomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // 获取当前时间戳
    var timestamp = (new Date()).getTime();
    var encryptedTimestamp = encryptTimestamp(timestamp); // 假设你已有这个函数

    // 生成 GUID 格式
    var guid = encryptedTimestamp + '-' +
        pad(getRandomInt(0, 0xFFFFFFFF).toString(16), 8) + '-' +
        pad(getRandomInt(0, 0xFFFFFFFF).toString(16), 4) + '-' +
        pad(getRandomInt(0, 0xFFFFFFFF).toString(16), 4) + '-' +
        pad(getRandomInt(0, 0xFFFFFFFF).toString(16), 12);

    return guid;
}

// 辅助函数：填充字符串至指定长度
function pad(str, length) {
    while (str.length < length) {
        str = '0' + str;
    }
    return str;
}

// 示例的加密时间戳函数（需要具体实现）
function encryptTimestamp(timestamp) {
    // 这里可以根据你的需求自定义加密逻辑
    // 作为示例，简单返回时间戳的十六进制表示
    return timestamp.toString(16);
}

//获得时间戳
function getFormattedTimestamp() {
    var now = new Date();

    // 获取各部分时间
    var year = String(now.getFullYear()).slice(-2); // 取年份的后两位
    var month = String(now.getMonth() + 1); // 月份从 0 开始
    var day = String(now.getDate());
    var hours = String(now.getHours());
    var minutes = String(now.getMinutes());
    var seconds = String(now.getSeconds());
    var milliseconds = String(now.getMilliseconds());

    // 补零函数
    function pad(value, length) {
        while (value.length < length) {
            value = '0' + value;
        }
        return value;
    }

    // 补齐至相应长度
    month = pad(month, 2);
    day = pad(day, 2);
    hours = pad(hours, 2);
    minutes = pad(minutes, 2);
    seconds = pad(seconds, 2);
    milliseconds = pad(milliseconds, 3);

    // 返回格式化的时间戳
    return year + month + day + hours + minutes + seconds + milliseconds;
}

////时间戳加密
//function encryptTimestamp(timestamp) {
//    var mapping = {
//        '0': 'a', '1': 's', '2': 'd', '3': 'g', '4': 'u',
//        '5': '1', '6': '3', '7': '4', '8': '5', '9': '0'
//    };

//    // 将每个字符替换为对应的字母
//    var encrypted = '';
//    for (var char of timestamp) {
//        encrypted += mapping[char];
//    }
//    return encrypted;
//}
function deepClone(obj) {
    // 如果是 null 或非对象类型，直接返回
    if (obj === null || typeof obj !== 'object') {
        return obj; // 基础类型直接返回
    }

    // 处理数组
    if (obj.constructor === Array) {
        var copy = []; // 创建一个新数组
        for (var i = 0; i < obj.length; i++) {
            copy[i] = deepClone(obj[i]); // 递归拷贝每个元素
        }
        return copy;
    }

    // 处理对象
    var copy = {}; // 创建一个新对象
    for (var key in obj) {
        // 确保是对象自身的属性
        if (obj.hasOwnProperty(key)) {
            copy[key] = deepClone(obj[key]); // 递归拷贝每个属性
        }
    }
    return copy;
}


function GetParam(source) {

    //// 使用 URLSearchParams
    //var queryString = window.location.search;
    //var urlParams = new URLSearchParams(queryString);
    var G_DbKey = "GKL2_CHK_45";
    //var G_user_id = "test";
    var user_id = urlParams.get('user_id');
    var user_name = urlParams.get('user_name');
    var line_cd = urlParams.get('line_cd');
    var G_user_id = user_id ? user_id : '999999';
    var G_user_name = user_name ? user_name : '未知';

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


    for (var key in source) {
        if (source.hasOwnProperty(key)) { // 仅拷贝对象自身的属性
            target[key] = source[key]; // 赋值给目标对象
        }
    }

    ParentMenuMainParam = [target];
  
    return target;
}

//function OpenDataPage(MainParam) {
//    var childWindow = window.open('SheetDemoForTable.html?guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
//    // 确保子窗口已加载
//    childWindow.addEventListener('load', function () {
//        // 发送数据到子窗口
//        childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
//    });
//}
//function OpenDataPage2(url, MainParam) {
//    var childWindow = window.open(url + '?guid=' + generateGUID(), '_blank'); // child.html 是要打开的子页面的路径
//    // 确保子窗口已加载
//    childWindow.addEventListener('load', function () {
//        // 发送数据到子窗口
//        childWindow.postMessage({ data: MainParam }, "*"); // '*' 表示接受来自任何源的消息
//    });
//}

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
        var line_cd = urlParams.get('line_cd');
        OpenDataPage2('GKL_LINE.aspx', JSON.stringify([
            GetParam({
                G_DB_TABLE_NAME: 'm_line',
                G_FixWhere: { name: "line_cd", value: 'M' + line_cd + '%' }
            })
        ])
        );
    });

    //    target.G_FixWhere.push({ name: "line_cd", value: line_cd });

    //模板M
    $("#m_tempvare").click(function () {
        var line_cd = urlParams.get('line_cd');
        var pms = GetParam({ G_DB_TABLE_NAME: 'm_temp'});
        OpenDataPage(JSON.stringify(            [pms])        );
    });

    $("#m_temp_name").click(function () {
        var line_cd = urlParams.get('line_cd');
        var pms = GetParam({ G_DB_TABLE_NAME: 'm_temp_name' });
        OpenDataPage(JSON.stringify([pms]));


        //OpenDataPage(JSON.stringify(
        //    [
        //        GetParam({
        //            G_DB_TABLE_NAME: 'm_temp_name',
        //        })
        //    ])
        //);
    });






    $("#m_tempvare_reference").click(function () {
        var line_cd = urlParams.get('line_cd');
        var pms = GetParam({ G_DB_TABLE_NAME: 'm_tempvare_reference' });
        OpenDataPage(JSON.stringify([pms]));

    });

    // 开始写 jQuery 代码...
    //关联商品与模板
    $("#m_rolation").click(function () {
        var line_cd = urlParams.get('line_cd');
        var pms = GetParam({ G_DB_TABLE_NAME: 'm_rolation' });
        OpenDataPage(JSON.stringify([pms]));

    });

    $("#m_cd_xingfan").click(function () {
        var line_cd = urlParams.get('line_cd');
        var pms = GetParam({ G_DB_TABLE_NAME: 'm_cd_xingfan' });
        OpenDataPage(JSON.stringify([pms]));
    
    });

    $("#t_tyouhyou").click(function () {
        var childWindow = window.open('GKL2_CHK_TYOUHYOU.aspx', '_blank'); // child.html 是要打开的子页面的路径
    });

    // 使用 searchParams 获取 flg 参数
    var flgParam = new CustomURLSearchParams(window.location.href).get('flg');
    if (flgParam == "1") {
        $("#m_tempvare").click();
        //setTimeout(function () {
        //    window.opener = null; window.open('', '_self'); window.close()
        //},1000);

    } else if (flgParam == "2") {
        $("#m_tempvare_reference").click();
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