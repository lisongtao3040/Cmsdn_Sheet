// ==UserScript==
// @name         OnSite Tools
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  复制
// @author       ziyi
// @match        http://*/*
// @match        https://*/*
// @icon         https://g.csdnimg.cn/static/logo/favicon32.ico
// @grant        none
// ==/UserScript==


/**/

(function () {
    'use strict';

    let url = window.location.href;
    // 创建 URL 对象
    const urlObject = new URL(url);
    // 提取域名
    const domain = urlObject.hostname;


    function AppendChildPageEvent() {
        (function () {
            'use strict';
            // 监听键盘事件
            document.addEventListener('keydown', function (event) {
                // 检查是否按下 Ctrl 和 B 键
                if (event.ctrlKey && (event.key === 'b' || event.key === 'B')) {
                    event.preventDefault(); // 防止默认行为


                    let win = window;
                    while (win.parent != null) {
                        win = win.parent;
                    }

                    // 为这个 div 设置样式
                    let eleDiv = document.createElement("div");
                    eleDiv.style.position = "fixed"; // 固定定位
                    eleDiv.style.bottom = "0";       // 距离底部 0
                    eleDiv.style.right = "0";        // 距离右边 0
                    eleDiv.style.width = "300px";    // 设置宽度
                    eleDiv.style.height = "200px";   // 设置高度
                    eleDiv.style.display = "none";   // 设置高度
                    eleDiv.style.backgroundColor = "lightblue"; // 设置背景颜色
                    eleDiv.style.zindex = 9999999999999999999;


                    // 向父窗口发送消息
                    win.document.body.appendChild(eleDiv);

                    console.log("子画面 按下 Ctrl+B");
                }
            });

        })();
        console.log("AppendChildPageEvent");
    }



    (function () {
        // 页面不是被其它页面 iframe 嵌入时才进行添加
        AppendChildPageEvent();

        if (self == top) {
            // 向原始页面添加倒计时元素
            //AppendMainPageEvent();
            //console.log('OK：'+url);
            //alert('OK');
        } else {
            //AppendChildPageEvent();
            // console.log('NG：'+url);
            //alert('NG');
        }
    })();

})();



let fraCtrlPanel_lis6 = win.document.getElementById('fraCtrlPanel_lis6');
let divCtrlPanel_lis6 = win.document.getElementById('divCtrlPanel_lis6');

if (fraCtrlPanel_lis6) {
} else {
    // 为这个 div 设置样式
    fraCtrlPanel_lis6 = document.createElement("frame");
    fraCtrlPanel_lis6.setAttribute('width', '100px');
    fraCtrlPanel_lis6.setAttribute('height', '100px');

    divCtrlPanel_lis6 = document.createElement("div");
    divCtrlPanel_lis6.setAttribute('id', 'OnsitePanel');
    divCtrlPanel_lis6.style.position = "fixed"; // 固定定位
    divCtrlPanel_lis6.style.bottom = "0";// 距离底部 0
    divCtrlPanel_lis6.style.right = "0";// 距离右边 0
    divCtrlPanel_lis6.style.width = "300px";// 设置宽度
    divCtrlPanel_lis6.style.height = "200px";// 设置高度
    //divCtrlPanel_lis6.style.display = "none";// 设置高度
    divCtrlPanel_lis6.style.backgroundColor = "lightblue"; // 设置背景颜色
    divCtrlPanel_lis6.style.zindex = '99999999999';
    divCtrlPanel_lis6.innerText = "fffffff";

    fraCtrlPanel_lis6.document.body.appendChild(divCtrlPanel_lis6);
    // 向父窗口发送消息
    //win.document.body.appendChild(divCtrlPanel_lis6);


    if (win.parent) win = win.parent;

    // 获取body的直接子元素<div>
    var bodyChildren = win.document.body.children;
    // 如果body内有子元素，则将新元素插入到第一个子元素之前
    if (bodyChildren.length > 0) {
        win.document.body.insertBefore(divCtrlPanel_lis6, bodyChildren[0]);
    } else {
        // 如果body内没有子元素，则直接将新元素添加到body内
        win.document.body.appendChild(divCtrlPanel_lis6);
    }


    // win.document.body.appendChild(fraCtrlPanel_lis6);


}