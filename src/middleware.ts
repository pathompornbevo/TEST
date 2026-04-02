  import { NextResponse } from 'next/server'
  import type { NextRequest } from 'next/server'

  // Paths that NEVER require auth
  const PUBLIC_PREFIXES = [
    '/login',
    '/display',
    '/player',
    '/api/',
    '/_next/',
    '/favicon.ico',
    '/uploads/',
  ]

  export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Check if path is public
    const isPublic = PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix))
    if (isPublic) return NextResponse.next()

    // Check auth cookie
    const authCookie = request.cookies.get('ds_auth')
    if (authCookie?.value) {
      try {
        // Validate cookie is valid JSON user object
        const user = JSON.parse(authCookie.value)
        if (user?.id) return NextResponse.next()
      } catch {}
    }

    // Not authenticated → redirect to login
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('from', pathname)
    return NextResponse.redirect(loginUrl)
  }

  export const config = {
    // Match all paths except static files
    matcher: [
      '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
  }