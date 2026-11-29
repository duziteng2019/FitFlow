Component({
  properties: {
    title: {
      type: String,
      value: ''
    },
    back: {
      type: Boolean,
      value: false
    }
  },

  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    totalHeight: 64
  },

  lifetimes: {
    attached() {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const statusBarHeight = info.statusBarHeight || 20;
      const navBarHeight = 44;
      this.setData({
        statusBarHeight: statusBarHeight,
        navBarHeight: navBarHeight,
        totalHeight: statusBarHeight + navBarHeight
      });
    }
  },

  methods: {
    goBack() {
      if (getCurrentPages().length > 1) {
        wx.navigateBack({ delta: 1 });
        return;
      }
      wx.switchTab({ url: '/pages/index/index' });
    }
  }
});
