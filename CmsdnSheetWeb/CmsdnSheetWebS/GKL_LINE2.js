function MainParamInit() {
    if (MainParam.length >= 1) {
        DbKey = MainParam[0].DbKey;
        G_user_id = MainParam[0].G_user_id;
        G_line_cd = MainParam[0].G_line_cd;
        G_DB_TABLE_NAME = MainParam[0].G_DB_TABLE_NAME;
        G_IsNoUpd = MainParam[0].G_IsNoUpd;
        G_SHOW_COLS = MainParam[0].G_SHOW_COLS;
        G_DelAll_DB_Data_Btn = MainParam[0].G_DelAll_DB_Data_Btn;
        G_o_columns = MainParam[0].G_o_columns;
    }
}


// 获取 URL 查询参数中的唯一 ID
const params = new URLSearchParams(window.location.search);
const uniqueId = params.get('guid');

var MainParam;// = JSON.parse($$LG('MainParam'));


if (sessionStorage.getItem(uniqueId) !== null) {
    MainParam = JSON.parse(sessionStorage.getItem(uniqueId));
    MainParamInit();

    $(document).ready(function () {
        $("#tbxUserId").val(G_user_id);
        $("#tbxLineCd").val(G_line_cd);
    });

}

window.addEventListener('message', (event) => {
  //  alert(uniqueId);

    var d1 = event.data;

    console.log("Received message:", JSON.parse(d1.data)); // 打印接收到的消息

    sessionStorage.setItem(uniqueId, d1.data);
    MainParam = JSON.parse(d1.data);
    MainParamInit();
    $(document).ready(function () {
        $("#tbxUserId").val(G_user_id);
    });

});




$(document).ready(function () {

    $("#tbxqian").dblclick(function () {
        $("#flqian").click();
        //alert();
    });
    document.getElementById('flqian').addEventListener('change', function (event) {
        const file = event.target.files[0]; // 获取文件
        if (file) {
            const reader = new FileReader();

            reader.onload = function (e) {
                const img = document.getElementById('tbxqian');
                img.src = e.target.result; // 设置 img 的 src 为文件内容
                img.style.display = 'block'; // 显示 img
            }

            reader.readAsDataURL(file); // 读取文件为 Data URL
        }
    });




    $("#tbxchengren").dblclick(function () {
        $("#flchengren").click();
        //alert();
    });
    document.getElementById('flchengren').addEventListener('change', function (event) {
        const file = event.target.files[0]; // 获取文件
        if (file) {
            const reader = new FileReader();

            reader.onload = function (e) {
                const img = document.getElementById('tbxchengren');
                img.src = e.target.result; // 设置 img 的 src 为文件内容
                img.style.display = 'block'; // 显示 img
            }

            reader.readAsDataURL(file); // 读取文件为 Data URL
        }
    });




    $("#tbxshencha").dblclick(function () {
        $("#flshencha").click();
        //alert();
    });
    document.getElementById('flshencha').addEventListener('change', function (event) {
        const file = event.target.files[0]; // 获取文件
        if (file) {
            const reader = new FileReader();

            reader.onload = function (e) {
                const img = document.getElementById('tbxshencha');
                img.src = e.target.result; // 设置 img 的 src 为文件内容
                img.style.display = 'block'; // 显示 img
            }

            reader.readAsDataURL(file); // 读取文件为 Data URL
        }
    });



    $("#tbxqueren").dblclick(function () {
        $("#flqueren").click();
        //alert();
    });
    document.getElementById('flqueren').addEventListener('change', function (event) {
        const file = event.target.files[0]; // 获取文件
        if (file) {
            const reader = new FileReader();

            reader.onload = function (e) {
                const img = document.getElementById('tbxqueren');
                img.src = e.target.result; // 设置 img 的 src 为文件内容
                img.style.display = 'block'; // 显示 img
            }

            reader.readAsDataURL(file); // 读取文件为 Data URL
        }
    });


});