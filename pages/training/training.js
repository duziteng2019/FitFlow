const exercises = require('../../utils/exercises.js');
const plans = require('../../utils/plans.js');
const training = require('../../utils/training.js');
const records = require('../../utils/records.js');

Page({
  data: {
    plan: null,
    exercises: [],
    currentExercise: null,
    nextExercise: null,
    currentIndex: 0,
    phase: 'exercise',
    completedExercises: 0,
    remainingSeconds: 0,
    progress: 0,
    blockTarget: '',
    completion: null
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

    this.setData({ plan: plan, exercises: viewExercises });
    this.startSession();
    if (wx.setKeepScreenOn) {
      wx.setKeepScreenOn({ keepScreenOn: true });
    }
    if (wx.enableAlertBeforeUnload) {
      wx.enableAlertBeforeUnload({ message: '训练尚未完成，确定离开吗？' });
    }
  },

  onUnload() {
    this.clearTimer();
    if (wx.setKeepScreenOn) {
      wx.setKeepScreenOn({ keepScreenOn: false });
    }
  },

  startSession() {
    const plan = this.data.plan;
    if (!plan) return;
    const session = training.createSession(plan);
    this.session = session;
    this.startedAt = session.startedAt;
    this.applySession(session);
  },

  applySession(session) {
    const plan = this.data.plan;
    if (!plan) return;

    const current = this.data.exercises[session.currentIndex] || null;
    const next = this.data.exercises[session.currentIndex + 1] || null;
    const total = this.data.exercises.length || 1;
    const progress = Math.min(100, Math.round((session.completedExercises / total) * 100));

    this.session = session;
    this.setData({
      currentExercise: current,
      nextExercise: next,
      currentIndex: session.currentIndex,
      phase: session.phase,
      completedExercises: session.completedExercises,
      remainingSeconds: session.remainingSeconds,
      progress: progress,
      blockTarget: current ? current.blockTarget : ''
    });

    if (session.phase === 'rest') {
      this.startRestTimer();
    } else {
      this.clearTimer();
    }

    if (session.phase === 'complete') {
      this.finishWorkout();
    }
  },

  onImgError() {
    if (!this.data.currentExercise._useStatic) {
      this.setData({ 'currentExercise._useStatic': true });
      return;
    }
    this.setData({ 'currentExercise._err': true });
  },

  onCompleteExercise() {
    if (!this.session || this.session.phase !== 'exercise') return;
    const next = training.completeExercise(this.session, this.data.plan);
    this.applySession(next);
  },

  onSkipExercise() {
    if (!this.session || this.session.phase !== 'exercise') return;
    const next = training.skipExercise(this.session, this.data.plan);
    this.applySession(next);
  },

  onFinishRest() {
    if (!this.session || this.session.phase !== 'rest') return;
    const next = training.finishRest(this.session, this.data.plan);
    this.applySession(next);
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

  finishWorkout() {
    if (this._finished) return;
    this._finished = true;
    this.clearTimer();

    if (wx.disableAlertBeforeUnload) {
      wx.disableAlertBeforeUnload();
    }

    const completedAt = Date.now();
    const record = records.createRecord({
      planId: this.data.plan.id,
      planName: this.data.plan.name,
      startedAt: this.startedAt,
      completedAt: completedAt,
      completedExercises: this.session ? this.session.completedExercises : this.data.completedExercises,
      totalExercises: this.data.exercises.length
    });
    const saved = records.saveRecord(record);

    this.setData({
      phase: 'complete',
      progress: 100,
      completion: {
        durationLabel: records.formatDuration(record.durationSeconds),
        completedExercises: record.completedExercises,
        totalExercises: record.totalExercises,
        saved: !!saved
      }
    });

    if (!saved) {
      wx.showToast({ title: '训练完成，记录未保存', icon: 'none' });
    }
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
    this._finished = false;
    this.setData({ completion: null });
    if (wx.enableAlertBeforeUnload) {
      wx.enableAlertBeforeUnload({ message: '训练尚未完成，确定离开吗？' });
    }
    this.startSession();
  },

  onShareAppMessage() {
    const plan = this.data.plan;
    if (!plan) return { title: 'FitFlow 跟练训练', path: 'pages/plans/plans' };
    if (this.data.phase === 'complete') {
      return {
        title: `我刚完成${plan.name}，一起动起来`,
        path: '/pages/plan-detail/plan-detail?id=' + plan.id
      };
    }
    return {
      title: plan.name + ' · 跟我一起完成今天的训练',
      path: '/pages/plan-detail/plan-detail?id=' + plan.id
    };
  }
});
