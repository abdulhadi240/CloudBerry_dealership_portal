import type { Metadata } from 'next'
import ApplyForm from '@/components/ApplyForm'

export const metadata: Metadata = {
  title: 'Apply Online | Capital City Used Auto Sales',
  description:
    'Apply for auto financing online. Get pre-qualified without affecting your credit score.',
}

export default function FormPage() {
  return <ApplyForm />
}
