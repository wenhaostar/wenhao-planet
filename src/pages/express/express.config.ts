export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '代收发快递' })
  : { navigationBarTitleText: '代收发快递' }
