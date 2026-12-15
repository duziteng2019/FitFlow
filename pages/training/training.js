const exercises = require('../../utils/exercises.js');
const plans = require('../../utils/plans.js');
const training = require('../../utils/training.js');
const records = require('../../utils/records.js');
const stats = require('../../utils/stats.js');
const analytics = require('../../utils/analytics.js');
const shareCard = require('../../utils/shareCard.js');
const sessionStore = require('../../utils/sessionStore.js');
const reminder = require('../../utils/reminder.js');

const WEIGHTED_EQUIPMENT = [
  'dumbbell', 'barbell', 'kettlebell', 'cable', 'leverage machine',
  'smith machine', 'ez barbell', 'weighted', 'olympic barbell',
  'trap bar', 'sled machine', 'hammer'
];

function isWeighted(exercise) {
  return !!exercise && WEIGHTED_EQUIPMENT.indexOf(exercise.equipment) > -1;
}

function buildResumeLabel(session, list) {
  const index = Math.min(session.currentIndex || 0, Math.max(0, list.length - 1));
  const current = list[index];
  if (!current) return '已恢复上次训练';
  const name = current.nameZh || current.name;
  const total = training.getBlockSets(current);
  const setNumber = Math.min((session.currentSet || 0) + 1, total);
  if (session.phase === 'rest') {
    return '已恢复上次训练 · ' + name + ' 休息中';
  }
  return '已恢复上次训练 · ' + name + ' 第 ' + setNumber + '/' + total + ' 组';
}

Page({
  data: {
    plan: null,
    exercises: [],
    currentExercise: null,
    phase: 'exercise',
    currentIndex: 0,
    currentSetNumber: 1,
    currentSetTotal: 1,
    completedExercises: 0,
    completedSets: 0,
    totalSets: 0,
    progress: 0,
    blockTarget: '',
    setDots: [],
    isTimeBased: false,
    targetLabel: '',
    actualReps: 0,
    actualSeconds: 0,
    actualWeight: 0,
    showWeight: false,
    feel: 'ok',
    feelOptions: [
      { value: 'easy', label: '轻松' },
      { value: 'ok', label: '适中' },
      { value: 'hard', label: '吃力' }
    ],
    nextLabel: '',
    remainingSeconds: 0,
    resumed: false,
    resumeLabel: '',
    completion: null,
    shareCardPath: '',
    cardGenerating: false,
    cardError: false,
    streak: 0,
    weekSessions: 0,
    weekGoal: 3,
    streakSummary: '',
    reminderAt: 0,
    reminderLabel: '',
    reminderEnabled: false,
    reminderSaving: false
  },

  onLoad(query) {
    const plan = plans.getPlanById(query.id);
    if (!plan) {
      this.setData({ plan: null });
      return;
    }

    const viewExercises = plan.exercises
      .map((block, index) => {
        const exercise = exercises.getById(block.exerciseId);
        if (!exercise) return null;
        return Object.assign({}, exercise, block, {
          index: index,
          blockTarget: training.getBlockTargetText(block),
          _err: false
        });
      })
      .filter(Boolean);

    const saved = sessionStore.load(plan.id, plan);
    this._resumed = !!saved;
    this.setData({
      plan: plan,
      exercises: viewExercises,
      resumed: !!saved,
      resumeLabel: saved ? buildResumeLabel(saved, viewExercises) : ''
    });

    analytics.track('training_start', {
      plan_id: plan.id,
      resumed: saved ? 1 : 0
    });

    this.startSession(saved);
    if (wx.setKeepScreenOn) {
      wx.setKeepScreenOn({ keepScreenOn: true });
    }
    if (wx.enableAlertBeforeUnload) {
      wx.enableAlertBeforeUnload({ message: '训练尚未完成，进度已保存，确定离开吗？' });
    }
  },

  onShow() {
    if (!this.session || this.session.phase === 'complete') return;
    this._segmentStartedAt = Date.now();
    if (this.session.phase === 'rest') {
      this.startRestTimer();
    }
  },

  onHide() {
    this.pauseSession();
    this.clearTimer();
  },

  onUnload() {
    this._unloaded = true;
    this.pauseSession();
    this.clearTimer();
    if (wx.setKeepScreenOn) {
      wx.setKeepScreenOn({ keepScreenOn: false });
    }
  },

  startSession(saved) {
    const plan = this.data.plan;
    if (!plan) return;
    this._finished = false;
    const session = saved || training.createSession(plan);
    this.session = session;
    this._segmentStartedAt = Date.now();
    this.applySession(session);
  },

  // 只累计当前活跃时长，避免用户中途退出后把离开的时间算进训练时长。
  accumulateElapsed() {
    if (!this.session) return;
    const now = Date.now();
    const started = this._segmentStartedAt || now;
    const delta = Math.max(0, Math.floor((now - started) / 1000));
    this.session = Object.assign({}, this.session, {
      elapsedSeconds: (this.session.elapsedSeconds || 0) + delta
    });
    this._segmentStartedAt = now;
  },

  pauseSession() {
    if (!this.session || this._finished) return;
    this.accumulateElapsed();
    sessionStore.save(this.session);
  },

  applySession(session) {
    const plan = this.data.plan;
    if (!plan) return;

    const current = this.data.exercises[session.currentIndex] || null;
    const currentSetTotal = current ? training.getBlockSets(current) : 1;
    const currentSetIndex = Math.max(0, Math.min(session.currentSet || 0, currentSetTotal - 1));
    const currentSetNumber = session.phase === 'complete' ? currentSetTotal : currentSetIndex + 1;
    const doneSets = Math.min(session.currentSet || 0, currentSetTotal);
    const setDots = [];
    for (let i = 0; i < currentSetTotal; i++) {
      setDots.push({ index: i, done: i < doneSets, current: i === doneSets });
    }

    const nextInfo = session.phase === 'rest' ? training.getNextInfo(session, plan) : null;
    const nextExercise = nextInfo ? this.data.exercises[nextInfo.index] : null;
    let nextLabel = '';
    if (nextInfo) {
      const nextName = nextExercise ? (nextExercise.nameZh || nextExercise.name) : '';
      nextLabel = nextInfo.index === session.currentIndex
        ? '下一组：第 ' + nextInfo.setNumber + ' / ' + nextInfo.totalSets + ' 组 · ' + nextName
        : '下一个动作：' + nextName;
    }

    if (this._lastExerciseIndex !== session.currentIndex) {
      this._lastExerciseIndex = session.currentIndex;
      const priorSets = (session.sets && session.sets[session.currentIndex]) || [];
      this._lastWeight = priorSets.length
        ? priorSets[priorSets.length - 1].weight
        : ((current && current.weight) || 0);
    }

    const isTimeBased = !!(current && !current.reps && current.seconds);
    const blockReps = current && current.reps ? current.reps : 0;
    const blockSeconds = current && current.seconds ? current.seconds : 0;
    const targetLabel = isTimeBased
      ? '目标 ' + blockSeconds + ' 秒'
      : '目标 ' + blockReps + ' 次';

    this.session = session;
    this.setData({
      currentExercise: current,
      phase: session.phase,
      currentIndex: session.currentIndex,
      currentSetNumber: currentSetNumber,
      currentSetTotal: currentSetTotal,
      completedExercises: session.completedExercises || 0,
      completedSets: session.completedSets || 0,
      totalSets: session.totalSets || training.getTotalSets(plan),
      progress: training.getProgress(session, plan),
      blockTarget: current ? current.blockTarget : '',
      setDots: setDots,
      isTimeBased: isTimeBased,
      targetLabel: targetLabel,
      actualReps: blockReps,
      actualSeconds: blockSeconds,
      actualWeight: this._lastWeight || 0,
      showWeight: isWeighted(current),
      feel: 'ok',
      nextLabel: nextLabel,
      remainingSeconds: session.remainingSeconds
    });

    if (session.phase === 'rest') {
      this.startRestTimer();
    } else {
      this.clearTimer();
    }

    if (session.phase === 'complete') {
      this.finishWorkout();
    } else {
      sessionStore.save(session);
    }
  },

  adjustReps(e) {
    const delta = Number(e.currentTarget.dataset.delta) || 0;
    const next = Math.max(0, Math.min(999, (this.data.actualReps || 0) + delta));
    this.setData({ actualReps: next });
  },

  adjustSeconds(e) {
    const delta = Number(e.currentTarget.dataset.delta) || 0;
    const next = Math.max(0, Math.min(3600, (this.data.actualSeconds || 0) + delta));
    this.setData({ actualSeconds: next });
  },

  adjustWeight(e) {
    const delta = Number(e.currentTarget.dataset.delta) || 0;
    const next = Math.max(0, Math.round(((this.data.actualWeight || 0) + delta) * 10) / 10);
    this.setData({ actualWeight: next });
  },

  selectFeel(e) {
    this.setData({ feel: e.currentTarget.dataset.value });
  },

  onCompleteSet() {
    if (!this.session || this.session.phase !== 'exercise') return;
    if (!this.data.currentExercise) return;

    this.accumulateElapsed();
    const weight = this.data.showWeight ? this.data.actualWeight : 0;
    this._lastWeight = weight;

    const next = training.completeSet(this.session, this.data.plan, {
      reps: this.data.actualReps,
      seconds: this.data.actualSeconds,
      weight: weight,
      feel: this.data.feel
    });

    analytics.track('set_complete', {
      plan_id: this.data.plan.id,
      exercise_id: this.data.currentExercise.id,
      set_number: this.data.currentSetNumber,
      set_total: this.data.currentSetTotal
    });
    this.applySession(next);
  },

  onSkipExercise() {
    if (!this.session || this.session.phase !== 'exercise') return;
    this.accumulateElapsed();
    analytics.track('exercise_skip', {
      plan_id: this.data.plan.id,
      exercise_id: this.data.currentExercise ? this.data.currentExercise.id : ''
    });
    const next = training.skipExercise(this.session, this.data.plan);
    this.applySession(next);
  },

  onFinishRest() {
    if (!this.session || this.session.phase !== 'rest') return;
    this.accumulateElapsed();
    const next = training.finishRest(this.session, this.data.plan);
    this.applySession(next);
  },

  restartSession() {
    wx.showModal({
      title: '重新开始',
      content: '会清空当前训练进度，从第一组重新开始。',
      confirmText: '重新开始',
      success: (res) => {
        if (!res.confirm) return;
        sessionStore.clear();
        this._resumed = false;
        this._finished = false;
        this._lastWeight = 0;
        this._lastExerciseIndex = -1;
        this.setData({ resumed: false, resumeLabel: '' });
        this.startSession();
      }
    });
  },

  startRestTimer() {
    this.clearTimer();
    this.timer = setInterval(() => {
      if (!this.session || this.session.phase !== 'rest') return;
      const next = training.tickSession(this.session, this.data.plan);
      if (next.phase === 'rest') {
        this.session = next;
        this.setData({ remainingSeconds: next.remainingSeconds });
      } else {
        this.accumulateElapsed();
        this.applySession(next);
      }
    }, 1000);
  },

  clearTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  },

  onImgError() {
    if (!this.data.currentExercise._useStatic) {
      this.setData({ 'currentExercise._useStatic': true });
      return;
    }
    this.setData({ 'currentExercise._err': true });
  },

  finishWorkout() {
    if (this._finished) return;
    this._finished = true;
    this.clearTimer();
    this.accumulateElapsed();

    if (wx.disableAlertBeforeUnload) {
      wx.disableAlertBeforeUnload();
    }
    sessionStore.clear();

    const completedAt = Date.now();
    const reminderAt = reminder.getNextReminderAt(completedAt);
    const reminderSaved = reminder.isReminderSaved(this.data.plan.id, reminderAt);
    const session = this.session || {};
    const record = records.createRecord({
      planId: this.data.plan.id,
      planName: this.data.plan.name,
      completedAt: completedAt,
      durationSeconds: session.elapsedSeconds || 0,
      completedExercises: session.completedExercises || 0,
      totalExercises: this.data.exercises.length,
      completedSets: session.completedSets || 0,
      totalSets: session.totalSets || training.getTotalSets(this.data.plan),
      setRecords: session.sets || []
    });
    const saved = records.saveRecord(record);
    this._lastRecord = record;
    const week = stats.getStats(records.getRecords());

    analytics.track('training_complete', {
      plan_id: this.data.plan.id,
      duration: record.durationSeconds,
      completed: record.completedExercises,
      total: record.totalExercises,
      sets: record.completedSets,
      total_sets: record.totalSets
    });

    this.setData({
      phase: 'complete',
      progress: 100,
      shareCardPath: '',
      cardError: false,
      cardGenerating: true,
      streak: week.streak,
      weekSessions: week.weekSessions,
      weekGoal: week.weekGoal,
      streakSummary: week.streak > 0
        ? '连续训练第 ' + week.streak + ' 天 · 本周 ' + week.weekSessions + '/' + week.weekGoal + ' 次'
        : '',
      reminderAt: reminderAt,
      reminderLabel: reminder.formatReminderLabel(reminderAt),
      reminderEnabled: reminderSaved,
      reminderSaving: false,
      completion: {
        durationLabel: records.formatDuration(record.durationSeconds),
        completedExercises: record.completedExercises,
        totalExercises: record.totalExercises,
        completedSets: record.completedSets,
        totalSets: record.totalSets,
        saved: !!saved
      }
    });

    this.scheduleShareCard(record);

    if (!saved) {
      wx.showToast({ title: '训练完成，记录未保存', icon: 'none' });
    }
  },

  // 等完成页渲染出 canvas 后再生成成绩卡
  scheduleShareCard(record) {
    if (typeof wx === 'undefined' || typeof wx.createSelectorQuery !== 'function') {
      this.setData({ cardGenerating: false, cardError: true });
      return;
    }
    const run = () => this.generateShareCard(record);
    if (wx.nextTick) {
      // 等完成页渲染出 canvas，再留一帧给节点挂载
      wx.nextTick(() => setTimeout(run, 50));
    } else {
      setTimeout(run, 80);
    }
  },

  generateShareCard(record) {
    if (this._unloaded) return;
    if (!record || !this.data.plan || !this.data.completion) return;
    this.setData({ cardGenerating: true, cardError: false, shareCardPath: '' });

    const query = wx.createSelectorQuery();
    query.select('#shareCanvas').fields({ node: true, size: true }).exec((res) => {
      if (this._unloaded) return;
      const item = res && res[0];
      if (!item || !item.node) {
        this.setData({ cardGenerating: false, cardError: true });
        return;
      }
      const completion = this.data.completion;
      shareCard.render(item.node, {
        planName: this.data.plan.name,
        durationLabel: completion.durationLabel,
        completedExercises: completion.completedExercises,
        totalExercises: completion.totalExercises,
        dateLabel: records.formatRecordDate(record.completedAt)
      }).then((path) => {
        if (this._unloaded) return;
        analytics.track('share_card_generated', { plan_id: this.data.plan.id });
        this.setData({ shareCardPath: path, cardGenerating: false, cardError: false });
      }).catch(() => {
        if (this._unloaded) return;
        this.setData({ cardGenerating: false, cardError: true });
      });
    });
  },

  retryShareCard() {
    if (this._lastRecord) this.generateShareCard(this._lastRecord);
  },

  saveCard() {
    const path = this.data.shareCardPath;
    if (!path) {
      wx.showToast({ title: '成绩卡还在生成中', icon: 'none' });
      return;
    }
    if (!wx.saveImageToPhotosAlbum) {
      wx.showToast({ title: '当前环境不支持保存图片', icon: 'none' });
      return;
    }
    analytics.track('share_card_save', {
      plan_id: this.data.plan ? this.data.plan.id : ''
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

  enableReminder() {
    if (!this.data.reminderAt || this.data.reminderEnabled || this.data.reminderSaving) return;
    if (!wx.requestSubscribeMessage) {
      wx.showToast({ title: '当前版本不支持订阅消息', icon: 'none' });
      return;
    }

    const tmplId = reminder.TEMPLATE_ID;
    wx.requestSubscribeMessage({
      tmplIds: [tmplId],
      success: (res) => {
        if (res && res[tmplId] === 'accept') {
          this.saveReminder();
          return;
        }
        wx.showToast({ title: '未开启提醒', icon: 'none' });
      },
      fail: () => {
        wx.showToast({ title: '开启失败，请稍后重试', icon: 'none' });
      }
    });
  },

  saveReminder() {
    if (!wx.cloud) {
      wx.showToast({ title: '云开发未初始化', icon: 'none' });
      return;
    }

    let db;
    try {
      db = wx.cloud.database();
    } catch (e) {
      wx.showToast({ title: '云开发未初始化', icon: 'none' });
      return;
    }

    this.setData({ reminderSaving: true });
    db.collection('training_reminders').add({
      data: {
        planId: this.data.plan.id,
        planName: this.data.plan.name,
        remindAt: this.data.reminderAt,
        status: 'pending',
        templateId: reminder.TEMPLATE_ID,
        tip: '训练前记得热身',
        createdAt: Date.now()
      }
    }).then(() => {
      reminder.markReminderSaved(this.data.plan.id, this.data.reminderAt);
      this.setData({ reminderSaving: false, reminderEnabled: true });
      analytics.track('training_reminder_enabled', {
        plan_id: this.data.plan.id,
        remind_at: this.data.reminderAt
      });
      wx.showToast({ title: '已开启训练提醒', icon: 'success' });
    }).catch((err) => {
      this.setData({ reminderSaving: false });
      analytics.track('training_reminder_failed', {
        plan_id: this.data.plan.id,
        error: (err && err.errMsg) || 'unknown'
      });
      wx.showToast({ title: '保存失败，请稍后重试', icon: 'none' });
    });
  },

  viewDetail() {
    const current = this.data.currentExercise;
    if (!current) return;
    wx.navigateTo({ url: '/pages/detail/detail?id=' + current.id });
  },

  goBackToPlan() {
    if (getCurrentPages().length > 1) {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.switchTab({ url: '/pages/plans/plans' });
  },

  trainAgain() {
    sessionStore.clear();
    this._finished = false;
    this._resumed = false;
    this._lastWeight = 0;
    this._lastExerciseIndex = -1;
    this.setData({
      completion: null,
      shareCardPath: '',
      cardGenerating: false,
      cardError: false,
      resumed: false,
      resumeLabel: '',
      reminderAt: 0,
      reminderLabel: '',
      reminderEnabled: false,
      reminderSaving: false
    });
    if (wx.enableAlertBeforeUnload) {
      wx.enableAlertBeforeUnload({ message: '训练尚未完成，进度已保存，确定离开吗？' });
    }
    this.startSession();
  },

  onShareAppMessage() {
    const plan = this.data.plan;
    analytics.track('share_menu', {
      page: 'training',
      plan_id: plan ? plan.id : '',
      phase: this.data.phase,
      has_card: this.data.shareCardPath ? 1 : 0
    });
    if (!plan) return { title: 'FitFlow 跟练训练', path: 'pages/plans/plans' };
    const first = this.data.exercises[0];
    const exerciseImage = first && first.image ? first.image : '';
    // 完成页优先用生成的成绩卡作为分享缩略图
    const imageUrl = this.data.shareCardPath || exerciseImage;
    if (this.data.phase === 'complete') {
      const completion = this.data.completion;
      const duration = completion ? completion.durationLabel : '';
      const res = {
        title: `我刚完成「${plan.name}」${duration ? '，' + duration : ''}，一起动起来`,
        path: '/pages/plan-detail/plan-detail?id=' + plan.id
      };
      if (imageUrl) res.imageUrl = imageUrl;
      return res;
    }
    const res = {
      title: plan.name + ' · 跟我一起完成今天的训练',
      path: '/pages/plan-detail/plan-detail?id=' + plan.id
    };
    if (imageUrl) res.imageUrl = imageUrl;
    return res;
  }
});
