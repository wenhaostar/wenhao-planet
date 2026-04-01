# 购物交易平台设计指南

## 品牌定位

- **应用定位**：支持匿名购买的电商平台，用户端浏览商品下单，商家端管理订单
- **设计风格**：简洁高效、信任感强、操作便捷
- **目标用户**：匿名购物用户、商家管理员
- **核心体验**：3步完成购买，5秒内订单状态同步

## 配色方案

### 主色板

| 颜色名称 | 用途 | Tailwind 类名 | 色值 |
|---------|------|--------------|------|
| 主色（Primary） | 主按钮、链接、选中状态 | `text-red-600` `bg-red-600` `border-red-600` | `#dc2626` |
| 主色悬停 | 按钮悬停状态 | `hover:bg-red-700` | `#b91c1c` |
| 辅助色（Secondary） | 次要按钮、次要操作 | `text-gray-600` `bg-gray-600` | `#4b5563` |
| 强调色（Accent） | 价格、促销标签 | `text-orange-600` `bg-orange-50` | `#ea580c` |

### 中性色

| 颜色名称 | 用途 | Tailwind 类名 | 色值 |
|---------|------|--------------|------|
| 标题文本 | 页面标题、商品名称 | `text-gray-900` | `#111827` |
| 正文文本 | 商品描述、内容文本 | `text-gray-700` | `#374151` |
| 次要文本 | 辅助说明、时间标签 | `text-gray-500` | `#6b7280` |
| 占位文本 | 输入框占位符 | `text-gray-400` | `#9ca3af` |
| 边框颜色 | 分割线、输入框边框 | `border-gray-200` | `#e5e7eb` |
| 背景色 | 页面背景、卡片背景 | `bg-gray-50` `bg-white` | `#f9fafb` `#ffffff` |

### 语义色

| 颜色名称 | 用途 | Tailwind 类名 | 色值 |
|---------|------|--------------|------|
| 成功 | 支付成功、操作成功 | `text-green-600` `bg-green-50` | `#16a34a` |
| 警告 | 待支付、待处理 | `text-orange-600` `bg-orange-50` | `#ea580c` |
| 信息 | 已发货、进行中 | `text-blue-600` `bg-blue-50` | `#2563eb` |
| 错误 | 支付失败、库存不足 | `text-red-600` `bg-red-50` | `#dc2626` |

## 字体规范

| 层级 | 用途 | Tailwind 类名 |
|------|------|--------------|
| H1 | 页面标题 | `text-2xl font-bold` |
| H2 | 区块标题 | `text-xl font-semibold` |
| H3 | 卡片标题 | `text-lg font-semibold` |
| Body | 正文内容 | `text-base` |
| Caption | 辅助说明 | `text-sm text-gray-500` |
| Price | 价格展示 | `text-xl font-bold text-red-600` |

## 间距系统

| 类型 | Tailwind 类名 | 说明 |
|------|--------------|------|
| 页面边距 | `px-4` | 左右边距 16px |
| 卡片内边距 | `p-4` | 16px |
| 列表间距 | `gap-3` | 12px |
| 组件间距 | `gap-4` | 16px |
| 区块间距 | `mb-6` | 24px |

## 组件使用原则

### 组件选型约束

- **按钮**：使用 `@/components/ui/button`，不手搓按钮样式
- **输入框**：使用 `@/components/ui/input`，H5 端必须用 View 包裹
- **多行输入**：使用 `@/components/ui/textarea`
- **卡片**：使用 `@/components/ui/card`
- **标签**：使用 `@/components/ui/badge`
- **选择器**：使用 `@/components/ui/select`
- **弹窗**：使用 `@/components/ui/dialog` 或 `@/components/ui/drawer`（底部抽屉）
- **进度条**：使用 `@/components/ui/progress`
- **开关**：使用 `@/components/ui/switch`
- **分割线**：使用 `@/components/ui/separator`
- **滚动区域**：使用 `@/components/ui/scroll-area`
- **Toast 提示**：使用 `@/components/ui/toast`

### 页面组件选型（CRITICAL）

在开发任何页面前，先分析页面需要的 UI 单元，再映射到组件库：

- **首页**：搜索框（Input）、商品卡片（Card）、底部导航（TabBar）
- **商品详情**：轮播图（Carousel）、商品信息卡片（Card）、数量选择器（按钮组合）、操作按钮（Button）
- **购物车**：商品列表（Card + Checkbox）、结算栏（底部固定栏）
- **确认订单**：地址选择卡片（Card）、商品清单（Card）、提交按钮（Button）
- **支付页**：收款码展示（Image）、支付金额（Text）、轮询进度条（Progress）
- **订单列表**：订单卡片（Card）、状态标签（Badge）、筛选标签（Tabs）
- **商家登录**：登录表单（Input + Button）
- **商家订单管理**：订单列表（Card）、状态筛选（Tabs）、操作按钮（Button）
- **地址簿**：地址卡片（Card）、表单弹窗（Dialog/Drawer）

**禁止**用 `View/Text` 手搓按钮、输入框、卡片、标签、弹窗等通用组件。

## 导航结构

### TabBar 配置

用户端 TabBar 包含 3 个页面：

| 页面 | 图标 | 文本 | 路径 |
|------|------|------|------|
| 首页 | House | 首页 | pages/index/index |
| 购物车 | ShoppingCart | 购物车 | pages/cart/cart |
| 订单 | ClipboardList | 订单 | pages/orders/orders |

### 页面跳转规范

- TabBar 页面跳转：使用 `Taro.switchTab()`
- 普通页面跳转：使用 `Taro.navigateTo()`
- 返回上一页：使用 `Taro.navigateBack()`

## 容器样式

- **页面容器**：`min-h-screen bg-gray-50`
- **卡片容器**：`bg-white rounded-lg shadow-sm p-4`
- **列表容器**：`flex flex-col gap-3`
- **底部固定栏**：`fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4`
- **注意**：底部固定栏需设置 `bottom: 50px`（避开 TabBar）

## 状态展示

### 加载状态

- **骨架屏**：使用 `@/components/ui/skeleton`
- **加载提示**：页面中心显示"加载中..."

### 空状态

- **图标**：使用 `lucide-react-taro` 的 `Package`、`ShoppingBag` 等图标
- **文案**："暂无商品"、"购物车是空的"、"暂无订单"
- **操作**：提供"去逛逛"、"去购物"等按钮

### 错误状态

- **图标**：`AlertCircle`
- **文案**："加载失败，请重试"
- **操作**：提供"重新加载"按钮

## 小程序约束

### 性能优化

- 图片使用对象存储（TOS），不打包到项目中
- 列表分页加载（每页 10 条）
- 避免不必要的 setData 调用
- 使用 `Taro.showLoading` 和 `Taro.hideLoading`

### 图片规范

- 商品图片使用 16:9 比例
- 收款码使用正方形（200x200）
- 所有图片必须上传到 TOS 对象存储，使用返回的 URL

### 跨端兼容

- H5 端 `Text` 组件需要添加 `block` 类
- H5 端 `Input` 需要用 `View` 包裹
- Fixed 定位元素使用 inline style
- 平台检测使用 `Taro.getEnv() === Taro.ENV_TYPE.WEAPP`

## 商家端设计

- 商家端页面不包含在 TabBar 中，通过独立入口访问
- 商家登录页：简洁的登录表单
- 商家订单管理页：
  - 顶部状态筛选（全部/待支付/已支付/已发货/已完成）
  - 实时轮询更新订单列表（5秒间隔）
  - 操作按钮：确认收款、标记发货
