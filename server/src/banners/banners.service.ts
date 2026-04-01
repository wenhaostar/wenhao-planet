import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class BannersService {
  async getActiveBanners() {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) throw new Error(`查询轮播图失败: ${error.message}`);

    return data;
  }

  async createBanner(bannerData: any) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('banners')
      .insert(bannerData)
      .select()
      .single();

    if (error) throw new Error(`创建轮播图失败: ${error.message}`);

    return data;
  }
}
