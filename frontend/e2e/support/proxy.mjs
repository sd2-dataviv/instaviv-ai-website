// How the browsers of the tests reach the test stack. Both hostnames are this computer, and nothing
// else exists, so no test reaches the internet. Started and stopped by playwright.config.ts.
import { createServer } from "node:http";
import { connect } from "node:net";

const places = ["public.test:8443", "team.test:8443"];

const proxy = createServer((_request, response) => response.writeHead(403).end());
proxy.on("connect", ({ url }, browser, firstBytes) => {
  // Browsers break connections off whenever a page is closed, also those that are refused here.
  browser.on("error", () => browser.destroy());
  if (!places.includes(url)) {
    browser.end("HTTP/1.1 403 Forbidden\r\n\r\n");
    return;
  }
  const stack = connect(8443, "127.0.0.1", () => {
    browser.write("HTTP/1.1 200 Connection established\r\n\r\n");
    stack.write(firstBytes);
    stack.pipe(browser).pipe(stack);
  });
  stack.on("error", () => browser.destroy());
  browser.on("close", () => stack.destroy());
});
proxy.listen(Number(process.env.PORT), "127.0.0.1");
