<%@ Page Language="C#" %>

<!DOCTYPE html>

<script runat="server">

</script>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>GKL_CHK Master数据更新菜单</title>
    <link href="jquery-ui-1.13.2/jquery-ui.css" rel="stylesheet" />
    <script src="jquery-ui-1.13.2/external/jquery/jquery.js"></script>
    <script src="jquery-ui-1.13.2/jquery-ui.js"></script>
    <script src="Js/ParentMenuComGKL.js"></script>
    <script src="GKL2_CHK_MENU.js"></script>
    <link rel="stylesheet" media="all" href="GKL2_CHK_MENU.css" />
    <link rel="stylesheet" media="all" href="Button.css" />
    <style>
        .menu_contant a {
            display: block !important;
            margin-bottom: 6px;
            color: #0066cc;
            text-decoration: none;
            font-size: 22px;
            width: 200px;
            border: 1px solid #333;
            text-align: center;
        }
        body{
            overflow:hidden;
        }
    </style>
</head>
<body>
    <form id="form1" runat="server">

        <div class="menu_contant" style="width: 200px; padding: 4px;">

            <%--                  <a href="RW_MS_HELP.htm" target="_blank" style="font-size: 26px;">帮助</a>--%>
            <%--                    <input type="button" class="button green" id="m_line" value="生产线" style="width: 240px" />--%>
            <%-- <input type="button" class="button green" id="t_tyouhyou" value="账票出力" style="width: 240px" />--%>


            <a id="t_tyouhyou" href="javascript:__doPostBack('lbRelation','')">账票出力</a>
        </div>
    </form>
</body>
</html>