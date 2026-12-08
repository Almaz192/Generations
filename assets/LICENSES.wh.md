# Лицензии ассетов: Белый дом, Овальный кабинет, карта Европы (ролик 02)

Белый дом (5 миров), Овальный кабинет и настенная карта построены кодом; всё рисованное (флаг, орёл на ковре, документ,
календарь, карта, стрелка, надписи) сделано кистью `characters/brush.js` и шрифтами канала.

| Ассет | Источник (URL) | Автор | Лицензия | Где используется |
|---|---|---|---|---|
| ne_110m_admin_0_countries (GeoJSON, v5.x из репозитория) | Natural Earth, https://www.naturalearthdata.com/ (файл: https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson) | Natural Earth (NACIS) | Public domain («All versions of Natural Earth raster + vector map data found on this website are in the public domain») | Карта Европы: контуры стран. Исходник `assets/naturalearth/`, конвертер `assets/naturalearth/convert_europe.py` → `app/src/videos/gen02/locations/wh/europe110.ts` |

Повторно используются уже скачанные (см. `LICENSES.md`, `LICENSES.boomer.md`, `LICENSES.genz.md`, `LICENSES.mill.md`):
marble_01, marble012, white_sandstone_blocks_02, plastered_wall_04, painted_plaster_wall, grass004, pavingstones128,
asphalt_04, dark_wood, velour_velvet, wood_floor, curly_teddy_natural, waffle_pique_cotton, brown_leather, potted_tree,
potted_plant_04, HDRI ulmer_muenster / country_club / evening_road_01_puresky / suburban_garden. Пальмы — процедурные из ролика 01.
