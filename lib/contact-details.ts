const phoneLabel = '+91 70653 14693'
const phoneDigits = phoneLabel.replace(/\D/g, '')

export const hearthAwayContact = {
  email: 'faraz@hearthaway.com',
  phone: { label: phoneLabel, href: `tel:+${phoneDigits}`, whatsapp: `https://wa.me/${phoneDigits}` },
  address: '20, H-1/A, Sec 63, Noida 201301',
  londonAddress: '45 Fitzroy Street, London W1T 6EB, United Kingdom',
}
