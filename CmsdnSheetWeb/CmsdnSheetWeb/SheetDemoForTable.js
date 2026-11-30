const G_DB_TABLE_NAME = "m_user";


window.onload = function () {


    var jqTableName = $('#tableName')
    jqTableName.text(G_DB_TABLE_NAME);

    var arrTableInfo = WebMethod("WebService_MsSqlserver", "GetTableInfo", JSON.stringify({ tableName: G_DB_TABLE_NAME }));





    for (let i = 0; i <= arrTablesName.length - 1; i++) {
        sheet.setCellValue(2, i + 1, arrTableInfo[i].ColumnName);
    }

    // 使用示例
    const sheet = new Sheet(115, arrTableInfo.length); // 创建一个包含5行的 Sheet 对象


    //alert(arrTableInfo.length);





    //sheet.title_data = ['aa', 'bffffbbaaaaaaa'];

    //$('#selDataBasesName').empty(); // 清空所有选项
    //$('#selDataBasesName').append($('<option>'));

    //for (let i = 0; i <= arrDataBasesName.length - 1; i++) {
    //    $('#selDataBasesName').append($('<option>', {
    //        value: arrDataBasesName[i].name, // 设置值
    //        text: arrDataBasesName[i].name // 设置文本内容
    //    }));
    //    sheet.setCellValue(1, i + 1, arrDataBasesName[i].name);
    //}

    //// 为 <select> 元素添加 change 事件
    //$('#selDataBasesName').change(function () {
    //    // 获取选中的值
    //    const selectedValue = $(this).val();

    //    var arrTablesName = WebMethod("WebService_MsSqlserver", "GetTablesName", JSON.stringify({ databaseName: selectedValue }));

    //    $('#selTablesName').empty(); // 清空所有选项
    //    $('#selTablesName').append($('<option>'));
    //    for (let i = 0; i <= arrTablesName.length - 1; i++) {
    //        let opt = $('<option>', {
    //            value: arrTablesName[i].TABLE_NAME, // 设置值
    //            text: arrTablesName[i].TABLE_NAME // 设置文本内容
    //        });
    //        $('#selTablesName').append(opt);
    //        sheet.setCellValue(2, i + 1, arrTablesName[i].TABLE_NAME);
    //    }

    //    $('#selTablesName').change(function () {
    //        // 获取选中的值
    //        const databaseName = $("#selDataBasesName").val();
    //        const tableName = $(this).val();
    //        const arrTableInfos = WebMethod("WebService_MsSqlserver", "GetTableInfo", JSON.stringify({ databaseName: databaseName, tableName: tableName }));


    //        for (let i = 0; i <= arrTableInfos.length - 1; i++) {
    //            sheet.setCellValue(3, i + 1, arrTableInfos[i].name);
    //        }


    //    });



    sheet.render();

    //GetTablesName(string databaseName)
    //  alert(selectedValue);

    // 显示选中的值
    //$('#selectedValue').text('Selected Value: ' + selectedValue);
    // });

    //sheet.setCellValue(1, 1, 'A1');
    //sheet.setCellValue(2, 1, 'B1');
    //sheet.setCellValue(3, 1, 'cc133');
    //sheet.setCellValue(11, 3, 'C1');
    //sheet.setCellValue(2, 1, 'A2');
    //sheet.setCellValue(2, 2, 'B2');
    //sheet.setCellValue(2, 3, 'C2');
    //sheet.setCellValue(3, 1, 'A3');
    //sheet.setCellValue(3, 2, 'B3');
    //sheet.setCellValue(3, 3, 'C3');

    // 渲染表格到页面上
    sheet.render();
}
