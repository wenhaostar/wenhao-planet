import { PropsWithChildren, useState, useEffect } from 'react';
import Taro from '@tarojs/taro';
import { View, Text } from '@tarojs/components';
import { LucideTaroProvider, X, MessageSquare } from 'lucide-react-taro';
import { NetworkStatus } from '@/components/network-status';
import { Toaster } from '@/components/ui/toast';
import '@/app.css';
import { Preset } from './presets';

const SUGGESTION_POPUP_KEY = 'suggestion_popup_dismissed';

const App = ({ children }: PropsWithChildren) => {
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // 检查隐私协议设置（微信小程序）
    const checkPrivacySetting = () => {
      // @ts-ignore
      if (typeof wx !== 'undefined' && wx.getPrivacySetting) {
        // @ts-ignore
        wx.getPrivacySetting({
          success: (res) => {
            // 如果需要授权，微信会在调用相关 API 时自动弹出授权框
            console.log('隐私协议检测结果:', res.needAuthorization ? '需要授权' : '无需授权');
          },
          fail: () => {
            // 接口失败，可能是非微信环境
          }
        });
      }
    };

    checkPrivacySetting();

    // 检查是否已经关闭过弹窗（当天）
    const lastDismissed = Taro.getStorageSync(SUGGESTION_POPUP_KEY);
    const today = new Date().toDateString();
    
    if (lastDismissed !== today) {
      // 延迟显示弹窗，等待页面加载完成
      setTimeout(() => {
        setShowPopup(true);
      }, 1000);
    }
  }, []);

  const closePopup = () => {
    setShowPopup(false);
    // 记录关闭日期
    Taro.setStorageSync(SUGGESTION_POPUP_KEY, new Date().toDateString());
  };

  const goToSuggestions = () => {
    setShowPopup(false);
    Taro.setStorageSync(SUGGESTION_POPUP_KEY, new Date().toDateString());
    Taro.navigateTo({ url: '/pages/suggestions/suggestions' });
  };

  return (
    <LucideTaroProvider defaultColor="#000" defaultSize={24}>
      <Preset>{children}</Preset>
      <Toaster />
      <NetworkStatus />
      
      {/* 意见栏弹窗 */}
      {showPopup && (
        <View 
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
          onClick={closePopup}
        >
          <View 
            className="bg-white rounded-2xl p-6 mx-8 max-w-sm relative"
            style={{ width: '320px' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 关闭按钮 */}
            <View 
              className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center"
              onClick={closePopup}
            >
              <X size={20} color="#9ca3af" />
            </View>
            
            {/* 内容 */}
            <View className="flex flex-col items-center mt-2">
              <View className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <MessageSquare size={32} color="#dc2626" />
              </View>
              <Text className="text-lg font-semibold text-center mb-3">
                欢迎提出宝贵意见
              </Text>
              <Text className="text-sm text-gray-600 text-center leading-relaxed">
                欢迎同学们提出宝贵意见，{'\n'}一经采用，送两元无门槛代金券
              </Text>
            </View>
            
            {/* 底部按钮 */}
            <View 
              className="mt-6 bg-red-600 rounded-lg py-3 text-center"
              onClick={goToSuggestions}
            >
              <Text className="text-white font-medium">前往意见栏</Text>
            </View>
          </View>
        </View>
      )}
    </LucideTaroProvider>
  );
};

export default App;
