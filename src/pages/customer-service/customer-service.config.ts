export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '客服中心' })
  : { navigationBarTitleText: '客服中心' }
