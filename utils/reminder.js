// 训练提醒时间与本地去重。
//
// 默认策略：训练完成后的第二天 19:00（隔天练一次）。
// 一次性订阅每次授权只能发送一条，所以每次训练完成后单独授权、单独保存一条提醒。

var TEMPLATE_ID = '-YgzcGMrLPOYOqMjASWpsBPmlaE5hs1s-zFKVCRHifQ';
var REMINDER_HOUR = 19;
var REMINDER_DAY_OFFSET = 2;
var STORAGE_PREFIX = 'ff_reminder_';

function pad(value) {
  return String(value).padStart(2, '0');
}

function getNextReminderAt(completedAt) {
  var base = new Date(completedAt || Date.now());
  var target = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + REMINDER_DAY_OFFSET,
    REMINDER_HOUR,
    0,
    0,
    0
  );
  if (target.getTime() <= (completedAt || Date.now())) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

function formatReminderLabel(timestamp) {
  var date = new Date(timestamp);
  return (date.getMonth() + 1) + '月' + date.getDate() + '日 ' +
    pad(date.getHours()) + ':' + pad(date.getMinutes());
}

function storageKey(planId, remindAt) {
  return STORAGE_PREFIX + planId + '_' + remindAt;
}

function isReminderSaved(planId, remindAt) {
  try {
    return !!wx.getStorageSync(storageKey(planId, remindAt));
  } catch (e) {
    return false;
  }
}

function markReminderSaved(planId, remindAt) {
  try {
    wx.setStorageSync(storageKey(planId, remindAt), 1);
  } catch (e) {
    // ignore
  }
}

module.exports = {
  TEMPLATE_ID: TEMPLATE_ID,
  REMINDER_HOUR: REMINDER_HOUR,
  REMINDER_DAY_OFFSET: REMINDER_DAY_OFFSET,
  getNextReminderAt: getNextReminderAt,
  formatReminderLabel: formatReminderLabel,
  isReminderSaved: isReminderSaved,
  markReminderSaved: markReminderSaved
};
