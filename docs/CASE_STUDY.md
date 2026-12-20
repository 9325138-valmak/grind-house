# Case study: Grind House orders through its own AI assistant

Grind House is a portfolio demo of an independent coffee house in Portland, OR. The figures below describe what the site does now; usage numbers would come from a live deployment.

## The problem

The site looked good but could not sell. Every page had an "Order Ahead" button and the home page an "Order Online" button, and all of them led nowhere. A visitor with a question about the menu or the hours had to read the pages or call.

## What was delivered

| Before | After |
| --- | --- |
| "Order Ahead" and "Order Online" led to `#` | Both open the assistant, which takes pickup orders |
| Menu questions answered only by reading the page | The assistant answers from the real menu, with prices |
| "Are you open?" meant reading the hours table | The assistant checks the time in Portland |
| Pages declared Russian as their language | Pages declare English |
| No search or social preview text, no favicon | Description, preview tags and a favicon on every page |
| "Get Directions" led to `#` | Opens Google Maps at the cafe's address |

Scoped at 3.5 days of work (see [SCOPE.md](SCOPE.md)) and built on the cafe's existing static pages, with no change to their design.

## Cost to the cafe

- **AI answers:** $0. Each visitor's own AI account answers. Visitors without one get 3 free answers a day once the site has its TensorPass site key.
- **Hosting:** a small Node host. Free on Render's free plan, a few dollars a month on a paid plan that never sleeps.

## Safety choices

1. The assistant can only read the menu and hours, and place a pickup order. It cannot take payment, change prices or see other orders.
2. Every order shows an approval card before it is sent.
3. The server re-checks every order: menu items only, quantity limits, opening hours, 15 minutes lead time, no duplicates, rate limits.
4. No guessing on allergens: the assistant says the online menu has no allergen data and points to staff.

## What to measure once live

| Measure | Target for the first month |
| --- | --- |
| Chat conversations per week | Baseline in week 1 |
| Pickup orders through the chat | 5% of conversations |
| Average order value | Compare with counter orders |
| Phone calls about hours and the menu | Fewer, by the owner's estimate |

## Next steps for the owner

1. Add allergen and dietary data to the menu, so the assistant can answer those questions.
2. Forward orders to the POS or an email inbox.
3. Add sizes and milk options to the menu and the order tool.
