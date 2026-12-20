# Grind House: AI features scope

Based on [AUDIT.md](AUDIT.md). Prepared by Valentin Makarov, December 2026.

## What the owner gets

A chat on every page of the site that answers with the visitor's own AI (ChatGPT, Claude, Gemini and others, through TensorPass AI Wallet). It:

1. Answers questions about the menu, prices, hours and location, using the cafe's real data only.
2. Suggests drinks and food from the menu.
3. Takes pickup orders, which the visitor confirms before they are sent. Payment happens at the counter.
4. Replaces the dead "Order Ahead" and "Order Online" buttons, which now open the chat.

The cafe pays nothing per answer. Visitors without an AI account get 3 free answers a day from TensorPass once the site has its site key.

## Out of scope

- Online payment (orders are paid at pickup).
- Table reservations (the cafe takes walk-ins only).
- Allergen advice until the owner supplies verified allergen data.
- Connecting to a POS system. Orders are logged; a real deployment would forward them by email or to the POS.

## Work and effort

| # | Task | Effort |
| --- | --- | --- |
| 1 | Fix page language tags; wire buttons to the chat | 0.5 day |
| 2 | Menu and cafe data as one source for the tools | 0.5 day |
| 3 | MCP server with 3 tools, input checks and order rules | 1 day |
| 4 | Chat on every page: instructions, suggestions, topic guard, approval card for orders | 0.5 day |
| 5 | Hosting on a Node host, site key, tests | 0.5 day |
| 6 | Walkthrough with the owner and handover notes | 0.5 day |
| | **Total** | **3.5 days** |

## Order rules

- Only items on the menu, 1 to 10 of each, 20 items at most per order.
- Pickup only during opening hours, at least 15 minutes from now, same day.
- A name for the order is required. Phone is optional.
- Every order shows a confirmation card in the chat before it is sent.

## How we will measure it

| Measure | How |
| --- | --- |
| Questions answered | Chat conversations per week |
| Orders placed through the chat | Orders logged by the server |
| Average order value | Order totals from the log |
| Fewer phone calls about hours and menu | Owner's estimate, before and after |
