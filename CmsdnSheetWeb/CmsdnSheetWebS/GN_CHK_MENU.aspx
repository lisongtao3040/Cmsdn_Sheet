<%@ Page Language="C#" AutoEventWireup="true" CodeFile="GN_CHK_MENU.aspx.cs" Inherits="GN_CHK_MENU" %>

<!DOCTYPE html>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>GN_CHK Master数据更新菜单</title>
    <link href="jquery-ui-1.13.2/jquery-ui.css" rel="stylesheet" />
    <script src="jquery-ui-1.13.2/external/jquery/jquery.js"></script>
    <script src="jquery-ui-1.13.2/jquery-ui.js"></script>
    <script src="Js/ParentMenuCom.js"></script>
    <script src="GN_CHK_MENU.js"></script>

    <link rel="stylesheet" media="all" href="GN_CHK_MENU.css" />
    <link rel="stylesheet" media="all" href="Button2.css" />
</head>
<body>
    <form id="form1" runat="server">
        <div class="main_panel">
            <div class="menu_tab">
                <div class="btns_panel tab1">
                    <h1 class="button red rarrow">GN_CHK MS</h1>
                    <input type="button" class="button green" id="m_templete" value="模板作成" />

                    <br />

                    <input type="button" class="button green" id="m_rolation" value="型番与模版关系" />
                    <br />
                    <input type="button" class="button green" id="t_check" value="检查明细" />
                    <br />
                    <input type="button" class="button green" id="m_plan_gnfm" value="计划手入力" />
                    <br />





                    <input type="button" class="button green" id="m_line" value="生产线" />
                    <hr />


                    <input type="button" class="button green" id="m_templete_reference" value="参考值MS" />

                    <input type="button" class="button green" id="m_rolation" value="型番与模版关系" />

                    <input type="button" class="button green" id="m_cd_xingfan" value="CD与型番关系" />
                    <br />
                    <h1 class="button red rarrow">GN_CHK账票</h1>
                    <hr />
                    <input type="button" class="button green" id="t_tyouhyou" value="账票出力" />
                </div>

            </div>
        </div>
    </form>
</body>
</html>
