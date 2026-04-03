export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '意见栏'
    })
  : {
      navigationBarTitleText: '意见栏'
    }
