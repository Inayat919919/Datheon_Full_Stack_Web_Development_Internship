# Maison Market

A responsive storefront built with vanilla HTML, CSS, and JavaScript. Product data comes from [FakeStoreAPI](https://fakestoreapi.com/products); the cart is saved in the browser so it remains available after a refresh.

## Run locally

Requires Node.js 18 or newer. From this folder, run:

```sh
npm start
```

Open the URL printed in the terminal. The included server uses Node's built-in modules, so no package installation is needed; if the default port is occupied, it will try the next port. Product loading requires an internet connection.

## Store behavior

- Search the catalog, filter by Electronics, Jewelry, or Clothing, and sort by price or rating.
- Add products to the slide-out cart and adjust quantities; the cart persists in local storage.
- Tax is simulated at 8%. Shipping is $6.95 below $75 and free on orders of $75 or more.
- Checkout is a demo flow and does not collect or process payment.
