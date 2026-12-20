# Grind House: a coffee house site with an AI assistant

A four-page site for Grind House, an artisan coffee house in Portland, OR (portfolio demo), with an AI assistant that answers menu and hours questions and takes pickup orders. The assistant runs on each visitor's own AI account (ChatGPT, Claude, Gemini and others) through [TensorPass AI Connect](https://tensorpass.app/docs), so the cafe pays nothing per answer.

Built by Valentin Makarov with Claude Code.

![The assistant opened from the Order Online button](docs/screenshot-chat.png)

## What the assistant does

| Visitor asks | What happens |
| --- | --- |
| "What do you recommend?" | Reads the menu with `get_menu` and suggests real items with real prices |
| "Are you open now?" | Checks the time in Portland with `get_hours_and_location` |
| "Two flat whites for 8:30, name Val" | Repeats the order and total, shows an approval card, then sends it with `place_pickup_order` and returns an order number |
| "Is the croissant nut-free?" | Says the online menu has no allergen data and points to staff. It never guesses |
| Anything off-topic | Steers back to the cafe (topic guard) |

The dead "Order Ahead" and "Order Online" buttons now open the assistant.

## How it works

```
Browser page ── <aiconnect-chat> ── visitor's AI account (AI Wallet / OpenRouter / TensorPass)
     │
     └── POST /api/mcp ── MCP server (server/server.mjs)
                            ├── get_menu               read-only
                            ├── get_hours_and_location read-only
                            └── place_pickup_order     changes data, needs approval
```

- **Pages:** the original static HTML, plus one script tag, the `<aiconnect-chat>` element and a small theme file (`css/assistant.css`).
- **Tools:** `server/cafe.mjs` holds the menu, hours and order rules, and is the single source of truth for the tools. A test checks that its prices match `menu.html`.
- **Safety:** reading tools are marked read-only and run without a prompt. Placing an order always shows an approval card (`approval="ask"`). The server checks every argument again: items must be on the menu, 1 to 10 each, pickup today in opening hours and at least 15 minutes ahead. It refuses a duplicate order within a minute, more than 5 orders an hour from one connection, more than 120 requests a minute, and calls from other websites.
- **Orders:** kept in memory and printed to the server log in this demo. A real cafe would forward them to its POS or email.

## Run it locally

```bash
npm install
npm start        # http://localhost:8080
npm test
```

To get answers, install [AI Wallet](https://tensorpass.app) in Chrome or Firefox and connect an AI account, or sign in with OpenRouter from the chat.

## Deploy

GitHub Pages cannot run the MCP server, so the site runs on a Node host that serves the pages and `/api/mcp` together.

**Render (free):** New, Blueprint, pick this repository. `render.yaml` sets it up. The free plan sleeps after 15 minutes idle, so open the site a minute before a demo.

**Site key (optional, recommended):** run `npx @tensorpass/aiconnect site-key <your-domain>`, sign in, then add `data-site-key="..."` to the AI Connect script tag on each page. Visitors without an AI account then get 3 free answers a day.

## Project documents

- [AI audit](docs/AUDIT.md): stack, content, problems found, tools the AI needs
- [Scope](docs/SCOPE.md): features, effort, order rules, how to measure
- [Case study](docs/CASE_STUDY.md): before and after

## Credits

Site design and build: Valentin Makarov, with Claude Code. Server pattern adapted from the [AI Connect web-components example](https://github.com/tensorpass/aiconnect/tree/main/examples/web-components) (Apache-2.0). Photos in `assets/` as in the original site.
