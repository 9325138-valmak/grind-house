# Grind House: AI audit

Site audited: Grind House, an artisan coffee house in Portland, OR (portfolio demo).
Auditor: Valentin Makarov. Date: December 2026.

## Summary

Grind House is a clean, fast, four-page static site. It shows the menu, hours and location well, but it cannot take an order: both "Order Ahead" and "Order Online" lead nowhere. An AI assistant that answers menu questions and takes pickup orders closes that gap without a new ordering platform or any AI bill for the owner.

## Stack

| Area | Finding |
| --- | --- |
| Pages | 4 static HTML pages: Home, Menu, About, Contact |
| Styling | One stylesheet (16 KB), Google Fonts (Fraunces, Inter) |
| Scripts | One small script for scroll reveals. No framework, no build step |
| Hosting | GitHub Pages (static files only, so no server code can run there) |
| Backend | None: no ordering, booking, forms or database |
| CMS | None. Menu and prices are typed into the HTML |

## Content

| Content | Where | Notes |
| --- | --- | --- |
| Menu: 5 coffees, 5 pastries and food, with prices | menu.html | Prices include tax. No sizes, milk options or dietary information |
| Featured drinks with descriptions | index.html | Only 3 items have a description |
| Hours | index.html, contact.html | Mon to Fri 7:00 to 18:00, Sat 8:00 to 18:00, Sun 8:00 to 15:00 |
| Address, phone, email | contact.html, footer | 142 Maple Street, Portland, OR 97205 |
| Story and values | about.html | Opened 2016, direct sourcing, weekly roasting |
| Reviews | index.html | 3 quotes |

## Problems found

1. "Order Ahead" (every page) and "Order Online" (home) link to `#`. A visitor ready to buy hits a dead end.
2. "Get Directions" and the Instagram, Facebook and TikTok links also link to `#`.
3. Each page declared its language as Russian (`lang="ru"`) while the text is English. This affects screen readers, translation prompts and search engines. Fixed in this project.
4. No meta description or social preview tags, so shared links show no summary.
5. No dietary or allergen information on the menu.

## What visitors will ask

- What do you recommend? What is in a flat white? Is the cold brew strong?
- Are you open now? When do you close on Sunday? Where are you?
- Is there anything vegan or nut-free? (The site has no data to answer this yet.)
- Can I order two cappuccinos for pickup at 8:30?

## Tools the AI needs

| Tool | Reads or changes | What it does |
| --- | --- | --- |
| `get_menu` | Reads | Menu items with category, price and description, filterable by category |
| `get_hours_and_location` | Reads | Opening hours, whether the cafe is open now, address, phone, email |
| `place_pickup_order` | Changes | Creates a pickup order paid at the counter. Needs the visitor's approval each time |

## Constraints

- GitHub Pages cannot run the MCP server, so the site moves to a host that runs Node (Render or Railway), which serves the pages and the tools together.
- Allergen data must come from the owner. Until then the assistant must not guess and should refer allergy questions to staff.
- Orders go to the cafe. In this demo they are kept in memory and printed to the server log. A real deployment sends them to the owner's POS, email or a printer.
