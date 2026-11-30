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

    function appendCountDownEle(align_items) {

        let eleDiv = document.createElement("div");
        //document.body.insertBefore(ele
        eleDiv.style.border = "1px solid #ccc"; // 设置边框

        // 为这个 div 设置样式
        eleDiv.style.position = "fixed"; // 固定定位
        eleDiv.style.bottom = "0";       // 距离底部 0
        eleDiv.style.right = "0";        // 距离右边 0
        eleDiv.style.width = "300px";    // 设置宽度
        eleDiv.style.height = "200px";   // 设置高度
        eleDiv.style.display = "none";   // 设置高度
        //eleDiv.style.maxWidth = "300px";    // 设置宽度
        //eleDiv.style.maxHeight = "200px";   // 设置高度
        eleDiv.style.backgroundColor = "lightblue"; // 设置背景颜色
        //eleDiv.style.padding = "10px";   // 设置内边距

        eleDiv.style.zindex = 9999999999999999999

        // 监听键盘事件
        document.addEventListener('keydown', function (event) {
            if (event.ctrlKey && (event.key === 'B' || event.key === 'b')) { // 检测 Ctrl + B


                // 切换 div 显示和隐藏状态
                if (eleDiv.style.display === 'none') {
                    eleDiv.style.display = 'block';
                } else {
                    eleDiv.style.display = 'none';
                }
                event.preventDefault(); // 阻止默认行为（例如打开书签）
            }
        });


        let eleUrl = document.createElement("div");
        eleUrl.innerText = domain;
        eleUrl.style.cursor = "move";    // 设置鼠标悬停时的光标为移动图标
        eleUrl.style.boxShadow = "0 0 10px rgba(0, 0, 0, 0.5)"; // 设置阴影
        eleDiv.appendChild(eleUrl);



        // 创建一个新的 div 元素
        var editableDiv = document.createElement("div");

        // 为这个 div 设置样式
        editableDiv.style.width = "100%";         // 设置宽度
        editableDiv.style.height = "100%";        // 设置高度
        editableDiv.style.border = "1px solid #ccc"; // 设置边框
        editableDiv.style.padding = "0px";        // 设置内边距
        //editableDiv.style.margin = "20px";         // 设置外边距
        editableDiv.style.boxShadow = "0 0 10px rgba(0, 0, 0, 0.5)"; // 设置阴影
        editableDiv.style.backgroundColor = "#f9f9f9"; // 设置背景颜色

        // 使这个 div 可编辑
        editableDiv.contentEditable = "true";

        // 设置 div 的初始内容
        //editableDiv.innerHTML = "这是一个可编辑的 div。点击这里开始编辑。";

        // 将 div 添加到 body 元素中
        eleDiv.appendChild(editableDiv);

        document.body.appendChild(eleDiv);

        // 添加拖动功能
        eleUrl.onmousedown = function (event) {

            // 获取鼠标点击位置
            let shiftX = event.clientX - eleDiv.getBoundingClientRect().left;
            let shiftY = event.clientY - eleDiv.getBoundingClientRect().top;

            // 移动 div 的函数
            function moveAt(clientX, clientY) {
                // 使用 clientX 和 clientY 减去偏移量来设置新位置
                eleDiv.style.left = clientX - shiftX + window.scrollX + 'px';
                eleDiv.style.top = clientY - shiftY + 'px';
            }

            // 初始化移动
            moveAt(event.clientX, event.clientY);

            // 当鼠标移动时，移动 div
            function onMouseMove(event) {
                moveAt(event.clientX, event.clientY);
            }

            for (let i = 0; i <= 2; i++) {
                try {
                    document.removeEventListener('mousemove', onMouseMove);
                } catch (e1) {
                }
            }

            // 绑定事件监听器
            document.addEventListener('mousemove', onMouseMove);

            // 当鼠标松开时，移除事件监听器
            eleUrl.onmouseup = function () {
                document.removeEventListener('mousemove', onMouseMove);
                eleUrl.onmouseup = null;
            };
        };


        var DB_NAME = "lis6_bjs_urls"; // 数据库名称
        var STORE_NAME = "lis6_bjs_Store"; // 对象存储名称
        var KEY_NAME = "domain"; // 用于存储的键值

        // 打开或创建数据库
        var openRequest = indexedDB.open(DB_NAME, 1);

        openRequest.onupgradeneeded = function (event) {
            let db = openRequest.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: KEY_NAME });
            }
        };

        openRequest.onsuccess = function (event) {
            let db = openRequest.result;

            // 从数据库中读取数据
            let transaction = db.transaction(STORE_NAME, "readonly");
            let store = transaction.objectStore(STORE_NAME);

            let getRequest = store.get(domain);
            getRequest.onsuccess = function () {
                if (getRequest.result) {
                    editableDiv.innerHTML = getRequest.result.content;

                    setTimeout(
                        function () {
                            eleDiv.style.left = getRequest.result.eleDiv_style_left;
                            eleDiv.style.top = getRequest.result.eleDiv_style_top;
                        }, 200
                    );

                } else {
                }
            };
            /*
                        let getRequest2 = store.get(domain_eleDiv_style_left);
                        getRequest2.onsuccess = function() {
                            if (getRequest2.result) {
                                eleDiv.style.left = getRequest2.result.content;
                            } else {
                            }
                        };
            
                        let getRequest3 = store.get(domain_eleDiv_style_top);
                        getRequest3.onsuccess = function() {
                            if (getRequest3.result) {
                                eleDiv.style.top = getRequest3.result.content;
                            } else {
                            }
                        };*/








            // 添加保存按钮
            const saveButton = document.createElement("button");
            saveButton.textContent = "SAVE";
            /*
            saveButton.style.position = "fixed";
            saveButton.style.top = "10px";
            saveButton.style.right = "10px";
            saveButton.style.zIndex = 1000;
            */
            eleUrl.appendChild(saveButton);

            // 保存数据到数据库
            saveButton.addEventListener("click", function () {

                const content = editableDiv.innerHTML; // 示例：保存整个页面的文本内容



                let transaction = db.transaction(STORE_NAME, "readwrite");
                let store = transaction.objectStore(STORE_NAME);
                //设置要保存的键值
                store.put({
                    domain: domain,
                    content: content,
                    eleDiv_style_left: eleDiv.style.left,
                    eleDiv_style_top: eleDiv.style.top
                });//URL

                /*
                store.put({domain_eleDiv_style_left: domain + "_style.left", content: eleDiv.style.left});//URL
                store.put({domain_eleDiv_style_top:  domain + "_style.top" , content: eleDiv.style.top}); //URL*/

                transaction.oncomplete = function () {
                    alert("Save success!");
                };

                transaction.onerror = function (event) {
                    console.error("保存失败:", event.target.error);
                };
            });
        };

        openRequest.onerror = function (event) {
            console.error("打开 IndexedDB 失败:", openRequest.error);
        };

    }

    (function () {
        // 页面不是被其它页面 iframe 嵌入时才进行添加
        if (self == top) {
            // 向原始页面添加倒计时元素
            appendCountDownEle('flex-end');
            console.log('OK：' + url);
            //alert('OK');
        } else {
            console.log('NG：' + url);
            //alert('NG');
        }
    })();

})();
