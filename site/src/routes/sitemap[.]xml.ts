import { createFileRoute } from '@tanstack/react-router'

import { getCatalog } from '#/lib/catalog'

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = new URL(request.url).origin
        const entries = getCatalog()
        const staticPaths = ['/', '/contribua', '/sobre']
        const paths = [
          ...staticPaths,
          ...entries.map((entry) => `/p/${entry.slug}`),
        ]
        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...paths.map((path) => `  <url><loc>${origin}${path}</loc></url>`),
          '</urlset>',
          '',
        ].join('\n')
        return new Response(body, {
          headers: {
            'content-type': 'application/xml; charset=utf-8',
            'cache-control': 'public, max-age=3600',
          },
        })
      },
    },
  },
})
