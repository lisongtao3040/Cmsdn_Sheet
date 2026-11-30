var ParentMenuMainParam;
// 使用 URLSearchParams
var queryString = window.location.search;
var urlParams = new URLSearchParams(queryString);
var G_line_cd = urlParams.get('line_cd') ? urlParams.get('line_cd') : '111';
