/**
 * Đường dẫn bắt đầu bằng các tiền tố này chỉ dành cho một vai trò.
 * Dùng để quyết định có được quay lại trang cũ sau khi đăng nhập hay không.
 */
const ROLE_PREFIXES = {
  '/admin': ['ADMIN'],
  '/teacher': ['TEACHER'],
  '/parent': ['PARENT'],
  '/payment': ['PARENT'],
}

/** Vai trò `role` có được vào đường dẫn `path` không. */
export function canAccess(path, role) {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return false
  const pathname = path.split(/[?#]/)[0]
  if (pathname === '/login' || pathname.startsWith('/oauth2')) return false
  const prefix = Object.keys(ROLE_PREFIXES).find((p) => pathname === p || pathname.startsWith(p + '/'))
  return !prefix || ROLE_PREFIXES[prefix].includes(role)
}

/**
 * Trang cần mở sau khi đăng nhập: trang đang dở (nếu vai trò mới được phép vào),
 * ngược lại về trang chủ của vai trò ('/').
 */
export function afterLoginPath(from, role) {
  return canAccess(from, role) ? from : '/'
}
