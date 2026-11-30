<%@ Page Language="C#" AutoEventWireup="true" CodeFile="PZ_CHK_MENU.aspx.cs" Inherits="PZ_CHK_MENU" %>

<!DOCTYPE html>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
<meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>PZ_CHK菜单</title>
    <link href="jquery-ui-1.13.2/jquery-ui.css" rel="stylesheet" />
    <script src="jquery-ui-1.13.2/external/jquery/jquery.js"></script>
    <script src="jquery-ui-1.13.2/jquery-ui.js"></script>
    <script src="Js/ParentMenuCom.js"></script>
    <script src="PZ_CHK_MENU.js"></script>

    <link rel="stylesheet" media="all" href="PZ_CHK_MENU.css" />
    <link rel="stylesheet" media="all" href="Button.css" />
</head>
<body>
    <form id="form1" runat="server">
        <div class="banner button shen_gray rarrow" style="width: 95%; color: #111">
            RW_CHK DWP2.0
        </div>
        <div class="main_panel">
            <div class="menu_tab">
                <div class="btns_panel tab1">
                    <h1 class="button red rarrow">PZ__CHK MS</h1>
                    <a href="RW_MS_HELP.htm" target="_blank" style="font-size:26px;">帮助</a>
 
                    <input type="button" class="button green" id="m_templete_bupin" value="模板作成部品" />
                    <input type="button" class="button green" id="m_templete_sheet" value="模板作成シート" />
                    <input type="button" class="button green" id="m_templete_mzc" value="模板作成木资材" />

                </div>

            </div>
        </div>

        <div class="footer button gray rarrow" style="width: 100%; position: fixed; bottom: 0px; vertical-align: middle; line-height: 24px;">
            请使用 Chrome or Edge 最新浏览器
        </div>
    </form>
</body>
</html>
