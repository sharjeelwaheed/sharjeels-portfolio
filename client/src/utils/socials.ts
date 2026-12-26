import { InstagramIcon, LinkedinIcon, WhatsappIcon, GmailIcon } from '@/components/ui/SocialIcons'
import { SOCIAL_LINKS } from '@/utils/constants'

/* One list of contact links used by the hero, contact section and footer */
export const SOCIALS = [
  { label: 'Instagram', href: SOCIAL_LINKS.instagram, Icon: InstagramIcon, color: '#E1306C', external: true },
  { label: 'LinkedIn', href: SOCIAL_LINKS.linkedin, Icon: LinkedinIcon, color: '#0A66C2', external: true },
  { label: 'WhatsApp', href: SOCIAL_LINKS.whatsapp, Icon: WhatsappIcon, color: '#25D366', external: true },
  { label: 'Email', href: `mailto:${SOCIAL_LINKS.email}`, Icon: GmailIcon, color: '#EA4335', external: false },
]
