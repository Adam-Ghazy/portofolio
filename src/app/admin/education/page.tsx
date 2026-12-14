import { redirect } from 'next/navigation'

export default function EducationRedirectPage() {
  redirect('/admin/experiences?tab=education')
}
