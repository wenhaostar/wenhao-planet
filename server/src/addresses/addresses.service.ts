import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class AddressesService {
  async findAll(userId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`查询地址列表失败: ${error.message}`);
    }

    return data;
  }

  async findOne(id: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('addresses')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`查询地址详情失败: ${error.message}`);
    }

    return data;
  }

  async create(addressData: any) {
    const client = getSupabaseClient();

    // 如果设置为默认地址，先取消其他默认地址
    if (addressData.is_default) {
      await client
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', addressData.user_id)
        .eq('is_default', true);
    }

    const { data, error } = await client
      .from('addresses')
      .insert(addressData)
      .select()
      .single();

    if (error) {
      throw new Error(`创建地址失败: ${error.message}`);
    }

    return data;
  }

  async update(id: string, addressData: any) {
    const client = getSupabaseClient();

    // 如果设置为默认地址，先取消其他默认地址
    if (addressData.is_default) {
      const current = await this.findOne(id);
      if (current) {
        await client
          .from('addresses')
          .update({ is_default: false })
          .eq('user_id', current.user_id)
          .eq('is_default', true);
      }
    }

    const { data, error } = await client
      .from('addresses')
      .update({
        ...addressData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`更新地址失败: ${error.message}`);
    }

    return data;
  }

  async setDefault(id: string, userId: string) {
    const client = getSupabaseClient();

    // 取消其他默认地址
    await client
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId)
      .eq('is_default', true);

    // 设置新的默认地址
    const { data, error } = await client
      .from('addresses')
      .update({ is_default: true })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`设置默认地址失败: ${error.message}`);
    }

    return data;
  }

  async remove(id: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('addresses')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`删除地址失败: ${error.message}`);
    }

    return { success: true };
  }
}
