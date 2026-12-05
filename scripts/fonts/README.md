# Fonts for the link preview cards

`npm run brand:images` sets the text of `public/og-meant.png` in Schibsted
Grotesk, the site's own typeface, from these files only (it loads no system
fonts), so the card comes out the same on any machine.

- `SchibstedGrotesk-Bold.ttf` and `SchibstedGrotesk-Regular.ttf` are static
  instances, at weights 700 and 400, of the variable font's Latin subset that
  `@fontsource-variable/schibsted-grotesk` 5.3.0 ships
  (`files/schibsted-grotesk-latin-wght-normal.woff2`), made with fontTools:

  ```sh
  pip install fonttools brotli
  python3 -c "
  from fontTools.ttLib import TTFont
  from fontTools.varLib import instancer
  src = 'node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2'
  for weight, name in [(700, 'Bold'), (400, 'Regular')]:
      font = instancer.instantiateVariableFont(TTFont(src), {'wght': weight})
      font.flavor = None
      font.save(f'scripts/fonts/SchibstedGrotesk-{name}.ttf')
  "
  ```

- `OFL.txt` is the font's license, the SIL Open Font License 1.1, as the
  package ships it.

The subset covers Basic Latin and Latin-1; a card that needs other characters
needs a wider subset.
