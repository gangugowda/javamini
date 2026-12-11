import { Heart, Users, GraduationCap, BookOpen, Briefcase, FolderOpen } from 'lucide-react'

export const CATEGORY_OPTIONS = [
  {
    value: 'FAMILY',
    label: 'Family',
    description: 'Parents, siblings and relatives',
    icon: Heart,
    tone: 'rose',
  },
  {
    value: 'FRIENDS',
    label: 'Friends',
    description: 'Your trusted circle',
    icon: Users,
    tone: 'amber',
  },
  {
    value: 'COLLEGE',
    label: 'College',
    description: 'Classmates and project partners',
    icon: GraduationCap,
    tone: 'blue',
  },
  {
    value: 'FACULTY',
    label: 'Faculty',
    description: 'Professors and mentors',
    icon: BookOpen,
    tone: 'violet',
  },
  {
    value: 'WORKPLACE',
    label: 'Workplace',
    description: 'Colleagues and professional contacts',
    icon: Briefcase,
    tone: 'teal',
  },
  {
    value: 'OTHERS',
    label: 'Others',
    description: 'Everything else',
    icon: FolderOpen,
    tone: 'slate',
  },
]

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORY_OPTIONS.map((category) => [category.value, category]),
)

export function categoryMeta(value) {
  return CATEGORY_MAP[value] || CATEGORY_MAP.OTHERS
}
