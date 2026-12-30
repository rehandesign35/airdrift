const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { randomBytes, randomUUID } = require("node:crypto");
const token = () => randomBytes(24).toString("base64url");
const port = 48731;

class Phone {
  constructor(dispatch) {
    this.dispatch = dispatch;
    this.last = "";
  }
  state() {
    return {
      enabled: !!this.server,
      code: Date.now() < this.until ? this.code : "",
      paired: !!this.session,
      port,
    };
  }
  review(words, picture, answer) {
    const id = randomUUID();
    this.pending = { id, words, picture, answer };
    return () => {
      if (this.pending?.id === id) this.pending = null;
    };
  }
  question() {
    const p = this.pending;
    if (p)
      return {
        id: p.id,
        title: p.words.title,
        details: p.words.details,
        picture: p.picture,
      };
  }
  decide(id, allow) {
    if (!this.pending || this.pending.id !== id)
      throw Error("Approval expired.");
    const { answer } = this.pending;
    this.pending = null;
    answer(allow === true);
  }
  stop() {
    this.code = this.session = this.identity = this.last = "";
    this.until = 0;
    this.server?.close();
    this.server?.closeAllConnections();
    this.server = null;
    clearTimeout(this.timer);
  }
  async start() {
    this.stop();
    const server = http.createServer((req, res) => this.route(req, res));
    server.requestTimeout = 10000;
    server.headersTimeout = 10000;
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
    this.server = server;
    this.code = token();
    this.until = Date.now() + 300000;
    this.timer = setTimeout(() => this.stop(), 8 * 3600000);
  }
  async route(req, res) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    );
    const reply = (status, data) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    try {
      const h = req.headers,
        identity = h["tailscale-user-login"];
      if (
        !this.server ||
        !identity ||
        !/^([a-z0-9-]+\.)+ts\.net(?::\d+)?$/i.test(h.host)
      )
        return reply(403, { error: "Use private Tailscale Serve." });
      const assets = new Map([
        ["/", ["hub.html", "text/html; charset=utf-8"]],
        ["/studio.js", ["studio.js", "text/javascript; charset=utf-8"]],
        ["/hub.js", ["hub.js", "text/javascript; charset=utf-8"]],
        ["/notify.js", ["notify.js", "text/javascript; charset=utf-8"]],
        ["/tokens.css", ["tokens.css", "text/css; charset=utf-8"]],
        ["/hub.css", ["hub.css", "text/css; charset=utf-8"]],
      ]);
      if (req.method === "GET" && assets.has(req.url)) {
        const [file, type] = assets.get(req.url);
        const data = fs.readFileSync(path.join(__dirname, file));
        res.writeHead(200, { "Content-Type": type });
        res.end(data);
        return;
      }
      if (
        req.method !== "POST" ||
        req.url !== "/control" ||
        h.origin !== "https://" + h.host ||
        h["content-type"] !== "application/json"
      )
        return reply(403, { error: "Invalid origin." });
      req.setEncoding?.("utf8");
      let raw = "";
      for await (const chunk of req) {
        raw += chunk.toString("utf8");
        if (raw.length > 12000) throw Error("Request too long.");
      }
      const { action, value } = JSON.parse(raw);
      if (
        action === "pair" &&
        this.code &&
        value === this.code &&
        Date.now() < this.until
      ) {
        this.code = "";
        this.identity = identity;
        this.session = token();
        return reply(200, { session: this.session });
      }
      if (
        !this.session ||
        identity !== this.identity ||
        h.authorization !== "Bearer " + this.session
      )
        return reply(401, { error: "Pair again from the desktop." });
      const session = this.session;
      const result = await this.dispatch(action, value);
      if (session !== this.session)
        return reply(401, { error: "Session closed." });
      reply(200, result || {});
    } catch (error) {
      reply(400, { error: error.message.slice(0, 240) });
    }
  }
}
module.exports = { Phone };
