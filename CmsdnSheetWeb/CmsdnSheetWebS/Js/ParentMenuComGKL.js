//var ParentMenuMainParam;
//// 使用 URLSearchParams
//var queryString = window.location.search;
//var urlParams = new URLSearchParams(queryString);
//var G_line_cd = urlParams.get('line_cd') ? urlParams.get('line_cd') : '111';
function CustomURLSearchParams(queryString) {
    this.params = {};

    // 初始化时解析查询字符串
    if (queryString) {
        // 去掉开头的问号
        if (queryString.charAt(0) === '?') {
            queryString = queryString.substring(1);
        }

        // 分割参数对
        var pairs = queryString.split('&');
        for (var i = 0; i < pairs.length; i++) {
            var pair = pairs[i].split('=');
            var key = decodeURIComponent(pair[0]);
            var value = pair.length > 1 ? decodeURIComponent(pair[1]) : '';

            // 将参数存入对象
            this.params[key] = value;
        }
    }
}

// 方法：获取参数值
CustomURLSearchParams.prototype.get = function (name) {
    return this.params[name] || null;
};

// 方法：检查参数是否存在
CustomURLSearchParams.prototype.has = function (name) {
    return this.params.hasOwnProperty(name);
};

// 方法：获取所有参数
CustomURLSearchParams.prototype.entries = function () {
    var entries = [];
    for (var key in this.params) {
        if (this.params.hasOwnProperty(key)) {
            entries.push([key, this.params[key]]);
        }
    }
    return entries;
};

// 使用示例
var queryString = window.location.search;
var urlParams = new CustomURLSearchParams(queryString);

var G_line_cd = urlParams.get('line_cd') || '111';