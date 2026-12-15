const records = require('../../utils/records.js');
const stats = require('../../utils/stats.js');
const analytics = require('../../utils/analytics.js');
const shareCard = require('../../utils/shareCard.js');

Page({
  data: {
    report: null,
    durationLabel: '0分钟',
    hasTraining: false,
    shareImagePath: '',
    cardGenerating: false,
    cardError: false
  },

  onLoad() {
    const raw = records.getRecords();
    const report = stats.getWeeklyReport(raw);
    this.setData({
      report: report,
      durationLabel: records.formatDuration(report.totalDurationSeconds),
      hasTraining: report.sessions > 0,
      cardGenerating: report.sessions > 0
    });
    analytics.track('weekly_report_view', {
      sessions: report.sessions,
      sets: report.totalSets
    });
    if (wx.setNavigationBarTitle) {
      wx.setNavigationBarTitle({ title: '本周训练周报' });
    }
  },

  onReady() {
    if (this.data.hasTraining) {
      this.generateShareImage();
    }
  },

  onUnload() {
    this._unloaded = true;
  },

  generateShareImage() {
    if (this._unloaded || this._shareImageGenerating || this.data.shareImagePath) return;
    if (typeof wx === 'undefined' || typeof wx.createSelectorQuery !== 'function') return;
    const report = this.data.report;
    if (!report || !report.sessions) {
      this.setData({ cardGenerating: false });
      return;
    }

    this._shareImageGenerating = true;
    this.setData({ cardGenerating: true, cardError: false });

    const query = wx.createSelectorQuery();
    query.select('#shareCanvas').fields({ node: true, size: true }).exec((res) => {
      if (this._unloaded) return;
      const item = res && res[0];
      if (!item || !item.node) {
        this._shareImageGenerating = false;
        this.setData({ cardGenerating: false, cardError: true });
        return;
      }

      shareCard.render(item.node, {
        type: 'weekly',
        sessions: report.sessions,
        goal: report.goal,
        durationLabel: this.data.durationLabel,
        sets: report.totalSets,
        exercises: report.totalExercises,
        streak: report.streak,
        rangeLabel: report.rangeLabel,
        days: report.days,
        footer: report.done ? '本周目标已完成，下周继续保持' : '下周继续，保持节奏'
      }).then((path) => {
        this._shareImageGenerating = false;
        if (this._unloaded) return;
        analytics.track('weekly_report_generated', { sessions: report.sessions });
        this.setData({ shareImagePath: path, cardGenerating: false, cardError: false });
      }).catch(() => {
        this._shareImageGenerating = false;
        if (this._unloaded) return;
        this.setData({ cardGenerating: false, cardError: true });
      });
    });
  },

  retryShareImage() {
    this.generateShareImage();
  },

  saveCard() {
    const path = this.data.shareImagePath;
    if (!path) {
      wx.showToast({ title: '周报卡还在生成中', icon: 'none' });
      return;
    }
    if (!wx.saveImageToPhotosAlbum) {
      wx.showToast({ title: '当前环境不支持保存图片', icon: 'none' });
      return;
    }

    analytics.track('weekly_report_save', {
      sessions: this.data.report ? this.data.report.sessions : 0
    });

    wx.saveImageToPhotosAlbum({
      filePath: path,
      success: () => {
        wx.showToast({ title: '已保存到相册', icon: 'success' });
      },
      fail: (err) => {
        const msg = (err && err.errMsg) || '';
        if (msg.indexOf('cancel') > -1) return;
        if (msg.indexOf('auth') > -1 || msg.indexOf('deny') > -1 || msg.indexOf('privacy') > -1) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中允许 FitFlow 保存图片到相册。',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm && wx.openSetting) wx.openSetting();
            }
          });
          return;
        }
        wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      }
    });
  },

  goTrain() {
    analytics.track('weekly_report_train', {});
    wx.switchTab({ url: '/pages/plans/plans' });
  },

  onShareAppMessage() {
    const report = this.data.report;
    analytics.track('share_menu', {
      page: 'weekly_report',
      sessions: report ? report.sessions : 0
    });
    const res = {
      title: report && report.sessions
        ? `我本周完成了 ${report.sessions}/${report.goal} 次训练，一起动起来 | FitFlow`
        : '10 分钟居家训练，先把习惯建立起来 | FitFlow',
      path: 'pages/beginner-plan/beginner-plan'
    };
    if (this.data.shareImagePath) res.imageUrl = this.data.shareImagePath;
    return res;
  }
});
