const STORAGE_KEY = 'ff_training_records';
const MAX_RECORDS = 120;

function parseRecords(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(value) ? value.filter(function (item) {
      return item && typeof item === 'object';
    }) : [];
  } catch (error) {
    return [];
  }
}

function appendRecord(records, record, limit) {
  const max = limit || MAX_RECORDS;
  return [record].concat(Array.isArray(records) ? records : []).slice(0, max);
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(seconds || 0));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  if (remainder === 0) return minutes + '分钟';
  if (minutes === 0) return remainder + '秒';
  return minutes + '分' + remainder + '秒';
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function formatRecordDate(timestamp) {
  const date = new Date(timestamp);
  return (date.getMonth() + 1) + '月' + date.getDate() + '日 ' +
    pad(date.getHours()) + ':' + pad(date.getMinutes());
}

function createRecord(input) {
  const completedAt = input.completedAt || Date.now();
  const startedAt = input.startedAt || completedAt;
  const durationSeconds = typeof input.durationSeconds === 'number'
    ? Math.max(0, Math.round(input.durationSeconds))
    : Math.max(0, Math.round((completedAt - startedAt) / 1000));
  return {
    id: input.planId + '-' + completedAt,
    planId: input.planId,
    planName: input.planName,
    completedAt: completedAt,
    durationSeconds: durationSeconds,
    completedExercises: input.completedExercises || 0,
    totalExercises: input.totalExercises || 0,
    completedSets: input.completedSets || 0,
    totalSets: input.totalSets || 0,
    setRecords: Array.isArray(input.setRecords) ? input.setRecords : []
  };
}

function getRecords() {
  try {
    return parseRecords(wx.getStorageSync(STORAGE_KEY));
  } catch (error) {
    return [];
  }
}

function saveRecord(record) {
  try {
    const next = appendRecord(getRecords(), record);
    wx.setStorageSync(STORAGE_KEY, next);
    return next;
  } catch (error) {
    return null;
  }
}

function decorateRecord(record) {
  return Object.assign({}, record, {
    durationLabel: formatDuration(record.durationSeconds),
    dateLabel: formatRecordDate(record.completedAt),
    setsLabel: record.totalSets
      ? (record.completedSets || 0) + '/' + record.totalSets + ' 组'
      : ''
  });
}

module.exports = {
  STORAGE_KEY: STORAGE_KEY,
  MAX_RECORDS: MAX_RECORDS,
  parseRecords: parseRecords,
  appendRecord: appendRecord,
  formatDuration: formatDuration,
  formatRecordDate: formatRecordDate,
  createRecord: createRecord,
  getRecords: getRecords,
  saveRecord: saveRecord,
  decorateRecord: decorateRecord
};
