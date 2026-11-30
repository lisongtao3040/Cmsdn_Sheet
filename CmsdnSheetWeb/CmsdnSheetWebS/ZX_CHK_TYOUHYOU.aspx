<%@ Page Language="C#" AutoEventWireup="true" CodeFile="ZX_CHK_TYOUHYOU.aspx.cs" Inherits="ZX_CHK_TYOUHYOU" %>



<!DOCTYPE html>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>账票出力</title>
    <script src="jquery-ui-1.13.2/external/jquery/jquery.js"></script>
    <style>
        td {
            border: 1px solid #ccc;
        }

        div {
            text-align: center;
        }

        img {
            max-width: 900px;
        }

        .divTop {
            text-align: left;
            font-size:22px;
        }

            .divTop input {
                width: 130px;
                margin:1px 14px 1px 4px;
    /*              font-size:22px;*/
            }

        /* 打印样式 */
        @media print {
            body * {
                visibility: hidden; /* 隐藏所有元素 */
            }

            #divPanel, #divPanel * {
                visibility: visible; /* 只显示可打印区域 */
            }

            #divPanel {
                position: absolute; /* 确保打印区域在页面上的显示 */
                left: 0;
                top: 0;
            }
        }
    </style>

    <script>

        function SelChk() {
            if ($("#tbxLine").val() == ""
                && $("#tbxMake_no").val() == ""
                && $("#tbxSyouhinCd").val() == ""
                && $("#tbxKariMake_no").val() == ""
                && $("#tbxStDate").val() == ""
                && $("#tbxEdDate").val() == ""
            ) {
                alert("至少输入一个检索条件");
                return false;
            }
            return true;


        }


        function printDiv(divId) {
            //var printContents = document.getElementById(divId).innerHTML; // 获取可打印区域的内容
            //var originalContents = document.body.innerHTML; // 保存原始内容

            //document.body.innerHTML = printContents; // 替换页面内容为可打印内容

            $(".divTop").hide();


            setTimeout(function () {
                window.print(); // 调用打印功能
                //document.body.innerHTML = originalContents; // 恢复原始内容
                $(".divTop").show();
            }, 500);

        }

    </script>

</head>
<body>
    <form id="form1" runat="server">
        <div class="divTop">
            <%--生产线--%><asp:TextBox ID="tbxLine" runat="server" style="display:none;"></asp:TextBox>
            作番:&nbsp;&nbsp;&nbsp;<asp:TextBox ID="tbxMake_no" runat="server" placeholder="CP20240926000293"></asp:TextBox>
            

            商品/部品CD:<asp:TextBox ID="tbxSyouhinCd" runat="server" placeholder="RKMDU873L51"></asp:TextBox>
     
            假作番:<asp:TextBox ID="tbxKariMake_no" runat="server" placeholder="11-2-1"></asp:TextBox>
       <br />

            开始日:<asp:TextBox ID="tbxStDate" runat="server" placeholder="yyyy-mm-dd"></asp:TextBox>
            终了日:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
            <asp:TextBox ID="tbxEdDate" runat="server" placeholder="yyyy-mm-dd"></asp:TextBox>
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
            <asp:Button ID="btnSyuxturyoku" runat="server" Text="检索" OnClick="btnSyuxturyoku_Click" OnClientClick="return SelChk()" />
            <input type="button" value="PDF" onclick="printDiv('divPanel')" />

            <asp:Label ID="lblMsg" runat="server" Text="" ForeColor="Red"></asp:Label>
            <br />
            <hr />
        </div>
        
        <div runat="server" id="divPanel">
        </div>


    </form>

</body>
</html>
