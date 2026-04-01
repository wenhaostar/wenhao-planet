import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class ReviewsService {
  async createReview(reviewData: any) {
    const client = getSupabaseClient();

    // 检查是否已评价
    const { data: existing } = await client
      .from('reviews')
      .select('*')
      .eq('order_id', reviewData.order_id)
      .eq('user_id', reviewData.user_id)
      .maybeSingle();

    if (existing) {
      throw new Error('该订单已评价');
    }

    const { data, error } = await client
      .from('reviews')
      .insert(reviewData)
      .select()
      .single();

    if (error) throw new Error(`创建评价失败: ${error.message}`);

    // 评价获得5积分
    await client.from('point_records').insert({
      user_id: reviewData.user_id,
      type: 'review',
      points: 5,
      description: '评价商品获得积分',
      related_id: reviewData.product_id,
    });

    // 更新用户积分
    const { data: userPoint } = await client
      .from('user_points')
      .select('*')
      .eq('user_id', reviewData.user_id)
      .maybeSingle();

    if (userPoint) {
      await client
        .from('user_points')
        .update({
          points: userPoint.points + 5,
          total_points: userPoint.total_points + 5,
        })
        .eq('user_id', reviewData.user_id);
    }

    return data;
  }

  async getProductReviews(productId: string, limit: number = 10) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('reviews')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(`查询评价失败: ${error.message}`);

    return data;
  }

  async getProductRating(productId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('reviews')
      .select('rating')
      .eq('product_id', productId);

    if (error) throw new Error(`查询评分失败: ${error.message}`);

    if (data.length === 0) {
      return { avgRating: 0, totalReviews: 0 };
    }

    const avgRating = data.reduce((sum, r) => sum + r.rating, 0) / data.length;
    return {
      avgRating: avgRating.toFixed(1),
      totalReviews: data.length,
    };
  }

  async replyReview(reviewId: string, reply: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('reviews')
      .update({
        reply,
        reply_at: new Date().toISOString(),
      })
      .eq('id', reviewId);

    if (error) throw new Error(`回复评价失败: ${error.message}`);

    return { success: true };
  }
}
