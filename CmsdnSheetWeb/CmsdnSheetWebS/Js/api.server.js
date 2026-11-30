//共通AJAX 呼出函数
function WebMethod(asmxName, functionName, param) {
    var rtv;
    $.ajaxSetup({ cache: false });
    $.ajax({
        type: "POST",
        url: asmxName + ".asmx/" + functionName,
        contentType: "application/json;charset=utf-8",
        async: false,//使用同步的方式,true为异步方式
        data: "{" + param.join("") + "}",
        dataType: "json",
        success: function (data) {
            rtv = $.parseJSON(data.d);
            //alert("OK");
        },
        error: function (message) {
            alert("提交失败:" + asmxName + "." + functionName + param.join("|") + message.responseText);
        }
    });
    return rtv;
}