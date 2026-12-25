App({
  globalData: {
    engine: null
  },
  onLaunch() {
    console.log('[Nova3D] 小程序启动');
  },
  onHide() {
    console.log('[Nova3D] 切到后台');
  },
  onError(err) {
    console.error('[Nova3D] 全局错误', err);
  }
});