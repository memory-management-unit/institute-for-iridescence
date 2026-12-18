---
mapWithTag: false
tagNames:
  - site-page
filesPaths:
  - pages
  - garden
fieldsOrder:
  - mmzone1
  - mmstage2
  - mmclear3
  - mmnav5
  - mmhidden6
fields:
  - name: zone
    type: Select
    id: mmzone1
    path: ""
    options:
      sourceType: ValuesList
      valuesList:
        "1": institute
        "2": garden
        "3": portal
        "4": raw
  - name: stage
    type: Select
    id: mmstage2
    path: ""
    options:
      sourceType: ValuesList
      valuesList:
        "1": seedling
        "2": sprout
        "3": evergreen
        "4": field-report
        "5": published
  - name: clearance
    type: Select
    id: mmclear3
    path: ""
    options:
      sourceType: ValuesList
      valuesList:
        "1": public
        "2": restricted
        "3": redacted
  - name: nav
    type: Boolean
    id: mmnav5
    path: ""
    options: {}
  - name: hidden
    type: Boolean
    id: mmhidden6
    path: ""
    options: {}
---

# site-page

Metadata Menu fileClass for pages built from [[_templates/new-site-page]].

The frontmatter above defines the dropdown options; this note's body is ignored by the plugin.

- `zone`: institute, garden, portal, raw
- `stage`: seedling, sprout, evergreen, field-report, published
- `clearance`: public, restricted, redacted
- `nav`, `hidden`: Boolean toggles

Notes mapped by `fileClass: site-page` in frontmatter, the `#site-page` tag, or living under `pages/` or `garden/`.
