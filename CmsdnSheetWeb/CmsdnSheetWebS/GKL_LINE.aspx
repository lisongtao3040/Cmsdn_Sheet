<%@ Page Language="C#" AutoEventWireup="true" CodeFile="GKL_LINE.aspx.cs" Inherits="RW_LINE" %>

<!DOCTYPE html>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <script src="jquery-ui-1.13.2/external/jquery/jquery.js"></script>
    <script language="javascript" type="text/javascript" src="./JidouTemp.js"></script>
    <script language="javascript" type="text/javascript" src="./RW_LINE.js"></script>
    <!--CSS-->
    <%--        <link rel="stylesheet" media="all" href="RW_CHK_MENU.css" />--%>
    <%--    <link rel="stylesheet" media="all" href="Button.css" />--%>
    <link href="tmp.css" rel="stylesheet" type="text/css" />
    <title></title>
    <style>
        .banner {
            background: radial-gradient(circle, #fece34, #d8a605);
            padding-left: 10px;
            font-size: 20px;
            min-width: 40px;
            height: 40px;
            font-weight: 800;
        }

        /* 隐藏文件名显示 */
        .file-upload {
            position: relative;
            overflow: hidden;
            display: grid;
        }

            .file-upload input[type="file"] {
                position: absolute;
                opacity: 0; /* 使文件输入框透明 */
                right: 0;
                top: 0;
                height: 100%;
                width: 100%;
                cursor: pointer;
            }

        /* 自定义按钮样式 */
        .custom-button {
            display: inline-block;
            padding: 10px 20px;
            background-color: #007bff; /* 按钮背景颜色 */
            color: white; /* 字体颜色 */
            border: none;
            border-radius: 5px;
            cursor: pointer;
        }

            .custom-button:hover {
                background-color: #0056b3; /* 悬停时按钮颜色 */
            }
    </style>
</head>
<body>
    <form id="form1" runat="server">

        <div class="banner button shen_gray rarrow" style="width: 100%; color: #111">
            生产线 DWP2.0
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
            用户:<asp:TextBox ID="tbxUserId" runat="server" Enabled="false"></asp:TextBox>
            生产线:<asp:TextBox ID="tbxLineCd" runat="server" Enabled="false"></asp:TextBox>
        </div>
        <hr />
        <div>

            <asp:Button ID="btnUpdate" runat="server" Text="更新" CssClass="jq_upd" OnClick="btnUpdate_Click" />
            <asp:Button ID="btnInsert" runat="server" Text="登録" CssClass="jq_ins" OnClick="btnInsert_Click" />
            <asp:Button ID="btnDelete" runat="server" Text="削除" CssClass="jq_del" OnClick="btnDelete_Click" />
            *图片登录更新的时候，如果不选择图片，那么这个图片项目就不更新
            <div style="display: none;">
                <asp:FileUpload ID="flqian" runat="server" />
                <asp:FileUpload ID="flchengren" runat="server" />
                <asp:FileUpload ID="flshencha" runat="server" />
                <asp:FileUpload ID="flqueren" runat="server" />
            </div>
            <hr />
            <div id="divGvwTitle" class='jq_title_div' runat="server" style="overflow: hidden; margin-left: 0px; width: 1170px; margin-top: 0px; border-collapse: collapse; border-top: 2px solid #000;">


                <table class='ms_input' style="width: 1150px; border: 1px solid #eee" cellpadding="0" cellspacing="0">


                    <tr>
                        <td style="width: 100px;">
                            <asp:TextBox ID="tbxline_cd" class="jq_line_cd_ipt" runat="server" MaxLength="10" Style="width: 94px; background-color: #FFAA00;"></asp:TextBox>
                        </td>
                        <td style="width: 210px;">
                            <asp:TextBox ID="tbxline_name" class="jq_line_name_ipt" runat="server" MaxLength="20" Style="width: 204px; background-color: #FFAA00;"></asp:TextBox>
                        </td>
                        <td style="width: 30px;">
                            <asp:TextBox ID="tbxdepartment_cd" class="jq_department_cd_ipt" runat="server" MaxLength="1" Style="width: 24px;"></asp:TextBox>
                        </td>
                        <td style="width: 50px;">

                            <asp:TextBox ID="tbxcj_suu" class="jq_cj_suu_ipt" runat="server" MaxLength="50" Style="width: 44px;"></asp:TextBox>
                        </td>

                        <td style="width: 50px;">

                            <asp:TextBox ID="tbxqianTxt" class="jq_qianTxt_ipt" runat="server" MaxLength="50" Style="width: 44px;"></asp:TextBox>
                        </td>
                        <td style="width: 50px;">
                            <%--       <img id="tbxqian" alt="" src="" width="40px" height="40px" />--%>
                            <%--  <asp:TextBox ID="tbxqian" class="jq_qian_ipt file-upload" runat="server" MaxLength="50" Style="width: 44px;"></asp:TextBox>--%>
                            <asp:Image ID="tbxqian" runat="server" Width="40px" Height="40px" />
                        </td>
                        <td style="width: 50px;">
                            <%--               <img id="tbxchengren" alt="" src="" width="40px" height="40px" />--%>
                            <asp:Image ID="tbxchengren" runat="server" Width="40px" Height="40px" />
                            <%--                  <asp:TextBox ID="tbxchengren" class="jq_chengren_ipt" runat="server" MaxLength="50" Style="width: 44px;"></asp:TextBox>--%>
                        </td>
                        <td style="width: 50px;">
                            <%--                         <img id="tbxshencha" alt="" src="" width="40px" height="40px" />--%>
                            <asp:Image ID="tbxshencha" runat="server" Width="40px" Height="40px" />
                            <%--              <asp:TextBox ID="tbxshencha" class="jq_shencha_ipt" runat="server" MaxLength="50" Style="width: 44px;"></asp:TextBox>--%>
                        </td>
                        <td style="">
                            <asp:Image ID="tbxqueren" runat="server" Width="40px" Height="40px" />
                        </td>
                        <td style="width: 82px;"></td>
                        <td style="width: 152px;"></td>
                        <td style="width: 82px;"></td>
                        <td></td>

                    </tr>

                    <tr style="background-color: #82a5ca; text-align: center; font-weight: bolder; font-size: 16px;">
                        <td style="width: 100px;">生产线CD                        </td>
                        <td style="width: 210px;">生产线名                    </td>
                        <td style="width: 30px;">部门

                        </td>
                        <td style="width: 50px;">CJ_SUU               </td>
                        <td style="width: 52px;">起案汉字
                        </td>
                        <td style="width: 52px;">起案</td>
                        <td style="width: 52px;">确认</td>
                        <td style="width: 52px;">审查</td>

                        <td style="width: 52px;">承认</td>
                        <td style="width: 82px;">更新者</td>
                        <td style="width: 152px;">更新日</td>
                        <td style="width: 82px;">登录者</td>
                        <td>登录日</td>

                    </tr>

                </table>
            </div>

            <div id="divGvw" class='jq_ms_div' runat="server" style="overflow: hidden; margin-left: 0px; width: 1170px; margin-top: 0px; border-collapse: collapse;">

                <asp:GridView CssClass="jq_ms" Width="1150px" runat="server" ID="gvMs" EnableTheming="True" ShowHeader="False" AutoGenerateColumns="False" BorderColor="black" Style="margin-top: -1px;" TabIndex="-1">
                    <Columns>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("line_cd")%></ItemTemplate>
                            <ItemStyle Width="100px" HorizontalAlign="Left" CssClass="jq_line_cd" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("line_name")%></ItemTemplate>
                            <ItemStyle Width="210px" HorizontalAlign="Left" CssClass="jq_line_name" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("department_cd")%></ItemTemplate>
                            <ItemStyle Width="30px" HorizontalAlign="Left" CssClass="jq_department_cd" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("cj_suu")%></ItemTemplate>
                            <ItemStyle Width="50px" HorizontalAlign="Left" CssClass="jq_cj_suu" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("qianTxt")%></ItemTemplate>
                            <ItemStyle Width="50px" HorizontalAlign="Left" CssClass="jq_qianTxt" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate>
                                <asp:Image ID="tbxqian" runat="server" Width="40px" Height="40px" />
                            </ItemTemplate>
                            <ItemStyle Width="50px" HorizontalAlign="Left" CssClass="jq_qian" />
                        </asp:TemplateField>

                        <asp:TemplateField>
                            <ItemTemplate>
                                <asp:Image ID="tbxqueren" runat="server" Width="40px" Height="40px" />
                            </ItemTemplate>
                            <ItemStyle Width="50px" HorizontalAlign="Left" CssClass="jq_shencha" />
                        </asp:TemplateField>


                        <asp:TemplateField>
                            <ItemTemplate>
                                <asp:Image ID="tbxshencha" runat="server" Width="40px" Height="40px" />
                            </ItemTemplate>
                            <ItemStyle Width="50px" HorizontalAlign="Left" CssClass="jq_shencha" />
                        </asp:TemplateField>

                        <asp:TemplateField>
                            <ItemTemplate>
                                <asp:Image ID="tbxchengren" runat="server" Width="40px" Height="40px" />
                            </ItemTemplate>
                            <ItemStyle Width="50px" HorizontalAlign="Left" CssClass="jq_chengren" />
                        </asp:TemplateField>

                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("upd_user")%></ItemTemplate>
                            <ItemStyle Width="80px" HorizontalAlign="Left" CssClass="jq_upd_user" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("upd_date")%></ItemTemplate>
                            <ItemStyle Width="150px" HorizontalAlign="Left" CssClass="jq_upd_date" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("ins_user")%></ItemTemplate>
                            <ItemStyle Width="80px" HorizontalAlign="Left" CssClass="jq_ins_user" />
                        </asp:TemplateField>
                        <asp:TemplateField>
                            <ItemTemplate><%#Eval("ins_date")%></ItemTemplate>
                            <ItemStyle HorizontalAlign="Left" CssClass="jq_ins_date" />
                        </asp:TemplateField>

                    </Columns>
                </asp:GridView>
            </div>
        </div>
    </form>
</body>
</html>
