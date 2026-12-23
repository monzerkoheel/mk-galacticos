# MK Galácticos Frontend

A football jersey storefront and administration dashboard built with HTML, CSS and JavaScript. This interface connects to the [MK Galácticos ASP.NET Core API](https://github.com/monzerkoheel/MK-Galacticos-Backend).

## Features

- Storefront, product browsing, cart and account pages
- Admin dashboard for products, collections, orders and customers
- Authentication screens and API integration
- Responsive layouts, dark and light themes, and English, Arabic and Spanish interfaces

## Run locally

Serve the repository root using a static HTTP server:

```bash
python -m http.server 5500
```

Open `http://localhost:5500/site/` for the storefront, `/auth/login.html` for login, or `/dashboard/` for the dashboard. Configure the API base URL in the shared API configuration to match the running backend. Some functionality requires the API and a valid account.
