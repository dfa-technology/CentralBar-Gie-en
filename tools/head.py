# Hilfsfunktion: gemeinsamer <head> für Unterseiten (einmalig zum Anlegen benutzt)
def head(title, desc, path, extra=""):
    return f'''<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <link rel="canonical" href="https://www.centralbargiessen.de{path}">
  <meta name="theme-color" content="#352226">
  <link rel="icon" href="/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="de_DE">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:url" content="https://www.centralbargiessen.de{path}">
  <meta property="og:image" content="https://www.centralbargiessen.de/media/img/og-image.jpg">
  <script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches){{document.documentElement.classList.add('motion-ok');if(!sessionStorage.getItem('cb-seen'))document.documentElement.classList.add('is-first')}}</script>{extra}
  <script type="module" src="/src/main.js"></script>
</head>
<body>'''
