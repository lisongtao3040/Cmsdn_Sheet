<%@ Page Language="C#" AutoEventWireup="true" CodeFile="ZX_MS_MENU.aspx.cs" Inherits="ZX_MS_MENU" %>

<!DOCTYPE html>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>纸箱Master数据更新菜单</title>
    <link href="jquery-ui-1.13.2/jquery-ui.css" rel="stylesheet" />
    <script src="jquery-ui-1.13.2/external/jquery/jquery.js"></script>
    <script src="jquery-ui-1.13.2/jquery-ui.js"></script>
    <script src="ZX_MS_MENU.js"></script>
    <link rel="stylesheet" media="all" href="ZX_MS_MENU.css" />
    <link rel="stylesheet" media="all" href="Button.css" />
</head>
<body>
    <form id="form1" runat="server" style="">

        <div class="banner button shen_gray rarrow" style="width: 95%; color: #111">
            纸箱 DWP2.0
        </div>
        <div class="main_panel">



            <div class="menu_tab">
                <div class="btns_panel tab1">
                    <h1 class="button red rarrow">纸箱MS</h1>
                    <hr />
                    <input type="button" class="button green" id="t_cd_temp_relation_new" value="关联商品与模板" />
                    <input type="button" class="button green" id="m_templete" value="模板M" />

                    <input type="button" class="button green" id="t_plan" value="计划" />
                    <br />
                </div>
                <div class="btns_panel tab2">
                    <h1 class="button red rarrow">纸箱账票</h1>
                    <hr />
                    <input type="button" class="button green" id="t_tyouhyou" value="账票出力" />
                    <input type="button" class="button green" id="t_check" value="检查一览" />
                </div>
            </div>
        </div>

        <div class="footer button gray rarrow" style="width: 100%; position: fixed; bottom: 0px;vertical-align:middle;line-height:24px;">
            请使用 Chrome or Edge 最新浏览器
        </div>
    </form>
</body>
</html>
