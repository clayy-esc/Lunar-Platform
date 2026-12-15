const normalizePath = (url) => {
  if (!url) return '';

  try {
    const path = new URL(url, 'http://lunar.local').pathname.replace(/\/+$/, '') || '/';
    return path.replace(/^\/api(?=\/)/, '');
  } catch {
    return '';
  }
};

export const shouldExpireSession = (status, url, responseError) => {
  if (status !== 401) return false;

  const path = normalizePath(url);
  if (!path) return false;
  if (path === '/public' || path.startsWith('/public/')) return false;
  if (['/auth/login', '/auth/register', '/auth/forgot-password'].includes(path)) return false;
  if (path === '/auth/change-password' && responseError === 'Current password is incorrect') return false;

  return true;
};
