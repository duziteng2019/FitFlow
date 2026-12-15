// 轻量埋点封装：微信自定义分析 + 本地事件缓冲
//
// 使用方式：
//   const analytics = require('../../utils/analytics');
//   analytics.track('training_start', { plan_id: 'starter-fullbody' });
//
// 注意：wx.reportAnalytics 需要先在小程序后台「数据分析 → 自定义分析」
// 创建同名事件与参数，否则微信会忽略该次上报。事件清单见 docs/ANALYTICS.md。
// 为避免后台未配置时影响业务，这里全部做了静默降级。

var BUFFER_KEY = 'ff_analytics_buffer';
var MAX_BUFFER = 200;

function truncate(value, max) {
  var str = String(value);
  return str.length > max ? str.slice(0, max) : str;
}

// 微信自定义分析只接受字符串/数字/布尔值，这里做一次归一化。
function normalize(data) {
  var out = {};
  if (!data) return out;
  Object.keys(data).forEach(function (key) {
    var value = data[key];
    if (value === null) {
      out[key] = '';
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      out[key] = value;
    } else if (typeof value === 'string') {
      out[key] = truncate(value, 60);
    }
  });
  return out;
}

function track(event, data) {
  if (!event) return;
  var payload = normalize(data);

  // 1) 上报到微信自定义分析（未在后台配置时静默失败）
  try {
    if (typeof wx !== 'undefined' && typeof wx.reportAnalytics === 'function') {
      wx.reportAnalytics(event, payload);
    }
  } catch (e) {
    // 埋点失败不能影响主流程
  }

  // 2) 本地环形缓冲：开发调试、线上兜底排查都可用
  try {
    if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function' && typeof wx.setStorageSync === 'function') {
      var buffer = wx.getStorageSync(BUFFER_KEY) || [];
      buffer.push({ event: event, data: payload, ts: Date.now() });
      if (buffer.length > MAX_BUFFER) {
        buffer.splice(0, buffer.length - MAX_BUFFER);
      }
      wx.setStorageSync(BUFFER_KEY, buffer);
    }
  } catch (e) {
    // 存储满或不可用时忽略
  }
}

function getBuffer() {
  try {
    return (typeof wx !== 'undefined' && wx.getStorageSync(BUFFER_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function clear() {
  try {
    if (typeof wx !== 'undefined' && wx.removeStorageSync) {
      wx.removeStorageSync(BUFFER_KEY);
    }
  } catch (e) {
    // ignore
  }
}

module.exports = {
  track: track,
  getBuffer: getBuffer,
  clear: clear,
  BUFFER_KEY: BUFFER_KEY
};
