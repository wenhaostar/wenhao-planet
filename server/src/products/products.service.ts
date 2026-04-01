import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class ProductsService {
  async findAll(page: number = 1, pageSize: number = 10, category?: string, search?: string) {
    const client = getSupabaseClient();
    const offset = (page - 1) * pageSize;

    let query = client
      .from('products')
      .select('id, name, price, images, stock, category, description, weight, is_active, created_at', { count: 'exact' })
      .eq('is_active', true) // 只返回上架商品
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (category) {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`查询商品列表失败: ${error.message}`);
    }

    return {
      data,
      total: count,
      page,
      pageSize,
    };
  }

  async findOne(id: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`查询商品详情失败: ${error.message}`);
    }

    return data;
  }

  async create(productData: any) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('products')
      .insert(productData)
      .select()
      .single();

    if (error) {
      throw new Error(`创建商品失败: ${error.message}`);
    }

    return data;
  }

  async update(id: string, productData: any) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('products')
      .update({
        ...productData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`更新商品失败: ${error.message}`);
    }

    return data;
  }

  async remove(id: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`删除商品失败: ${error.message}`);
    }

    return { success: true };
  }
}
