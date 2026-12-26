import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'

const repo = 'https://github.com/iqxcode/tatrabit'

export default defineConfig({
  // Vlastná doména: premenná SITE_URL v nastaveniach repozitára na GitHube
  site: process.env.SITE_URL || 'https://tatrabit.pages.dev',
  // Obrázky sa berú z ../docs, aby boli na jednom mieste s README
  vite: { server: { fs: { allow: ['..'] } } },
  integrations: [
    starlight({
      title: 'TatraBit',
      logo: { src: './public/favicon.svg', alt: '' },
      favicon: '/favicon.svg',
      customCss: ['@fontsource-variable/archivo', './src/styles/docs.css'],
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      editLink: { baseUrl: `${repo}/edit/main/website/` },
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        sk: { label: 'Slovenčina', lang: 'sk' }
      },
      sidebar: [
        {
          label: 'Getting started',
          translations: { sk: 'Začíname' },
          items: ['docs', 'docs/installation', 'docs/safety']
        },
        {
          label: 'Using TatraBit',
          translations: { sk: 'Používanie' },
          items: ['docs/modes', 'docs/results', 'docs/fake-capacity', 'docs/settings']
        },
        {
          label: 'Help',
          translations: { sk: 'Pomoc' },
          items: ['docs/troubleshooting', 'docs/development']
        }
      ]
    })
  ]
})
