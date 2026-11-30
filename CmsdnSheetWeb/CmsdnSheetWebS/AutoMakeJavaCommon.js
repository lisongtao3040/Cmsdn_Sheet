


//共通AJAX 呼出函数
function WebMethod(asmxName, functionName, param) {
    var rtv;
    $.ajaxSetup({ cache: false });
    $.ajax({
        type: "POST",
        url: asmxName + ".asmx/" + functionName,
        contentType: "application/json;charset=utf-8",
        async: false,//使用同步的方式,true为异步方式
        data: param,
        dataType: "json",
        success: function (data) {
            if (isJSON(data.d)) {
                rtv = $.parseJSON(data.d);
            } else {
                rtv = data.d;
            }
        },
        error: function (message) {
            alert("提交失败:" + asmxName + "." + functionName + $.parseJSON(param) + message.responseText);
            rtv = "NG";
        }
    });
    return rtv;
}

function InitTablesLst() {
    //获得所有表名
    arrTablesName = WebMethod("AutoMakeJavaCodeServ", "GetTablesName",
        JSON.stringify({ DbKey: "sapfront_if_cooperation_39", databaseName: "sapfront_if_cooperation" }));
    let html = [];
    for (let i = 0; i <= arrTablesName.length - 1; i++) {
        let table_name = arrTablesName[i]["TABLE_NAME"];
        html.push("<option>" + table_name + "</option>");
    }
    $("#datalistTablesName").html(html.join("\n"));
}

$(document).ready(function () {
    //表名加载
    InitTablesLst();

});