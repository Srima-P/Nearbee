export const slug = (s) =>
  s.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const categoryPhoto = (name) => `/images/categories/${slug(name)}.jpg`
export const districtPhoto = (name) => `/images/districts/${slug(name)}.jpg`
export const IMG = { hero: '/images/hero.jpg', auth: '/images/auth.jpg', owner: '/images/owner.jpg' }