// 训练提醒：扫描到期的 pending 提醒，调用微信订阅消息接口发送。
// 模板：训练提醒（一次性订阅）
// 关键词：thing9=训练名称，time2=预约时间，thing7=温馨提示

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const TEMPLATE_ID = '-YgzcGMrLPOYOqMjASWpsBPmlaE5hs1s-zFKVCRHifQ';
const PAGE = 'pages/training/training';
const MAX_PER_RUN = 100;

function pad(value) {
  return String(value).padStart(2, '0');
}

// 统一按北京时间展示，避免云函数运行时区差异。
function formatTime(timestamp) {
  const date = new Date(Number(timestamp) + 8 * 60 * 60 * 1000);
  return date.getUTCFullYear() + '年' +
    (date.getUTCMonth() + 1) + '月' +
    date.getUTCDate() + '日 ' +
    pad(date.getUTCHours()) + ':' + pad(date.getUTCMinutes());
}

function buildMessageData(doc) {
  return {
    thing9: { value: String(doc.planName || '今日训练').slice(0, 20) },
    time2: { value: formatTime(doc.remindAt) },
    thing7: { value: String(doc.tip || '训练前记得热身').slice(0, 20) }
  };
}

exports.main = async () => {
  const now = Date.now();
  const result = await db.collection('training_reminders')
    .where({
      status: 'pending',
      remindAt: _.lte(now)
    })
    .limit(MAX_PER_RUN)
    .get();

  const summary = {
    total: result.data.length,
    sent: 0,
    failed: 0,
    errors: []
  };

  for (const doc of result.data) {
    try {
      if (!doc._openid) {
        throw new Error('missing openid');
      }

      await cloud.openapi.subscribeMessage.send({
        touser: doc._openid,
        templateId: TEMPLATE_ID,
        page: PAGE + '?id=' + encodeURIComponent(doc.planId || ''),
        data: buildMessageData(doc),
        miniprogramState: 'formal'
      });

      await db.collection('training_reminders').doc(doc._id).update({
        data: {
          status: 'sent',
          sentAt: Date.now()
        }
      });
      summary.sent++;
    } catch (err) {
      const message = String((err && err.errMsg) || err || 'unknown error').slice(0, 200);
      await db.collection('training_reminders').doc(doc._id).update({
        data: {
          status: 'failed',
          failedAt: Date.now(),
          error: message
        }
      });
      summary.failed++;
      summary.errors.push({ id: doc._id, error: message });
    }
  }

  return summary;
};
