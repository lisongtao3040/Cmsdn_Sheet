/*Js Ex*/
String.prototype.PadLeft = function (len, charStr) {

    try {
        var s = this + '';
        if (len <= 0 || len < s.length) {
            return s;
        }

        return new Array(len - s.length + 1).join(charStr || '') + s;
    } catch (e) {

        console.log(s, len, e.message);

    }

}
String.prototype.PadRight = function (len, charStr) {
    try {
        var s = this + '';
        if (len <= 0 || len < s.length) {
            return s;
        }
        return s + new Array(len - s.length + 1).join(charStr || '');
    } catch (e) {

        console.log(s, len, e.message);

    }
}

String.prototype.Left = function (len) {
    var mainStr = this + '';
    if (len > 0) {
        return mainStr.substring(0, len)
    } else {
        return '';
    }
}

String.prototype.Right = function (lngLen) {
    var mainStr = this + '';
    if (mainStr.length - lngLen >= 0 && mainStr.length >= 0 && mainStr.length - lngLen <= mainStr.length) {
        return mainStr.substring(mainStr.length - lngLen, mainStr.length)
    }
    else { return '' }
}


String.prototype.Contains = function (charStr) {
    var mainStr = this + '';
    return (mainStr.indexOf(charStr) != -1)
}