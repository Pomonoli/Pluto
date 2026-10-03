// Centrale bedrijfsconfiguratie. Pas hier gegevens aan zodra ze bevestigd zijn;
// alle pagina's lezen uit dit bestand. Vul niets in op basis van aannames.

export const company = {
  name: 'S-Link',
  tagline: 'Part of AB-Solid',
  description:
    'S-Link specialiseert zich in asbestinventarisatie en sloopopvolging en maakt deel uit van AB-Solid.',
  // Nog aan te leveren: eigen S-Link-contactpersoon, e-mail, telefoon en vestiging.
  ownContact: null as null | { email: string; phone?: string; address?: string },
  // Nog aan te leveren: juridische exploitant, ondernemingsnummer, privacyverantwoordelijke.
  legalEntity: null as null | { name: string; enterpriseNumber: string; address: string },
} as const;

// Groepsgegevens zoals gepubliceerd op ab-solid.eu (gecontroleerd 3 oktober 2026).
// Uitsluitend te tonen als groepscontact, niet als eigen S-Link-gegevens.
export const group = {
  name: 'AB-Solid',
  url: 'https://www.ab-solid.eu/',
  email: 'contact@ab-solid.be',
  phone: '09 396 81 71',
  phoneHref: 'tel:+3293968171',
  address: ['Koedreef 32', '9070 Destelbergen'],
} as const;

const siteUrl = import.meta.env.SITE;

export const deployment = {
  siteUrl,
  // Indexeren alleen met een bevestigd domein én een expliciete productievlag.
  allowIndexing: Boolean(siteUrl) && import.meta.env.PUBLIC_ALLOW_INDEXING === 'true',
  formEndpoint: (import.meta.env.PUBLIC_FORM_ENDPOINT as string | undefined)?.trim() || '',
} as const;

export const navigation = [
  { href: '/asbest/', label: 'Asbest' },
  { href: '/sloopopvolging/', label: 'Sloopopvolging' },
  { href: '/over-s-link/', label: 'Over S-Link' },
  { href: '/contact/', label: 'Contact' },
] as const;
