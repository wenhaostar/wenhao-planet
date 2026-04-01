import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class FavoritesService {
  async addFavorite(userId: string, productId: string) {
    const client = getSupabaseClient();

    // 检查是否已收藏
    const { data: existing } = await client
      .from('favorites')
      .select('*')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .maybeSingle();

    if (existing) {
      return { success: false, message: '已收藏' };
    }

    const { error } = await client
      .from('favorites')
      .insert({ user_id: userId, product_id: productId });

    if (error) throw new Error(`收藏失败: ${error.message}`);

    return { success: true, message: '收藏成功' };
  }

  async removeFavorite(userId: string, productId: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productId);

    if (error) throw new Error(`取消收藏失败: ${error.message}`);

    return { success: true, message: '取消收藏成功' };
  }

  async getUserFavorites(userId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('favorites')
      .select(`
        id,
        created_at,
        product:products(
          id,
          name,
          price,
          images,
          stock,
          category
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`查询收藏列表失败: ${error.message}`);

    return data;
  }

  async checkFavorite(userId: string, productId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('favorites')
      .select('id')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .maybeSingle();

    if (error) throw new Error(`查询收藏状态失败: ${error.message}`);

    return { isFavorite: !!data };
  }
}
