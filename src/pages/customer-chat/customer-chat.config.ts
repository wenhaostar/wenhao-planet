export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '在线客服' })
  : { navigationBarTitleText: '在线客服' }
