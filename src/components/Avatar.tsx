import { getInitials } from '@/lib/utils';

export function Avatar({ url, name, size = 'md' }: { url?: string | null; name: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-16 h-16 text-lg' };
  const cls = sizes[size];

  if (url) {
    return <img src={url} alt={name} className={`${cls} object-cover`} style={{ borderRadius: 0 }} />;
  }

  return (
    <div className={`${cls} bg-gray-200 text-gray-600 flex items-center justify-center font-medium`} style={{ borderRadius: 0 }}>
      {getInitials(name)}
    </div>
  );
}
