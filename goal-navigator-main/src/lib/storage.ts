import { supabase } from './supabase';

/**
 * Uploads a file to the specified Supabase Storage bucket.
 * @param bucket 'avatars' | 'attachments'
 * @param file The File object
 * @param path Optional subpath/filename. If not provided, it generates a random UUID path.
 * @returns The public URL of the uploaded file.
 */
export async function uploadFile(bucket: 'avatars' | 'attachments', file: File, path?: string) {
  const fileName = path || `${Date.now()}-${Math.random().toString(36).substring(7)}-${file.name}`;
  
  const { error, data } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(data.path);

  return publicUrlData.publicUrl;
}
