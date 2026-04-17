import { pgTable, serial, varchar, text, timestamp, integer, boolean, numeric, jsonb, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"


// 系统健康检查表（禁止删除）
export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户表
export const users = pgTable(
	"users",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		phone: varchar("phone", { length: 20 }),
		openid: varchar("openid", { length: 100 }),
		nickname: varchar("nickname", { length: 100 }),
		avatar: text("avatar"),
		is_logged_in: boolean("is_logged_in").default(false).notNull(),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("users_phone_idx").on(table.phone),
		index("users_openid_idx").on(table.openid),
	]
);

// 商品表
export const products = pgTable(
	"products",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		name: varchar("name", { length: 255 }).notNull(),
		description: text("description"),
		price: numeric("price", { precision: 10, scale: 2 }).notNull(),
		stock: integer("stock").notNull().default(0),
		images: jsonb("images").$type<string[]>().default(sql`'[]'::jsonb`),
		category: varchar("category", { length: 100 }),
		weight: numeric("weight", { precision: 10, scale: 2 }), // 商品重量（斤），用于快递运费计算
		is_active: boolean("is_active").default(true).notNull(), // 上下架状态
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("products_category_idx").on(table.category),
		index("products_created_at_idx").on(table.created_at),
		index("products_is_active_idx").on(table.is_active),
	]
);

// 商家表（支持母账号和子账号）
export const merchants = pgTable(
	"merchants",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		username: varchar("username", { length: 50 }).notNull().unique(),
		password_hash: varchar("password_hash", { length: 255 }).notNull(),
		name: varchar("name", { length: 100 }).notNull(),
		account_type: varchar("account_type", { length: 20 }).notNull().default('sub'), // 'master' 或 'sub'
		parent_id: varchar("parent_id", { length: 36 }), // 子账号的母账号ID
		payment_qr_code_url: text("payment_qr_code_url"),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("merchants_username_idx").on(table.username),
		index("merchants_account_type_idx").on(table.account_type),
		index("merchants_parent_id_idx").on(table.parent_id),
	]
);

// 用户地址表
export const addresses = pgTable(
	"addresses",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		receiver_name: varchar("receiver_name", { length: 50 }).notNull(),
		phone: varchar("phone", { length: 20 }).notNull(),
		province: varchar("province", { length: 50 }).notNull(),
		city: varchar("city", { length: 50 }).notNull(),
		district: varchar("district", { length: 50 }).notNull(),
		detail_address: text("detail_address").notNull(),
		is_default: boolean("is_default").default(false).notNull(),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("addresses_user_id_idx").on(table.user_id),
	]
);

// 订单表
export const orders = pgTable(
	"orders",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		order_no: varchar("order_no", { length: 32 }).notNull().unique(),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		address_id: varchar("address_id", { length: 36 }).notNull().references(() => addresses.id),
		merchant_id: varchar("merchant_id", { length: 36 }), // 处理该订单的商家ID
		total_amount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
		points_used: integer("points_used").default(0), // 使用的积分
		status: varchar("status", { length: 20 }).notNull().default('pending'),
		payment_proof_url: text("payment_proof_url"),
		payment_screenshots: jsonb("payment_screenshots").$type<string[]>().default(sql`'[]'::jsonb`),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("orders_order_no_idx").on(table.order_no),
		index("orders_user_id_idx").on(table.user_id),
		index("orders_status_idx").on(table.status),
		index("orders_created_at_idx").on(table.created_at),
		index("orders_address_id_idx").on(table.address_id),
		index("orders_merchant_id_idx").on(table.merchant_id),
	]
);

// 订单商品明细表
export const orderItems = pgTable(
	"order_items",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		order_id: varchar("order_id", { length: 36 }).notNull().references(() => orders.id, { onDelete: "cascade" }),
		product_id: varchar("product_id", { length: 36 }).notNull().references(() => products.id),
		product_name: varchar("product_name", { length: 255 }).notNull(),
		quantity: integer("quantity").notNull(),
		price: numeric("price", { precision: 10, scale: 2 }).notNull(),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("order_items_order_id_idx").on(table.order_id),
		index("order_items_product_id_idx").on(table.product_id),
	]
);

// 用户余额表
export const userBalances = pgTable(
	"user_balances",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull().unique(),
		balance: numeric("balance", { precision: 10, scale: 2 }).notNull().default('0'),
		total_recharged: numeric("total_recharged", { precision: 10, scale: 2 }).notNull().default('0'),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("user_balances_user_id_idx").on(table.user_id),
	]
);

// 充值记录表
export const rechargeRecords = pgTable(
	"recharge_records",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
		status: varchar("status", { length: 20 }).notNull().default('pending'), // pending, paid, failed
		payment_screenshot: text("payment_screenshot"),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("recharge_records_user_id_idx").on(table.user_id),
		index("recharge_records_status_idx").on(table.status),
	]
);

// 优惠券表
export const coupons = pgTable(
	"coupons",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
		type: varchar("type", { length: 20 }).notNull().default('no_threshold'), // no_threshold, discount
		min_amount: numeric("min_amount", { precision: 10, scale: 2 }).default('0'), // 最低消费金额
		status: varchar("status", { length: 20 }).notNull().default('available'), // available, used, expired
		source: varchar("source", { length: 50 }).notNull(), // new_user, recharge, manual
		order_id: varchar("order_id", { length: 36 }),
		expired_at: timestamp("expired_at", { withTimezone: true }),
		used_at: timestamp("used_at", { withTimezone: true }),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("coupons_user_id_idx").on(table.user_id),
		index("coupons_status_idx").on(table.status),
	]
);

// 消息通知表
export const notifications = pgTable(
	"notifications",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		title: varchar("title", { length: 100 }).notNull(),
		content: text("content").notNull(),
		type: varchar("type", { length: 20 }).notNull(), // order, system, promotion
		is_read: boolean("is_read").default(false).notNull(),
		related_id: varchar("related_id", { length: 36 }), // 关联的订单ID等
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("notifications_user_id_idx").on(table.user_id),
		index("notifications_is_read_idx").on(table.is_read),
		index("notifications_created_at_idx").on(table.created_at),
	]
);

// 商家消息通知表
export const merchantNotifications = pgTable(
	"merchant_notifications",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		merchant_id: varchar("merchant_id", { length: 36 }).notNull(),
		title: varchar("title", { length: 100 }).notNull(),
		content: text("content").notNull(),
		type: varchar("type", { length: 20 }).notNull(), // order, system
		is_read: boolean("is_read").default(false).notNull(),
		related_id: varchar("related_id", { length: 36 }), // 关联的订单ID等
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("merchant_notifications_merchant_id_idx").on(table.merchant_id),
		index("merchant_notifications_is_read_idx").on(table.is_read),
		index("merchant_notifications_created_at_idx").on(table.created_at),
	]
);

// 服务订单表（代收发快递、外卖代取）
export const serviceOrders = pgTable(
	"service_orders",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		order_no: varchar("order_no", { length: 32 }).notNull().unique(),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		type: varchar("type", { length: 20 }).notNull(), // express, takeout
		name: varchar("name", { length: 50 }).notNull(),
		phone: varchar("phone", { length: 20 }).notNull(),
		screenshot_url: text("screenshot_url").notNull(),
		status: varchar("status", { length: 20 }).notNull().default('pending'), // pending, processing, completed, cancelled
		fee: numeric("fee", { precision: 10, scale: 2 }).notNull().default('0'),
		remark: text("remark"),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("service_orders_order_no_idx").on(table.order_no),
		index("service_orders_user_id_idx").on(table.user_id),
		index("service_orders_type_idx").on(table.type),
		index("service_orders_status_idx").on(table.status),
		index("service_orders_created_at_idx").on(table.created_at),
	]
);

// 客服消息表
export const customerMessages = pgTable(
	"customer_messages",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		type: varchar("type", { length: 20 }).notNull(), // user, service
		content: text("content").notNull(),
		is_read: boolean("is_read").default(false).notNull(),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("customer_messages_user_id_idx").on(table.user_id),
		index("customer_messages_created_at_idx").on(table.created_at),
	]
);

// 用户积分表
export const userPoints = pgTable(
	"user_points",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull().unique(),
		points: integer("points").notNull().default(0),
		total_points: integer("total_points").notNull().default(0), // 累计获得积分
		level: integer("level").notNull().default(1), // 会员等级 1-5
		check_in_days: integer("check_in_days").notNull().default(0), // 连续签到天数
		last_check_in: timestamp("last_check_in", { withTimezone: true }),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("user_points_user_id_idx").on(table.user_id),
	]
);

// 积分记录表
export const pointRecords = pgTable(
	"point_records",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		type: varchar("type", { length: 20 }).notNull(), // check_in, purchase, exchange, invite
		points: integer("points").notNull(), // 正数获得，负数消耗
		description: varchar("description", { length: 255 }),
		related_id: varchar("related_id", { length: 36 }), // 关联订单ID等
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("point_records_user_id_idx").on(table.user_id),
		index("point_records_created_at_idx").on(table.created_at),
	]
);

// 商品收藏表
export const favorites = pgTable(
	"favorites",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		product_id: varchar("product_id", { length: 36 }).notNull().references(() => products.id),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("favorites_user_id_idx").on(table.user_id),
		index("favorites_product_id_idx").on(table.product_id),
	]
);

// 商品评价表
export const reviews = pgTable(
	"reviews",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		product_id: varchar("product_id", { length: 36 }).notNull().references(() => products.id),
		order_id: varchar("order_id", { length: 36 }).notNull().references(() => orders.id),
		rating: integer("rating").notNull(), // 1-5星
		content: text("content"),
		images: jsonb("images").$type<string[]>().default(sql`'[]'::jsonb`),
		is_anonymous: boolean("is_anonymous").default(false).notNull(),
		reply: text("reply"), // 商家回复
		reply_at: timestamp("reply_at", { withTimezone: true }),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("reviews_user_id_idx").on(table.user_id),
		index("reviews_product_id_idx").on(table.product_id),
		index("reviews_order_id_idx").on(table.order_id),
	]
);

// 首页轮播图表
export const banners = pgTable(
	"banners",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		title: varchar("title", { length: 100 }).notNull(),
		image_url: text("image_url").notNull(),
		link_type: varchar("link_type", { length: 20 }), // product, category, page
		link_value: varchar("link_value", { length: 255 }), // 商品ID、分类名等
		sort_order: integer("sort_order").default(0),
		is_active: boolean("is_active").default(true).notNull(),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("banners_is_active_idx").on(table.is_active),
		index("banners_sort_order_idx").on(table.sort_order),
	]
);

// 用户意见表
export const suggestions = pgTable(
	"suggestions",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 100 }).notNull(),
		content: text("content").notNull(),
		contact: varchar("contact", { length: 100 }), // 联系方式（可选）
		status: varchar("status", { length: 20 }).notNull().default('pending'), // pending, adopted, rejected
		reward_given: boolean("reward_given").default(false).notNull(), // 是否已发放奖励
		admin_reply: text("admin_reply"), // 管理员回复
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
	},
	(table) => [
		index("suggestions_user_id_idx").on(table.user_id),
		index("suggestions_status_idx").on(table.status),
		index("suggestions_created_at_idx").on(table.created_at),
	]
);

// 类型导出
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;
export type Merchant = typeof merchants.$inferSelect;
export type InsertMerchant = typeof merchants.$inferInsert;
export type Address = typeof addresses.$inferSelect;
export type InsertAddress = typeof addresses.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;
export type UserBalance = typeof userBalances.$inferSelect;
export type InsertUserBalance = typeof userBalances.$inferInsert;
export type RechargeRecord = typeof rechargeRecords.$inferSelect;
export type InsertRechargeRecord = typeof rechargeRecords.$inferInsert;
export type Coupon = typeof coupons.$inferSelect;
export type InsertCoupon = typeof coupons.$inferInsert;
export type ServiceOrder = typeof serviceOrders.$inferSelect;
export type InsertServiceOrder = typeof serviceOrders.$inferInsert;
export type CustomerMessage = typeof customerMessages.$inferSelect;
export type InsertCustomerMessage = typeof customerMessages.$inferInsert;
export type UserPoint = typeof userPoints.$inferSelect;
export type InsertUserPoint = typeof userPoints.$inferInsert;
export type PointRecord = typeof pointRecords.$inferSelect;
export type InsertPointRecord = typeof pointRecords.$inferInsert;
export type Favorite = typeof favorites.$inferSelect;
export type InsertFavorite = typeof favorites.$inferInsert;
export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;
export type Banner = typeof banners.$inferSelect;
export type InsertBanner = typeof banners.$inferInsert;
export type Suggestion = typeof suggestions.$inferSelect;
export type InsertSuggestion = typeof suggestions.$inferInsert;

// 短信验证码表
export const verificationCodes = pgTable(
	"verification_codes",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		phone: varchar("phone", { length: 20 }).notNull(),
		code: varchar("code", { length: 10 }).notNull(),
		expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
		used: boolean("used").default(false).notNull(),
		used_at: timestamp("used_at", { withTimezone: true }),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("verification_codes_phone_idx").on(table.phone),
		index("verification_codes_code_idx").on(table.code),
		index("verification_codes_created_at_idx").on(table.created_at),
	]
);

export type VerificationCode = typeof verificationCodes.$inferSelect;
export type InsertVerificationCode = typeof verificationCodes.$inferInsert;
