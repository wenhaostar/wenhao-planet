export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '商家登录' })
  : { navigationBarTitleText: '商家登录' }
