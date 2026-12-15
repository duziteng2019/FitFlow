Component({
  properties: {
    sessions: {
      type: Array,
      value: []
    },
    completed: {
      type: Number,
      value: 0
    },
    total: {
      type: Number,
      value: 3
    }
  },

  data: {
    percent: 0
  },

  lifetimes: {
    attached() {
      this.refreshPercent();
    }
  },

  observers: {
    'completed, total': function () {
      this.refreshPercent();
    }
  },

  methods: {
    refreshPercent() {
      const total = this.data.total || 0;
      const completed = this.data.completed || 0;
      this.setData({
        percent: total ? Math.min(100, Math.round((completed / total) * 100)) : 0
      });
    },

    onStart(e) {
      this.triggerEvent('start', { planId: e.currentTarget.dataset.id });
    },

    onOpen(e) {
      this.triggerEvent('open', { planId: e.currentTarget.dataset.id });
    }
  }
});
