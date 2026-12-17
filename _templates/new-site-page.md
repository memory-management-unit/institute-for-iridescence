---
zone: institute            # institute | garden | portal | raw
page: new-page             # url slug; filename if omitted
title: "New Page"          # browser tab + default # title slot
css: []                    # extra stylesheets, e.g. [portal-login.css]
js: []                     # extra scripts, e.g. [terminal.js, three.min.js]
stage: seedling            # seedling | sprout | evergreen | field-report | published
clearance: public          # public | restricted | redacted  (narrative skin only)
tended: <% tp.date.now("YYYY-MM-DD") %>
tags: []
nav: true                  # show in zone nav?
hidden: false              # true = forage-only (in build, absent from nav/index)
order: 0                   # sort position in nav
portal_link: ""            # absolute URL if cross-zone link needed
---

# title
New Page

# intro
Write the page copy here. Markdown, `[[wikilinks]]`, `![[assets/…]]` all work.

# body
…

# footer
© the institute for iridescence