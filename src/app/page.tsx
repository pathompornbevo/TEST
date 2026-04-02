import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

export default function HomePage() {
  const auth = cookies().get('ds_auth')
  if (auth?.value) {
    redirect('/dashboard')
  } else {
    redirect('/login')
  }
}
