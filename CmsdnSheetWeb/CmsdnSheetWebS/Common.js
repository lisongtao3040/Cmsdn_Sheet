
function ShowLoading() {
    document.getElementById('loading').style.display = 'block';
}

function HideLoading(rtl) {
    document.getElementById('loading').style.display = 'none';
    return rtl;
}
var isDebug = false;

function logToScreen(...messages) {
    if (!isDebug) return;

    const outputDiv = document.getElementById('debugDiv');
    const messageElement = document.createElement('div');

    // 将所有参数转换为字符串
    const outputMessage = messages.map(msg => {
        // 对于对象和数组，使用 JSON.stringify() 转换
        if (typeof msg === 'object') {
            try {
                return JSON.stringify(msg, null, 2);  // 格式化输出
            } catch (e) {
                return '[Circular]';  // 如果对象循环引用，则返回特定字符串
            }
        }
        return String(msg); // 其他类型直接转换为字符串
    }).join(' '); // 用空格连接多个参数

    messageElement.textContent = outputMessage; // 使用 textContent 避免 XSS 攻击
    outputDiv.appendChild(messageElement);
    // 滚动到底部
    outputDiv.scrollTop = outputDiv.scrollHeight;

}


function debounce(func, delay, immediate = false) {
    let timeout;

    const debounced = function (...args) {
        const context = this;

        const later = () => {
            timeout = null;
            if (!immediate) func.apply(context, args);
        };

        const callNow = immediate && !timeout;

        clearTimeout(timeout);
        timeout = setTimeout(later, delay);

        if (callNow) func.apply(context, args);
    };

    debounced.cancel = () => {
        clearTimeout(timeout);
        timeout = null;
    };

    return debounced;
}

// 防抖函数
function debounce2(fn, delay) {
    let timer;
    return function () {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, arguments), delay);
    };
}

function $$LG(keyName) {
    return localStorage.getItem(keyName) == null ? null : JSON.parse(localStorage.getItem(keyName));
}

function extractNumbers(str) {
    // 使用正则表达式匹配以 'c' 开头，后面跟着数字
    const regex = /c[_]?(\d+)/;
    const match = str.match(regex);
    // 如果匹配成功，返回捕获的数字部分，否则返回 null
    return match ? parseInt(match[1]) : null;
}
