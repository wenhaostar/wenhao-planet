import { View, Text, ScrollView } from '@tarojs/components'

export default function Privacy() {
  return (
    <ScrollView className="min-h-screen bg-gray-50 p-4">
      <View className="bg-white rounded-lg p-4">
        <Text className="block text-xl font-bold text-center mb-4">隐私政策</Text>
        <Text className="block text-sm text-gray-600 mb-4">更新日期：2024年1月1日</Text>
        
        <View className="space-y-4 text-sm text-gray-700 leading-relaxed">
          <Text className="block font-semibold">一、信息收集</Text>
          <Text className="block">
            1. 为了给您提供更好的服务，我们可能会收集您的以下信息：
            {'\n'}• 设备信息：包括设备型号、操作系统版本等
            {'\n'}• 位置信息：经您授权后获取您的位置信息
            {'\n'}• 订单信息：您在本程序中的交易记录
            {'\n'}• 联系人信息：收货地址、联系电话等
          </Text>

          <Text className="block font-semibold">二、信息使用</Text>
          <Text className="block">
            1. 我们收集的信息将用于以下目的：
            {'\n'}• 提供商品展示和交易服务
            {'\n'}• 订单配送和售后服务
            {'\n'}• 改进我们的产品和服务
            {'\n'}• 向您推送最新的优惠信息
          </Text>

          <Text className="block font-semibold">三、信息共享</Text>
          <Text className="block">
            1. 未经您的同意，我们不会向第三方出售或泄露您的个人信息。
            {'\n'}2. 以下情况除外：
            {'\n'}• 法律法规要求
            {'\n'}• 保护我们的合法权益
            {'\n'}• 与商家共享订单信息以便完成交易
          </Text>

          <Text className="block font-semibold">四、信息安全</Text>
          <Text className="block">
            1. 我们采用行业标准的安全措施保护您的个人信息。
            {'\n'}2. 请您妥善保管您的账号和密码信息。
            {'\n'}3. 如发现任何安全漏洞，请立即联系我们。
          </Text>

          <Text className="block font-semibold">五、Cookies使用</Text>
          <Text className="block">
            1. 我们可能使用Cookies来提升您的使用体验。
            {'\n'}2. Cookies是存储在您设备上的小型文本文件。
            {'\n'}3. 您可以在设置中关闭Cookies功能，但这可能影响部分功能。
          </Text>

          <Text className="block font-semibold">六、未成年人保护</Text>
          <Text className="block">
            1. 我们非常重视对未成年人信息的保护。
            {'\n'}2. 如您未满18周岁，请在监护人的陪同下阅读本政策。
            {'\n'}3. 如有任何疑问，请联系我们。
          </Text>

          <Text className="block font-semibold">七、您的权利</Text>
          <Text className="block">
            1. 您有权查询您的个人信息
            {'\n'}2. 您有权更正不准确的信息
            {'\n'}3. 您有权删除您的账号和个人信息
            {'\n'}4. 如需行使上述权利，请联系我们
          </Text>

          <Text className="block font-semibold">八、联系我们</Text>
          <Text className="block">
            如您对本隐私政策有任何疑问，请联系客服。
          </Text>

          <Text className="block font-semibold">九、变更通知</Text>
          <Text className="block">
            我们可能会不时更新本隐私政策。如有重大变更，我们将通过小程序内通知等方式告知您。
          </Text>
        </View>
      </View>
    </ScrollView>
  )
}
